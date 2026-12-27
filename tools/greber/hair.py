"""The bowed head of Gréber's herm: one real carving with its own carved hair.
Source: Hiram Powers's Greek Slave, the Smithsonian's full scan of the plaster cast (CC0,
tools/storefront/heads/README.md), made upright by tools/storefront/head_scan.py.
Taken off: the plaster's measuring marks. Moved: her round knot, from the back of the skull
down to a broad low roll at the nape, where A47960S shows a bulge in profile and A47177 its
two ends beside the jaw. The strands that ran to the knot are drawn on down to it.
    python tools/storefront/head_scan.py <the zip> <work>
    python tools/greber/hair.py <work>/c2.npz
"""
import sys
import textwrap
from pathlib import Path
import fast_simplification as fs
import numpy as np
import scipy.sparse as sp
import scipy.sparse.linalg as sl
import trimesh
from scipy import ndimage
from scipy.spatial import cKDTree
from skimage import measure
from trimesh.ray.ray_pyembree import RayMeshIntersector

here = Path(__file__).parent
sys.path.insert(0, str(here))
from one_skin import solid


def ease(u):
    return np.clip(u, 0, 1) ** 2 * (3 - 2 * np.clip(u, 0, 1))


d = np.load(sys.argv[1])
v, f = d['v'].astype(float), d['f']

# The known marks, by the list of head_scan.py, each with the rim around it.
s = (here.parent / 'storefront/head_scan.py').read_text()
for a, b in (('(-49, 8.4, 8)', '(-49, 8.4, 10.9)'), ('(136, 8.5, 8)', '(136, 8.5, 12)'), ('(-141, 5.2, 7)', '(-141, 5.2, 10)')):
    s = s.replace(a, b)
exec(textwrap.dedent(s[s.index('    Cz = -0.075') : s.index('        # the loose curl before the ear')]))


def pips(v, k):
    """Small knobs and pits that stand alone on a calm surface."""
    nn = trimesh.Trimesh(v, f, process=False).vertex_normals
    q = np.where(v[:, 1] > (-0.34 if k == 1 else 0.07))[0][::6]
    tree = cKDTree(v)
    best = np.zeros(len(q))
    for i, (c, near) in enumerate(zip(q, tree.query_ball_point(v[q], 0.0045 * k, workers=-1))):
        p = v[near] - v[c]
        h = p[np.linalg.norm(p, axis=1) > 0.0025 * k] @ nn[c]
        if len(h) >= 20:
            best[i] = abs(np.median(h)) - (1.7 if k == 1 else 1.45) * np.std(h)
    keep = []
    for i in q[np.argsort(-best)][: (best > 0.00025 * k**1.5).sum()]:
        if all(np.linalg.norm(v[i] - v[j]) > 0.004 * k for j in keep):
            keep.append(i)
    return keep, tree


for size in (2.4, 1.6, 1, 1, 0.6):
    keep, tree = pips(v, size)
    print('marks', len(keep))
    for k in keep:
        x, y, z = v[k]
        if z > 0.055 and abs(x) < 0.045 and (abs(y + 0.045) < 0.02 or abs(y) < 0.012):
            continue  # lids, nostrils and lips
        B = np.array(tree.query_ball_point(v[k], 0.0032 * size))
        s = np.zeros(len(v), bool)
        s[B] = True
        M = L.tocsr()[B] @ L.tocsr()
        v[B] = sl.spsolve(M[:, B].tocsc(), -(M @ np.where(s[:, None], 0, v)))

# The back of the head as heights over a globe round C. U runs to her left, W up, in degrees.
C = np.array([0, 0.02, -0.09])
STEP = 0.35
g = np.arange(-95, 95.01, STEP)
U, W = np.meshgrid(g, g)
r = np.hypot(U, W) + 1e-9
q = np.radians(r)
D = np.stack([np.sin(q) * U / r, np.sin(q) * W / r, -np.cos(q)], -1)


def at(x, w, u):
    return ndimage.map_coordinates(x, [(w + 95) / STEP, (u + 95) / STEP], order=1, mode='nearest')


ray = RayMeshIntersector(trimesh.Trimesh(v, f, process=False))
o = (C + D * 0.3).reshape(-1, 3)
hit, i, _ = ray.intersects_location(o, -D.reshape(-1, 3), multiple_hits=False)
h = np.full(len(o), np.nan)
h[i] = np.linalg.norm(hit - C, axis=1)
h = h.reshape(U.shape)
# The place of the knot closes with a smooth skull.
hole = (np.hypot(U - 3, W + 4) < 27) | ~np.isfinite(h)
own = np.where(hole, 0, h)
low = np.where(hole, 0.09, own)
for k, m in ((40, 25), (20, 25), (10, 60), (6, 60)):
    for _ in range(m):
        low = np.where(hole, ndimage.gaussian_filter(low, k), own)
base = ndimage.gaussian_filter(low, 9)
detail = np.where(hole, 0, own - base)
# Strands slide with the knot, 54 degrees down, and less the further they are from it.
k = 1 - np.clip((np.hypot(U, W + 54) - 20) / 88, 0, 1)
k *= ease((86 - np.hypot(U, W)) / 22) * np.maximum(ease((66 - abs(U)) / 22), ease((W - 5) / 20))
k = ndimage.gaussian_filter(k, 6)
new = base + at(detail, W + 54 * k, U + 3 * k)
new += (np.where(hole, new, own) - new) * ease((-50 - W) / 10)
inside = (np.hypot(U, W) < 86) & (W > -50) & ~((abs(U) > 58) & (W < 8))


def close(P, F, apex):
    e = np.vstack([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]])
    have = set(map(tuple, e))
    rim = np.array([x for x in map(tuple, e) if (x[1], x[0]) not in have])
    F = np.vstack([F, np.c_[rim[:, 1], rim[:, 0], np.full(len(rim), len(P))]])
    P = np.vstack([P, apex])
    u, j = np.unique(F, return_inverse=True)
    P, F = P[u], j.reshape(-1, 3)
    return P, F if trimesh.Trimesh(P, F, process=False).volume > 0 else F[:, ::-1]


n = len(g)
j = np.arange(n * n).reshape(n, n)
ok = inside[:-1, :-1] & inside[1:, 1:] & inside[1:, :-1] & inside[:-1, 1:]
a, b, c, e = j[:-1, :-1][ok], j[:-1, 1:][ok], j[1:, 1:][ok], j[1:, :-1][ok]
back = close((C + D * new[..., None]).reshape(-1, 3), np.vstack([np.c_[a, b, c], np.c_[a, c, e]]), C)

# The knot, cut off behind its cord, laid lower and drawn out round the neck.
b = (v[:, 2] < -0.203) & (v[:, 1] > -0.05)
m = trimesh.Trimesh(v, f[b[f].all(1)], process=True)
m = max(m.split(only_watertight=False), key=lambda x: len(x.faces))
p = np.asarray(m.vertices)
c = (p.min(0) + p.max(0)) / 2
p, kf = close(p, np.asarray(m.faces), [c[0], c[1], -0.19])
# The cut side is seen beside the neck from the front, so its rim is rounded off.
k = np.clip((p[:, 2] + 0.232) / 0.034, 0, 1) ** 2
p[:, :2] += (c[:2] - p[:, :2]) * 0.8 * k[:, None]
p = (p - c) * [2, 1.18, 1.05]
# and evened out, or the cut strands end like torn paper.
e = np.vstack([kf[:, [0, 1]], kf[:, [1, 2]], kf[:, [2, 0]]])
A = sp.coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), shape=(len(p),) * 2).tocsr()
A = sp.diags(1 / np.asarray(A.sum(1)).ravel()) @ A
k = ease((p[:, 2] + c[2] + 0.236) / 0.02)[:, None]
for _ in range(400):
    p += 0.9 * k * (A @ p - p)
a = np.radians(30)
p = np.c_[p[:, 0], p[:, 1] * np.cos(a) + p[:, 2] * np.sin(a), -p[:, 1] * np.sin(a) + p[:, 2] * np.cos(a)]
p[:, 2] += 4.5 * p[:, 0] ** 2
p[:, 1] += 1.2 * p[:, 0] ** 2
knot = (p + [0, -0.072, -0.160], kf)

# The scan steps back under the new hair.
w = v - C
r = np.linalg.norm(w, axis=1)
a = np.degrees(np.arccos(np.clip(-w[:, 2] / r, -1, 1)))
l = np.hypot(w[:, 0], w[:, 1]) + 1e-9
x, y = a * w[:, 0] / l, a * w[:, 1] / l
edge = np.minimum.reduce([84 - a, y + 50, np.where(abs(x) < 58, 58 - abs(x) + np.maximum(y - 8, 0), y - 8)])
top = np.where(edge > 0, at(new, y, x) - 0.0045 * ease(edge / 5), 9)
v = np.where((r > top)[:, None], C + w * (top / r)[:, None], v)
# The ends of the band that held her hair stand out behind the ears.
lim = np.interp(v[:, 2], [-0.2, -0.127, -0.112], [0.078, 0.0795, 0.084]) + np.maximum(abs(v[:, 1] + 0.018) - 0.007, 0) * 1.1
b = (v[:, 2] < -0.112) & (v[:, 1] > -0.07)
even(np.flatnonzero(b & (abs(v[:, 0]) > lim - 0.004)))
# Neck, chest and shoulders are hers too. They end in a level cut, 30 cm under the crown.
UP = np.array([0.0376, 0.9653, -0.2586])
FOOT = np.array([0.0592, -0.262, -0.078])
m = trimesh.Trimesh(v, f, process=False).slice_plane(FOOT, UP)
body = close(np.asarray(m.vertices), np.asarray(m.faces), FOOT)

# One closed skin, in cells of 0.7 mm.
cell = 0.0007
lo = np.min([p.min(0) for p, _ in (body, back, knot)], 0) - 8 * cell
hi = np.max([p.max(0) for p, _ in (body, back, knot)], 0) + 8 * cell
n = np.ceil((hi - lo) / cell).astype(int)
full = np.zeros(n, bool)
for part in (body, back, knot):
    full |= solid(*part, lo, n, cell)
full = ndimage.binary_fill_holes(ndimage.binary_closing(full, iterations=2))
lab, k = ndimage.label(full)
full = lab == np.bincount(lab.ravel())[1:].argmax() + 1
u, t, _, _ = measure.marching_cubes(ndimage.gaussian_filter(full.astype(np.float32), 0.85), 0.5)
# Cells leave terraces. The surfaces they came from take them away.
u = lo + u * cell
parts = [trimesh.Trimesh(*x, process=False) for x in (body, back, knot)]
near = np.vstack([x.vertices for x in parts])
face = np.vstack([x.vertex_normals for x in parts])
far, i = cKDTree(near).query(u, k=6, workers=-1)
w = np.exp(-((far / 0.0005) ** 2)) + 1e-9
w /= w.sum(1)[:, None]
q = (face[i] * w[..., None]).sum(1)
q /= np.linalg.norm(q, axis=1)[:, None] + 1e-9
off = ((u - (near[i] * w[..., None]).sum(1)) * q).sum(1)
u -= (off * np.clip((0.0012 - abs(off)) / 0.0005, 0, 1) * (far[:, 0] < 0.002))[:, None] * q
# Plaster and scan have softened the strands. They are cut deeper by their own height.
e = np.vstack([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]])
A = sp.coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), shape=(len(u),) * 2).tocsr()
A = sp.diags(1 / np.asarray(A.sum(1)).ravel()) @ A
soft = u.copy()
for _ in range(45):
    soft = A @ soft
w = np.maximum(ease((u[:, 1] - 0.06) / 0.012), 0.4 * ease((-0.1 - u[:, 2]) / 0.02) * ease((u[:, 1] + 0.035) / 0.02))
u += 1.3 * w[:, None] * (u - soft)
u, t = fs.simplify(u.astype(np.float32), t[:, ::-1].astype(np.int32), target_count=300000)
if trimesh.Trimesh(u, t, process=False).volume < 0:
    t = t[:, ::-1]
np.savez_compressed(here / 'head.npz', v=(u * 1e5).round().astype(np.int16), f=t.astype(np.int32))
print(n, len(u), u.min(0), u.max(0))
