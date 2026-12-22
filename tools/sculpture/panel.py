"""Pack a height field from relief.py as a panel the walk can load.

  python panel.py relief.npz public/sculpture/name [--faces 30000 --far 2500]
                  [--map 1024] [--depth 1] [--back 0.02] [--cut] [--bend 4]

Writes the same three files as pack.py. The panel faces +z, its foot is at y 0,
its middle at x 0 and its lowest hollow at z = back, so z 0 is the wall.
depth stretches the carving when another photograph shows its true projection.
cut keeps the heights as they are and leaves out all that lies behind the wall, for
carving whose outline is not a rectangle.
round bends the panel about an upright column of that radius, whose axis is x 0, z 0.
bend lays the panel round a drum of that radius, in metres. Its origin is then on
the axis of the drum, and the wall of the drum is where z was 0.
A `mask` in relief.npz leaves out the parts where it is 0, for an open frame.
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
p.add_argument('--cut', action='store_true'), p.add_argument('--round', type=float, default=0)
p.add_argument('--bend', type=float, default=0)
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


def sheet(z, rim=True):
    """A grid with its edges carried back to the wall."""
    r, c = z.shape
    x, y = np.meshgrid((np.arange(c) / (c - 1) - 0.5) * W, (1 - np.arange(r) / (r - 1)) * H)
    v = np.stack([x, y, z], -1).reshape(-1, 3)
    i = np.arange(r * c).reshape(r, c)
    A, B, D, E = (q.ravel() for q in (i[:-1, :-1], i[:-1, 1:], i[1:, :-1], i[1:, 1:]))
    f = np.vstack([np.stack([A, D, B], 1), np.stack([B, D, E], 1)])
    if a.cut:
        f = f[(v[f, 2] > 0).any(1)]
    if kept is not None:
        m = cv2.resize(np.uint8(kept), (c, r), interpolation=cv2.INTER_NEAREST).ravel() > 0
        f = f[m[f].all(1)]
        used = np.unique(f)
        at = np.zeros(len(v), int)
        at[used] = np.arange(len(used))
        v, f = v[used], at[f]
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


def turned(v, x):
    """Directions of the flat panel at x, turned with the drum."""
    c, s = np.cos(x / a.bend), np.sin(x / a.bend)
    return np.stack([v[..., 0] * c + v[..., 2] * s, v[..., 1], v[..., 2] * c - v[..., 0] * s], -1).astype(np.float32)


def bent(v):
    t, q = v[:, 0] / a.bend, a.bend + v[:, 2]
    return np.stack([q * np.sin(t), v[:, 1], q * np.cos(t)], 1).astype(np.float32)


if a.bend:
    n = turned(n, (np.arange(C) / (C - 1) - 0.5)[None] * W)
# Files keep the panel's shape, rounded to 4 texels.
mw, mh = (a.map, max(4, round(a.map * R / C / 4) * 4)) if C >= R else (max(4, round(a.map * C / R / 4) * 4), a.map)
fit = lambda t, w, k: cv2.resize(t.astype(np.float32), (w, k), interpolation=cv2.INTER_AREA)
Image.fromarray(np.round((fit(n, mw, mh) * 0.5 + 0.5) * 255).astype(np.uint8)).save(a.out + '-normal.webp', quality=90, method=6)
x, y = np.meshgrid((np.arange(mw // 2) + 0.5) / (mw // 2), (np.arange(mh // 2) + 0.5) / (mh // 2))
z = fit(h, mw // 2, mh // 2)
q = np.stack([(x - 0.5) * W, (1 - y) * H, z], -1).reshape(-1, 3)
flat = lv
if a.bend:
    q, v, lv, fv = bent(q), bent(v), bent(lv), bent(fv)
m = fit(n, mw // 2, mh // 2).reshape(-1, 3)
m /= np.linalg.norm(m, axis=1, keepdims=True)
s = shade([caster(v, f)], q + m * cell, m, reach=H).reshape(mh // 2, mw // 2)
s = ndimage.gaussian_filter(s, 0.6)
if 'tone' in d:
    s = s * np.clip((fit(d['tone'], mw // 2, mh // 2) - 0.62) / 0.36, 0.1, 1)
Image.fromarray(np.round(s * 255).astype(np.uint8)).convert('RGB').save(a.out + '-shade.webp', quality=80, method=6)
ln = normals(lv, lf)
edge = flat[:, 2] < a.back * 0.5
g = n[np.clip((uv[:, 1] * R).astype(int), 0, R - 1), np.clip((uv[:, 0] * C).astype(int), 0, C - 1)]
write.normals = np.where(edge[:, None], ln, g)
if a.round:

    def turned(q, t):
        """Turn directions by the angles t about the upright."""
        c, s = np.cos(t), np.sin(t)
        return np.stack([q[:, 0] * c + q[:, 2] * s, q[:, 1], q[:, 2] * c - q[:, 0] * s], 1).astype(np.float32)

    def bent(q):
        return turned(np.stack([0 * q[:, 0], q[:, 1], a.round + q[:, 2]], 1), q[:, 0] / a.round)

    write.normals = turned(write.normals, lv[:, 0] / a.round)
    lv, fv = bent(lv), bent(fv)
write(a.out + '.bin', lv, uv, lf, (fv, ff))
