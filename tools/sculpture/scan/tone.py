"""tone.py in.npz: adds a quiet tone where the stone was painted, from the scan's colours. The 1925 plate shows it faint."""

import sys

from rays import *
from scipy.spatial import cKDTree
import scipy.sparse as sp

s = np.load('scan.npz')
d = dict(np.load(sys.argv[1]))
tex = cv2.imread('tex.png')
H, W = tex.shape[:2]
T = s['v'][s['f']].astype('f4')
U = s['uv'][s['f']].astype('f4')
a = np.linalg.norm(np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0]), axis=1)
rng = np.random.default_rng(0)
i = rng.choice(len(a), 5_000_000, p=a / a.sum())
r = rng.random((len(i), 2)).astype('f4')
k = r.sum(1) > 1
r[k] = 1 - r[k]
B = np.c_[1 - r.sum(1), r]
P = np.einsum('nk,nkd->nd', B, T[i])
u = np.einsum('nk,nkd->nd', B, U[i])
c = tex[((1 - u[:, 1]) * H).astype(int).clip(0, H - 1), (u[:, 0] * W).astype(int).clip(0, W - 1)].astype('f4')
hi, lo = c.max(1), c.min(1)
sat = (hi - lo) / np.maximum(hi, 1)
st = lambda x, a, b: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
lum = c @ np.array([0.11, 0.59, 0.3], 'f4')
paint = np.maximum(st(sat, 0.3, 0.55) * st(lum, 30, 70) * 0.34, (1 - st(lum, 38, 95)) * 0.5)
_, j = cKDTree(P).query(d['v'], k=4, workers=-1)
t = 0.8 * (1 - paint[j].mean(1))
if 'kind' in d:
    t[d['kind'] == 1] = 0.2
d['tone'] = t.astype('f4')
np.savez(sys.argv[1], **d)
print('tone', np.percentile(t, [1, 10, 50]))
