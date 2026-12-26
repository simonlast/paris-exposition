"""solid.py raw.npz solid.npz [d [pit [wall]]] -- one closed solid from the cracked double skin that trellis.py makes, ready for pack.py --clean.

Cells that hardly see the sky are inside, whatever holes the skin has. They
are handed to wrap.py as points, so nothing can leak in, and the skin is then
calmed a little on its distances so that small pocks do not cost triangles.
`wall` is for a carving that is open at the back, where it stands against one.
"""
import sys, time
import numpy as np, trimesh
from scipy import ndimage as nd
from skimage.measure import marching_cubes
from wrap import wrap

t0 = time.time()
d = np.load(sys.argv[1])
v, f = d['v'].astype(float), d['f'].astype(int)
if 'up' not in d:
    v = np.stack([v[:, 0], v[:, 2], -v[:, 1]], 1)
H = np.ptp(v[:, 1])
# a wide piece such as a bust gets larger cells, or its box would not fit in memory
h = max(H * .0013, (np.prod(np.ptp(v, axis=0)) / 6e7) ** (1 / 3))
D = max(H, h / .0013) * (float(sys.argv[3]) if len(sys.argv) > 3 else .0024)
lo = v.min(0) - 12 * h
n = np.ceil((v.max(0) + 12 * h - lo) / h).astype(int)
m = trimesh.Trimesh(v, f, process=False)
# A piece that is cut off flat at the foot stands on a floor, or its hollow would open downwards.
g, y = H * 3, v[:, 1].min() - h * .5
floor = trimesh.Trimesh([[-g, y, -g], [g, y, -g], [g, y, g], [-g, y, g]], [[0, 2, 1], [0, 3, 2]], process=False)
behind = v[:, 2].min() - h * .5 if len(sys.argv) > 5 else None
stops = [m, floor]
if behind is not None:
    stops.append(trimesh.Trimesh([[-g, -g, behind], [g, -g, behind], [g, g, behind], [-g, g, behind]], [[0, 1, 2], [0, 2, 3]], process=False))
ray = trimesh.ray.ray_pyembree.RayMeshIntersector(trimesh.util.concatenate(stops), scale_to_box=False)
p = np.stack(np.meshgrid(*[lo[k] + np.arange(1, n[k], 2) * h for k in range(3)], indexing='ij'), -1)
shape, p = p.shape[:3], p.reshape(-1, 3)
free, left = np.zeros(len(p)), np.arange(len(p))
sides = np.vstack([np.eye(3), -np.eye(3)])
K = 40
ring = [np.array([np.sqrt(1 - y * y) * np.cos(2.4 * i), y, np.sqrt(1 - y * y) * np.sin(2.4 * i)]) for i, y in enumerate(1 - (2 * np.arange(K) + 1) / K)]
for w in [*sides, *ring[::7], *(r for i, r in enumerate(ring) if i % 7)]:
    free[left] += ~ray.intersects_any(p[left], np.tile(w, (len(left), 1)))
    left = left[free[left] < 4]
dark = np.zeros(len(p), bool)
dark[left] = True
dark &= p[:, 1] > y
if behind is not None:
    dark &= p[:, 2] > behind
label, _ = nd.label(dark.reshape(shape))
size = np.bincount(label.ravel())
size[0] = 0
inside = np.isin(label, np.nonzero(size > 300)[0]).ravel()
print(f'{time.time() - t0:.0f}s inside cells', inside.sum(), flush=True)
q, _ = trimesh.sample.sample_surface(m, 2500000, seed=1)
q = np.vstack([q, p[inside]])
F = wrap(q, lo, n, h, D)
if len(sys.argv) > 4:
    # A wider wrap bridges holes in the cloth. It may fill a pit to within this
    # depth of the surface, so folds that are only shallow stay as they are.
    F = np.minimum(F, wrap(q, lo, n, h, H * .0065) + float(sys.argv[4]) * H / h)
F = nd.gaussian_filter(F, .8)
a, b, _, _ = marching_cubes(F, 0)
s = trimesh.Trimesh(a * h + lo, b, process=False)
s = max(s.split(only_watertight=False), key=lambda e: e.area)
if s.volume < 0:
    s.invert()
print(f'{time.time() - t0:.0f}s closed', s.is_watertight, len(s.faces), 'faces, volume', round(s.volume / H ** 3, 4))
np.savez(sys.argv[2], v=s.vertices.astype('f4'), f=s.faces.astype('i4'), up=1)
