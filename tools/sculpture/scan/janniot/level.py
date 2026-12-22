"""Stand the fused group on its slab: level it, set metres, drop the museum floor, tuck the rim under a clean slab."""

import sys

sys.path.insert(0, str(__import__('pathlib').Path(__file__).resolve().parents[1]))
from rays import *

d = np.load(sys.argv[1])
v, f = d['v'].astype(float), d['f']
n = d['n'].astype(float) if 'n' in d else None
SC = 1.29 / (0.7512 + 0.606)  # slab depth: 129 cm in the museum's record
P = np.array([0.00370618, -0.01460905, 0.1524041])
nn = np.array([-P[0], 1, -P[1]])
nn /= np.linalg.norm(nn)
yaw = np.arctan(0.02736)  # front edge of the slab
z = np.array([np.sin(-yaw) * 0, 0, 1.0])
x = np.array([1, 0, 0.02736])
x -= nn * (x @ nn)
x /= np.linalg.norm(x)
z = np.cross(x, nn)
R = np.stack([x, nn, z])
c = np.array([0.005, 0, 0.0726])
c[1] = P @ [c[0], c[2], 1]
v = (v - c) @ R.T * SC
n = None if n is None else n @ R.T
W, D = 2.445 * SC / 2, 1.29 / 2
print('scale', SC, 'slab', 2 * W, 2 * D, 'height above slab', v[:, 1].max())
if len(sys.argv) < 3:
    sys.exit()
# Only the slab ends at its edge. A knee may stand past it.
out = np.where(v[:, 1] > 0.05, 0.12, 0)
k = (v[:, 1] > -0.02) & (abs(v[:, 0]) < min(W - 0.004, 1.151) + out) & (abs(v[:, 2]) < D - 0.004 + out)
g = k[f].all(1)
f = f[g]
# the slab's own surface dives just under a clean box near its rim
e = np.minimum(1.155 - abs(v[:, 0]), D - abs(v[:, 2]))
dip = np.clip(1 - e / 0.03, 0, 1)
low = v[:, 1] < 0.03
v[low, 1] = v[low, 1] * (1 - dip[low]) - 0.006 * dip[low]
m = trimesh.Trimesh(v, f, process=False)
cc = trimesh.graph.connected_components(m.face_adjacency, min_len=2000)
q = np.zeros(len(f), bool)
[q.__setitem__(i, True) for i in cc]
f = f[q]
u = np.unique(f)
r = np.full(len(v), -1)
r[u] = np.arange(len(u))
o = dict(v=v[u].astype('f4'), f=r[f].astype('i4'), up=1)
if n is not None:
    o['n'] = n[u].astype('f4')
[o.__setitem__(k_, d[k_][u]) for k_ in ('kind', 'tone') if k_ in d]
np.savez(sys.argv[2], **o)
print(len(u), len(f), 'parts', len(cc))
