"""Pack a height field from relief.py as a panel the walk can load.

  python panel.py relief.npz public/sculpture/name [--faces 30000 --far 2500]
                  [--map 1024] [--depth 1] [--back 0.02] [--cut]

Writes the same three files as pack.py. The panel faces +z, its foot is at y 0,
its middle at x 0 and its lowest hollow at z = back, so z 0 is the wall.
depth stretches the carving when another photograph shows its true projection.
cut keeps the heights as they are and leaves out all that lies behind the wall, for
carving whose outline is not a rectangle.
A `mask` in relief.npz leaves out the parts where it is 0, for an open frame.
With a `behind` as well (metres behind the wall line, same size) the piece is closed at the back,
for figures that stand free before a dark recess.
"""
import argparse
import cv2, fast_simplification, numpy as np
from PIL import Image
from scipy import ndimage
from pack import caster, log, normals, shade, write

p = argparse.ArgumentParser()
p.add_argument('relief'), p.add_argument('out')
p.add_argument('--faces', type=int, default=30000), p.add_argument('--far', type=int, default=2500)
p.add_argument('--map', type=int, default=1024), p.add_argument('--depth', type=float, default=1)
p.add_argument('--back', type=float, default=0.02)
p.add_argument('--cut', action='store_true')
a = p.parse_args()
d = np.load(a.relief)
h, W = d['h'].astype(np.float32), float(d['metres'])
lo, hi = np.percentile(h, [0.2, 99.8])
if not a.cut:
    h = (np.clip(h, lo, hi) - lo) * a.depth + a.back
R, C = h.shape
cell = W / C
H = R * cell


kept = d['mask'] > 0 if 'mask' in d else None
behind = d['behind'].astype(np.float32) if 'behind' in d else None


def sheet(z, rim=True):
    """A grid with its edges carried back to the wall."""
    r, c = z.shape
    x, y = np.meshgrid((np.arange(c) / (c - 1) - 0.5) * W, (1 - np.arange(r) / (r - 1)) * H)
    v = np.stack([x, y, z], -1).reshape(-1, 3)
    i = np.arange(r * c).reshape(r, c)
    A, B, D, E = (q.ravel() for q in (i[:-1, :-1], i[:-1, 1:], i[1:, :-1], i[1:, 1:]))
    f = np.vstack([np.stack([A, D, B], 1), np.stack([B, D, E], 1)])
    if a.cut and behind is None:
        f = f[(v[f, 2] > 0).any(1)]
    if kept is not None:
        m = cv2.resize(np.uint8(kept), (c, r), interpolation=cv2.INTER_NEAREST).ravel() > 0
        f = f[m[f].all(1)]
        used = np.unique(f)
        at = np.zeros(len(v), int)
        at[used] = np.arange(len(used))
        v, f = v[used], at[f]
        if behind is not None:
            b = cv2.resize(behind, (c, r), interpolation=cv2.INTER_AREA).ravel()[used]
            n = len(v)
            f = f.astype(np.int64)
            e = np.concatenate([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]])
            key = np.sort(e, 1)
            _, first, count = np.unique(key[:, 0].astype(np.int64) * n + key[:, 1], return_index=True, return_counts=True)
            e = e[first[count == 1]]
            # The outline follows the picture's cells; ease its steps along the edge.
            near = np.bincount(e.ravel(), minlength=n)
            for _ in range(8 if rim else 2):
                for k in (0, 1):
                    mean = np.bincount(e[:, 0], v[e[:, 1], k], n) + np.bincount(e[:, 1], v[e[:, 0], k], n)
                    v[:, k] = np.where(near > 0, (v[:, k] + mean / np.maximum(near, 1)) / 2, v[:, k])
            f = np.vstack([f, f[:, ::-1] + n, np.stack([e[:, 1], e[:, 0], e[:, 0] + n], 1), np.stack([e[:, 1], e[:, 0] + n, e[:, 1] + n], 1)])
            v = np.vstack([v, np.stack([v[:, 0], v[:, 1], -b], 1)])
    elif rim:
        ring = np.concatenate([i[0, ::-1], i[1:, 0], i[-1, 1:], i[-2:0:-1, -1]])
        n = len(v)
        v = np.vstack([v, v[ring] * [1, 1, 0]])
        k = np.arange(len(ring))
        m = (k + 1) % len(ring)
        f = np.vstack([f, np.stack([ring[k], n + k, ring[m]], 1), np.stack([ring[m], n + k, n + m], 1)])
    return v.astype(np.float32), f.astype(np.int32)


v, f = sheet(h)
lv, lf = fast_simplification.simplify(v, f, target_count=a.faces, agg=3)
small = max(1, round((2 * R * C / a.far / 12) ** 0.5))
fv, ff = fast_simplification.simplify(*sheet(cv2.resize(h, (C // small, R // small), interpolation=cv2.INTER_AREA)), target_count=a.far, agg=7)
log('reduced', len(f), len(lf), len(ff), 'depth', round(float(h.max() - a.back), 3), 'm')
uv = np.stack([lv[:, 0] / W + 0.5, 1 - lv[:, 1] / H], 1)
gy, gx = np.gradient(h, cell)
n = np.dstack([-gx, gy, np.ones_like(h)])
if 'n' in d:
    # The estimated normals are sharper than the height field's own.
    n[..., :2] = d['n'][..., :2] / np.maximum(d['n'][..., 2:], 0.2) * a.depth
n /= np.linalg.norm(n, axis=2, keepdims=True)
# Files keep the panel's shape, rounded to 4 texels.
mw, mh = (a.map, max(4, round(a.map * R / C / 4) * 4)) if C >= R else (max(4, round(a.map * C / R / 4) * 4), a.map)
fit = lambda t, w, k: cv2.resize(t.astype(np.float32), (w, k), interpolation=cv2.INTER_AREA)
Image.fromarray(np.round((fit(n, mw, mh) * 0.5 + 0.5) * 255).astype(np.uint8)).save(a.out + '-normal.webp', quality=90, method=6)
x, y = np.meshgrid((np.arange(mw // 2) + 0.5) / (mw // 2), (np.arange(mh // 2) + 0.5) / (mh // 2))
z = fit(h, mw // 2, mh // 2)
q = np.stack([(x - 0.5) * W, (1 - y) * H, z], -1).reshape(-1, 3)
m = fit(n, mw // 2, mh // 2).reshape(-1, 3)
m /= np.linalg.norm(m, axis=1, keepdims=True)
s = shade([caster(v, f)], q + m * cell, m, reach=H).reshape(mh // 2, mw // 2)
if behind is not None:
    # Cells on the outline mix in the dark beyond it. Carry the last sound ones out over the edge.
    sound = ndimage.binary_erosion(fit(kept, mw // 2, mh // 2) > 0.99, iterations=3, border_value=1)
    at = ndimage.distance_transform_edt(~sound, return_distances=False, return_indices=True)
    s = s[tuple(at)]
s = ndimage.gaussian_filter(s, 0.6)
if 'tone' in d:
    s = s * np.clip((fit(d['tone'], mw // 2, mh // 2) - 0.62) / 0.36, 0.1, 1)
Image.fromarray(np.round(s * 255).astype(np.uint8)).convert('RGB').save(a.out + '-shade.webp', quality=80, method=6)
ln = normals(lv, lf)
edge = lv[:, 2] < a.back * 0.5  # the rim and the back keep their own normals
g = n[np.clip((uv[:, 1] * R).astype(int), 0, R - 1), np.clip((uv[:, 0] * C).astype(int), 0, C - 1)]
write.normals = np.where(edge[:, None], ln, g)
write(a.out + '.bin', lv, uv, lf, (fv, ff))
