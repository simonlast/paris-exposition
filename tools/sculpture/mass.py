"""mass.py public/sculpture/NAME.bin out.npz [blur] -- a cast reduced to its plain mass.

For a group that a plate shows only as an outline. Faces, hands and folds go, height, stance and bulk stay,
so nothing on it claims to be known. blur is a share of the height."""
import sys
import numpy as np
import trimesh
from scipy import ndimage as nd
from skimage.measure import marching_cubes

raw = open(sys.argv[1], 'rb').read()
unit = np.frombuffer(raw, '<f4', 1, 4)[0]
n, k = np.frombuffer(raw, '<u4', 2, 8).tolist()
at = 24
v = np.frombuffer(raw, '<i2', n * 3, at).reshape(-1, 3) / 32767 * unit
for width in (6, 4, 3):
    at += n * width + (-(n * width) % 4)
f = np.frombuffer(raw, '<u2' if n < 65536 else '<u4', k, at).reshape(-1, 3).astype(int)
tall = np.ptp(v[:, 1])
h = tall / 260
blur = float(sys.argv[3]) if len(sys.argv) > 3 else 0.022
lo = v.min(0) - 12 * h
size = np.ceil((np.ptp(v, 0) + 24 * h) / h).astype(int)
# Points close together over the skin, then everything they enclose.
p = trimesh.Trimesh(v, f).sample(3_000_000, seed=1)
g = np.zeros(size, bool)
g[tuple(((p - lo) / h).astype(int).T)] = True
g = nd.binary_closing(g, iterations=4)
g[:, 12:14] |= nd.binary_fill_holes(g[:, 12:20].any(1))[:, None]
# Level by level as well, because a cast can be open below.
for i in range(size[1]):
    g[:, i] = nd.binary_fill_holes(g[:, i])
g = nd.binary_fill_holes(g)
d = nd.gaussian_filter(g.astype('f4'), blur * tall / h)
q, t, _, _ = marching_cubes(d, 0.42)
m = max(trimesh.Trimesh(q * h + lo, t).split(only_watertight=False), key=lambda s: abs(s.volume))
if m.volume < 0:
    m.invert()
o = np.asarray(m.vertices)
o[:, 1] = np.maximum(o[:, 1], 0)
print(len(m.faces), m.bounds.round(3).tolist())
np.savez(sys.argv[2], v=o.astype('f4'), f=np.asarray(m.faces).astype('i4'), n=np.asarray(m.vertex_normals).astype('f4'), up=1)
