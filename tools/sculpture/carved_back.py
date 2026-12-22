"""Close a front half with a carved back.

  python carved_back.py front.npz back.npy back-alpha.png out.npz [--drum .36] [--deep .8]

front.npz is a half from trellis.py that stops at its outline. back.npy holds
directions read by scan/directions.py from a picture of the piece seen from
behind, in the same outline mirrored. The back takes its broad roundness from
the outline, swelling evenly inward, and its folds from the directions. Below
--drum the piece is a round drum, and the front quarter of its carving is
carried round, turned over at each corner so that the joins meet.
scan/cast.py then writes the files the walk loads.
"""
import argparse, sys
from pathlib import Path

import cv2, numpy as np, trimesh
from scipy import ndimage, sparse
from scipy.sparse.linalg import factorized
from scipy.spatial import cKDTree

sys.path.insert(0, str(Path(__file__).resolve().parent))
import pack


def solve(m, right, edge=0.0):
    """Laplace with the given right side inside m, and edge values round it."""
    at = np.full(m.shape, -1)
    at[m] = np.arange(m.sum())
    r = right[m].astype(float).copy()
    rows, cols = [], []
    edge = np.broadcast_to(edge, m.shape)
    for d in ((0, 1), (0, -1), (1, 0), (-1, 0)):
        n = np.roll(at, (-d[0], -d[1]), (0, 1))[m]
        e = np.roll(edge, (-d[0], -d[1]), (0, 1))[m]
        k = n >= 0
        rows.append(at[m][k]), cols.append(n[k])
        r[~k] += e[~k]
    rows, cols = np.concatenate(rows), np.concatenate(cols)
    n = int(m.sum())
    a = sparse.csc_matrix((-np.ones(len(rows)), (rows, cols)), (n, n)) + 4 * sparse.eye(n, format='csc')
    out = np.zeros(m.shape)
    out[m] = factorized(a.tocsc())(r)
    return out


p = argparse.ArgumentParser()
p.add_argument('front'), p.add_argument('back'), p.add_argument('alpha'), p.add_argument('out')
p.add_argument('--tiers', type=float, default=0.28, help='share of the height up to the top of the blocks')
p.add_argument('--drum', type=float, default=0.4, help='and up to where the figures begin')
p.add_argument('--fill', default='', help='x,y,z,radius,x,y,z,radius…;… rounded forms, each the hull of its balls, that finish an open end')
p.add_argument('--deep', type=float, default=0.8, help='depth of the figures against the drum')
p.add_argument('--height', type=float, default=1.9, help='metres')
p.add_argument('--air', default='', help='x0,y0,x1,y1,z;… boxes round an arm held clear, in front of z')
p.add_argument('--cells', type=int, default=560)
p.add_argument('--raw', action='store_true', help='stop before the closed skin, for a quick look')
p.add_argument('--folds', type=float, default=1.0)
a = p.parse_args()

d = np.load(a.front)
v, f = d['v'].astype(float), d['f']
v = np.stack([v[:, 0], v[:, 2], -v[:, 1]], 1)
# Loose crumbs of the shape are not carving.
mesh = trimesh.Trimesh(v, f, process=False)
s = np.ptp(v[:, 1]) / 460
lo, hi = v.min(0), v.max(0)
W, H = (np.ceil((hi - lo)[:2] / s).astype(int) + 9)
X = lo[0] + (np.arange(W) - 4) * s
Y = lo[1] + (np.arange(H) - 4) * s
gx, gy = np.meshgrid(X, Y)
ray = pack.caster(v, f)


def depth(sign):
    o = np.stack([gx.ravel(), gy.ravel(), np.full(gx.size, -9.0 * sign)], 1)
    at, line, _ = ray.intersects_location(o, np.tile([0, 0, 1.0 * sign], (len(o), 1)), multiple_hits=False)
    z = np.full(gx.size, np.nan)
    z[line] = at[:, 2]
    return z.reshape(gx.shape)


rear, face = depth(1), depth(-1)
m = ~np.isnan(rear)
m = ndimage.binary_closing(m, iterations=3) | m
m = ndimage.binary_opening(m, iterations=2)
m[:1] = m[-1:] = m[:, :1] = m[:, -1:] = False
kinds, k = ndimage.label(m)
m = kinds == 1 + np.argmax(ndimage.sum(m, kinds, range(1, k + 1)))
fill = ndimage.distance_transform_edt(np.isnan(rear), return_distances=False, return_indices=True)
rear, face = rear[tuple(fill)], face[tuple(fill)]

# An arm in the air is no part of the back.
air = np.zeros(m.shape, bool)
for one in filter(None, a.air.split(';')):
    x0, y0, x1, y1, z0 = map(float, one.split(','))
    air |= m & (gx > x0) & (gx < x1) & (gy > y0) & (gy < y1) & (rear > z0)
air = ndimage.binary_dilation(air, iterations=3) & m
whole = m
m = ndimage.binary_opening(m & ~air, iterations=3)
kinds, k = ndimage.label(m)
m = kinds == 1 + np.argmax(ndimage.sum(m, kinds, range(1, k + 1)))
print('in the air', air.sum())
if a.raw:
    look = [np.where(whole, (k - lo[2]) / np.ptp(v[:, 2]) * 230 + 20, 0)[::-1] for k in (rear, face)]
    cv2.imwrite(a.out + '.png', np.hstack(look + [(whole * 90 + air * 160)[::-1]]))

# Depth of the front half's own rim, carried smoothly across.
rim = cv2.medianBlur(rear.astype('f4'), 5)
rim = ndimage.minimum_filter(rim, 5)
ring = m & ~ndimage.binary_erosion(m, iterations=2)
soft = ndimage.gaussian_filter(np.where(ring, rim, 0), 9) / np.maximum(ndimage.gaussian_filter(ring.astype(float), 9), 1e-6)
hold = solve(m, np.zeros(m.shape), np.where(np.isfinite(soft), soft, 0))

# Even swelling: the root of a membrane under load is round at the edge.
swell = np.sqrt(np.maximum(solve(m, np.full(m.shape, 2.0)), 0)) * s
foot = Y < lo[1] + a.drum * (hi - lo)[1]
low = m[foot]
width = np.median(low.sum(1)) * s
R = width / 2
mid = np.median(gx[foot][low])
front = np.percentile(face[foot][low], 97)
axis = front - R
print('drum radius', round(R, 3), 'axis', round(axis, 3), 'half so far', round(front - np.median(rear[foot][low]), 3))
goal = front - 2 * R * a.deep
upper = m & ~foot[:, None]
gain = (np.percentile(hold[upper], 50) - goal) / np.percentile(swell[upper], 97)
body = hold - swell * np.clip(gain, 0.2, 1.6)
base = body

# Folds. The picture is seen from behind, so its right is our left.
n = np.load(a.back).astype('f4')
al = cv2.imread(a.alpha, -1)
al = cv2.flip((al[..., 3] if al.ndim == 3 else al), 1)
al = cv2.resize(al, (n.shape[1], n.shape[0])) > 127
yy, xx = np.where(al)
mx, my = np.where(whole.any(0))[0], np.where(whole.any(1))[0]
u = xx.max() - (np.arange(W) - mx[0]) / np.ptp(mx) * np.ptp(xx)
w = yy.max() - (np.arange(H) - my[0]) / np.ptp(my) * np.ptp(yy)
uu, ww = np.meshgrid(u.astype('f4'), w.astype('f4'))
n = cv2.remap(cv2.GaussianBlur(n, (0, 0), 1.0), uu, ww, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
c = np.maximum(n[..., 2], 0.22)
# Height toward the viewer behind: its slope across our x and y.
px, py = n[..., 0] / c, -n[..., 1] / c
inner = ndimage.binary_erosion(m, iterations=2)
px, py = np.where(inner, px, 0), np.where(inner, py, 0)
div = (px - np.roll(px, 1, 1) + py - np.roll(py, 1, 0)) * s
h = solve(m, -div)
g = 0.09 * width / s
broad = ndimage.gaussian_filter(np.where(m, h, 0), g) / np.maximum(ndimage.gaussian_filter(m.astype(float), g), 1e-6)
near = np.clip(ndimage.distance_transform_edt(m) / 7, 0, 1)
fold = np.clip(h - broad, -0.1 * width, 0.1 * width) * near * a.folds
print('folds', np.percentile(fold[m], [1, 50, 99]).round(4))
z = np.minimum(base - fold, rear - 1.5 * s)

# The drum. Its carving is what stands off the plain curve of the front.
top = lo[1] + a.drum * (hi - lo)[1]
tier = lo[1] + a.tiers * (hi - lo)[1]
use = (gy < top) & (abs(gx - mid) < 0.72 * R) & m
flat = use & (gy < tier) & (gy > lo[1] + 0.02 * (hi - lo)[1])
A = np.stack([np.ones(flat.sum()), gx[flat] - mid, (gx[flat] - mid) ** 2], 1)
b = face[flat]
k = np.ones(len(b), bool)
for _ in range(5):
    q = np.linalg.lstsq(A[k], b[k], rcond=None)[0]
    e = b - A @ q
    k = abs(e) < 2 * e[k].std()
off = face - (q[0] + q[1] * (gx - mid) + q[2] * (gx - mid) ** 2)
off = np.clip(cv2.medianBlur(np.where(m, off, 0).astype('f4'), 3), -0.75 * R, 0.12 * R)
rows = np.where((Y >= lo[1] + 0.004) & (Y <= top))[0]
turn = np.radians(np.arange(0, 360, 0.5))
part = (turn + np.pi / 4) % np.pi - np.pi / 4  # -45 to 135, then turned over
part = np.where(part > np.pi / 4, np.pi / 2 - part, part)
side = mid + R * np.sin(part)
r = R + cv2.remap(
    off.astype('f4'),
    np.tile(((side - X[0]) / s).astype('f4'), (len(rows), 1)),
    np.tile(rows[:, None].astype('f4'), (1, len(turn))),
    cv2.INTER_LINEAR,
)
# Where a figure hangs over the front, the drum behind it is the usual one.
usual = np.median(r, 1)[:, None]
r = np.minimum(r, usual + 0.1 * R)
D = np.stack([mid + r * np.sin(turn), np.repeat(Y[rows][:, None], len(turn), 1), axis + r * np.cos(turn)], -1)
nr, nt = r.shape
i, j = np.meshgrid(np.arange(nr - 1), np.arange(nt), indexing='ij')
c = lambda i, j: (i * nt + j % nt).ravel()
drum = np.vstack([np.stack([c(i, j), c(i, j + 1), c(i + 1, j + 1)], 1), np.stack([c(i, j), c(i + 1, j + 1), c(i + 1, j)], 1)])
ends = np.array([[mid, D[0, 0, 1], axis], [mid, D[-1, 0, 1], axis]])
j = np.arange(nt)
drum = np.vstack([
    drum,
    np.stack([np.full(nt, nr * nt), (j + 1) % nt, j], 1),
    np.stack([np.full(nt, nr * nt + 1), (nr - 1) * nt + j, (nr - 1) * nt + (j + 1) % nt], 1),
])
D = np.vstack([D.reshape(-1, 3), ends])
# Of the front's own shape below, keep only what stands clear of the drum.
c3 = v[f].mean(1)
out = np.hypot(c3[:, 0] - mid, c3[:, 2] - axis)
row = np.clip(((c3[:, 1] - Y[rows[0]]) / s).astype(int), 0, nr - 1)
clear = out > usual[row, 0] + 0.09 * R
f = f[(c3[:, 1] > top - 0.02 * (hi - lo)[1]) | (clear & (c3[:, 1] > tier))]
m &= gy > top - 0.03 * (hi - lo)[1]

# The back as a sealed solid. It fills everything behind the front half, so that
# no air reaches the hollow side of it.

def solid(m, back, front):
    """A closed slab between two heights over m."""
    at = np.full(m.shape, -1)
    at[m] = np.arange(m.sum())
    p = np.vstack([np.stack([gx[m], gy[m], h_[m]], 1) for h_ in (back, front)])
    q = np.stack([at[:-1, :-1], at[:-1, 1:], at[1:, 1:], at[1:, :-1]], -1).reshape(-1, 4)
    q = q[(q >= 0).all(1)]
    f = np.vstack([q[:, [0, 2, 1]], q[:, [0, 3, 2]]])
    way = np.vstack([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]])
    _, first, n = np.unique(np.sort(way, 1), axis=0, return_index=True, return_counts=True)
    e = way[first[n == 1]]
    k = m.sum()
    side = [np.stack([e[:, 1], e[:, 0], e[:, 0] + k], 1), np.stack([e[:, 1], e[:, 0] + k, e[:, 1] + k], 1)]
    return p, np.vstack([f, *side, f[:, ::-1] + k]), np.unique(e)


p0, sheet, b = solid(m, z, np.maximum(cv2.medianBlur(rear.astype('f4'), 3) - 0.5 * s, z + 0.5 * s))
k = len(p0) // 2
seam = np.vstack([p0[b], p0[b + k]])

# An arm held clear of the body is a front half too. Give it a round back of its own.
o = np.stack([gx.ravel(), gy.ravel(), face.ravel() - 0.75 * s], 1)
at_, line, _ = ray.intersects_location(o, np.tile([0, 0, -1.0], (len(o), 1)), multiple_hits=False)
gap = (whole & ~m).ravel().astype(float)
gap[line] = o[line, 2] - at_[:, 2]
gap = gap.reshape(gx.shape)
arm = whole & (gap > 0.025) & (cv2.dilate(face.astype('f4'), np.ones((3, 3))) - cv2.erode(face.astype('f4'), np.ones((3, 3))) < 0.03)
arm = ndimage.binary_opening(arm, iterations=2)
kinds, k = ndimage.label(arm)
size = ndimage.sum(arm, kinds, range(1, k + 1))
arm = np.isin(kinds, 1 + np.where(size > 60)[0])
print('clear of the body', arm.sum())
p2, limb = np.zeros((0, 3)), np.zeros((0, 3), int)
if arm.any():
    deep = np.sqrt(np.maximum(solve(arm, np.full(m.shape, 2.0)), 0)) * s
    p2, limb, _ = solid(arm, face - 1.0 * s - np.minimum(deep, gap - 1.5 * s).clip(0.5 * s), face - 0.5 * s)
V = [v, p0, D, p2]
F = [f, sheet, drum, limb]
for one in filter(None, a.fill.split(';')):
    balls = np.array(one.split(','), float).reshape(-1, 4)
    dots = np.vstack([trimesh.creation.icosphere(3, k[3]).vertices + k[:3] for k in balls])
    form = trimesh.convex.convex_hull(dots).subdivide()
    V.append(np.asarray(form.vertices)), F.append(np.asarray(form.faces))
F = np.vstack([k + n for k, n in zip(F, np.cumsum([0] + [len(k) for k in V[:-1]]))])
V = np.vstack(V)
if a.raw:
    np.savez(a.out, v=V.astype('f4'), f=F.astype('i4'), up=1)
    sys.exit()

# One closed skin, evened where the two halves meet.
v, f = pack.skin(np.stack([V[:, 0], -V[:, 2], V[:, 1]], 1), F, a.cells)
v = np.stack([v[:, 0], v[:, 2], -v[:, 1]], 1)
near = cKDTree(seam).query(v, workers=-1)[0] / (hi - lo)[1]
keep = np.exp(-((near / 0.014) ** 2))
e = np.unique(np.sort(np.vstack([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]]), 1), axis=0)
link = sparse.csr_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), (len(v), len(v)))
link = link + link.T
link = sparse.diags(1 / np.maximum(np.asarray(link.sum(1)).ravel(), 1)) @ link
for k in range(120):
    v = v + (keep * (0.6 if k % 2 == 0 else -0.55))[:, None] * (link @ v - v)
for k in range(12):
    v = v + 0.5 * keep[:, None] * (link @ v - v)
foot = v[v[:, 1] < v[:, 1].min() + 0.03]
size = a.height / np.ptp(v[:, 1])
v = (v - [(foot[:, 0].min() + foot[:, 0].max()) / 2, v[:, 1].min(), (foot[:, 2].min() + foot[:, 2].max()) / 2]) * size
n = pack.normals(v, f)
np.savez(a.out, v=v.astype('f4'), f=f.astype('i4'), n=n.astype('f4'), up=1)
pack.log(a.out, len(v), len(f), np.ptp(v, axis=0).round(2))
