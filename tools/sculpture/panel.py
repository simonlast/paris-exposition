"""Pack a height field from relief.py as a panel the walk can load.

  python panel.py relief.npz public/sculpture/name [--faces 30000 --far 2500]
                  [--whole] [--map 1024] [--depth 1] [--back 0.02] [--cut] [--bend 4]

Writes the same three files as pack.py. The panel faces +z, its foot is at y 0,
its middle at x 0 and its lowest hollow at z = back, so z 0 is the wall.
depth stretches the carving when another photograph shows its true projection.
--focus x,y,r,k spends faces where they are looked at, such as a head: the shape is
kept k times closer there. x, y and r are in metres on the panel, may be repeated.
--halo k keeps that share of the shade in the hollows, for low carving in open light.
ground below 1 darkens what faces down, fine doubles the map of shade.
A `mask` in relief.npz leaves out the parts where it is 0, for an open frame,
and --mask takes one from a picture (white is kept).
--repeat lays copies on top of each other first. --mirror swaps left and right.
--arch r then bends the strip clockwise round an arch of that mean radius, from
its left springing. --hollow r wraps it round the inside of an upright cylinder.
cut keeps the heights as they are and leaves out all that lies behind the wall, for
carving whose outline is not a rectangle.
A `colour` in relief.npz, 8 bit BGR, goes to name-colour.webp for a stuff that is `painted`.
round bends the panel about an upright column of that radius, whose axis is x 0, z 0.
bend lays the panel round a drum of that radius, in metres. Its origin is then on
the axis of the drum, and the wall of the drum is where z was 0.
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
p.add_argument('--mask'), p.add_argument('--repeat', type=int, default=1), p.add_argument('--mirror', action='store_true')
p.add_argument('--arch', type=float), p.add_argument('--hollow', type=float)
p.add_argument('--cut', action='store_true'), p.add_argument('--round', type=float, default=0)
p.add_argument('--bend', type=float, default=0)
p.add_argument('--whole', action='store_true', help='keep the highest points, which are cut level otherwise')
p.add_argument('--focus', action='append', default=[])
# For carving that stands in the shade: light from above, and its map as fine as the normals.
p.add_argument('--ground', type=float, default=1), p.add_argument('--fine', action='store_true')
p.add_argument('--halo', type=float, default=1)
a = p.parse_args()
d = dict(np.load(a.relief))
if a.mask:
    d['mask'] = cv2.resize(cv2.imread(a.mask, 0), d['h'].shape[::-1], interpolation=cv2.INTER_AREA) > 127
for k in set(d) & {'h', 'n', 'mask', 'tone'}:
    d[k] = np.concatenate([d[k]] * a.repeat)
    if a.mirror and not a.arch:
        d[k] = d[k][:, ::-1] * (np.float32([-1, 1, 1]) if k == 'n' else 1)
h, W = d['h'].astype(np.float32), float(d['metres'])
lo, hi = np.percentile(h, [0.2, 100 if a.whole else 99.8])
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


def bend(v):
    """Flat panel to its place on the arch or in the hollow."""
    x, y, z = v.T
    if a.arch:
        r, t = a.arch - x, y / a.arch
        x, y = a.arch - r * np.cos(t), r * np.sin(t)
        if a.mirror:
            x = -x
    if a.hollow:
        r, t = a.hollow - z, x / a.hollow
        x, z = r * np.sin(t), a.hollow - r * np.cos(t)
    return np.stack([x, y, z], 1).astype(np.float32)


def turn(n, x, y):
    """The same for directions, given where they stood on the flat panel."""
    u, v, w = n[..., 0], n[..., 1], n[..., 2]
    if a.arch:
        c, s = np.cos(y / a.arch), np.sin(y / a.arch)
        u, v = u * c + v * s, v * c - u * s
        if a.mirror:
            u = -u
    if a.hollow:
        c, s = np.cos(x / a.hollow), np.sin(x / a.hollow)
        u, w = u * c - w * s, u * s + w * c
    return np.stack([u, v, w], -1)


def closer(v):
    """How many times closer the shape is kept at each point, 1 away from any focus."""
    k = np.ones(len(v), np.float32)
    for x, y, r, gain in (map(float, q.split(',')) for q in a.focus):
        k += (gain - 1) * np.exp(-(((v[:, 0] - x) ** 2 + (v[:, 1] - y) ** 2) / r**2) ** 2)
    return k


v, f = sheet(h)
# Reduced with its depth stretched in the focus. A corner found there goes back by the
# stretch at its own place, so the shape itself does not change.
tall = v * np.stack([0 * v[:, 0] + 1, 0 * v[:, 0] + 1, closer(v)], 1)
lv, lf = fast_simplification.simplify(tall.astype(np.float32), f, target_count=a.faces, agg=3)
# One run can stop short of the target on rough carving.
for agg in (3, 5, 7, 9):
    if len(lf) > a.faces:
        lv, lf = fast_simplification.simplify(lv, lf, target_count=a.faces, agg=agg)
lv[:, 2] /= closer(lv)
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
gx, gy = np.meshgrid(((np.arange(mw) + 0.5) / mw - 0.5) * W, (1 - (np.arange(mh) + 0.5) / mh) * H)
Image.fromarray(np.round((turn(fit(n, mw, mh), gx, gy) * 0.5 + 0.5) * 255).astype(np.uint8)).save(a.out + '-normal.webp', quality=90, method=6)
sw, sh = (mw, mh) if a.fine else (mw // 2, mh // 2)
x, y = np.meshgrid((np.arange(sw) + 0.5) / (sw), (np.arange(sh) + 0.5) / (sh))
z = fit(h, sw, sh)
q = np.stack([(x - 0.5) * W, (1 - y) * H, z], -1).reshape(-1, 3)
flat = lv
if a.bend:
    q, v, lv, fv = bent(q), bent(v), bent(lv), bent(fv)
m = fit(n, sw, sh).reshape(-1, 3)
m /= np.linalg.norm(m, axis=1, keepdims=True)
s = shade([caster(v, f)], q + m * cell, m, reach=H, ground=a.ground).reshape(sh, sw)
if behind is not None:
    # Cells on the outline mix in the dark beyond it. Carry the last sound ones out over the edge.
    sound = ndimage.binary_erosion(fit(kept, sw, sh) > 0.99, iterations=3, border_value=1)
    at = ndimage.distance_transform_edt(~sound, return_distances=False, return_indices=True)
    s = s[tuple(at)]
if a.ground < 1:
    # A bare upright wall comes out at 0.85, so that ledges can be lighter than it.
    s = np.clip(s * 1.7 / (1 + a.ground), 0, 1)
s = np.clip(1 - (1 - ndimage.gaussian_filter(s, 0.6)) * a.halo, 0, 1)
if 'tone' in d:
    s = s * np.clip((fit(d['tone'], sw, sh) - 0.62) / 0.36, 0.1, 1)
Image.fromarray(np.round(s * 255).astype(np.uint8)).convert('RGB').save(a.out + '-shade.webp', quality=80, method=6)
if 'colour' in d:
    paint = cv2.resize(d['colour'], (mw, mh), interpolation=cv2.INTER_CUBIC)
    Image.fromarray(paint[..., ::-1]).save(a.out + '-colour.webp', quality=88, method=6)
ln = normals(lv, lf)
edge = flat[:, 2] < a.back * 0.5  # the rim and the back keep their own normals
g = n[np.clip((uv[:, 1] * R).astype(int), 0, R - 1), np.clip((uv[:, 0] * C).astype(int), 0, C - 1)]
write.normals = turn(np.where(edge[:, None], ln, g), lv[:, 0], lv[:, 1])
lv, fv = bend(lv), bend(fv)
# A cut outline can start above the panel's foot. Stand it on its lowest point.
foot = float(lv[:, 1].min())
lv[:, 1] -= foot
fv[:, 1] -= fv[:, 1].min()
if foot > 0.005:
    log('raise it by', round(foot, 3), 'm')
if a.mirror and a.arch:
    lf, ff = lf[:, ::-1], ff[:, ::-1]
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
