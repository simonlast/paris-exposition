"""reshade.py cast full.npz [bounce 0..1] : makes cast-shade.webp again from the full shape, without a new cast.

The rays start 1 mm above the skin, so fingers, locks and shallow cuts get a shade of their own. They used to start 9 mm out and passed
over all of it. `bounce` is how much light the bright stuff throws back into its own hollows: 0 none, .45 bronze, .6 marble."""
import os
import sys

import numpy as np
from PIL import Image
from scipy.spatial import cKDTree

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from patina import pack, read

cast, full = sys.argv[1:3]
back = float(sys.argv[3]) if len(sys.argv) > 3 else 0
SIZE = 1536
v, uv, _, f = read(cast + '.bin')
own, bary = pack.raster(uv, f, SIZE)
at = own >= 0
p = (v[f[own[at]]] * bary[at][..., None]).sum(1)
d = np.load(full)
V, F = d['v'].astype(float), d['f']
n = np.asarray(Image.open(cast + '-normal.webp').convert('RGB').resize((SIZE,) * 2, Image.BOX))[at] / 127.5 - 1.0
n /= np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-6)
gap, i = cKDTree(V).query(p, k=3, workers=-1)
w = 1 / (gap + 1e-5)
skin = (V[i] * w[..., None]).sum(1) / w.sum(1, keepdims=True)
skin = np.where(gap[:, :1] < 0.006, skin, p)
low = v[:, 1].min() - 0.004
floor = np.array([[-3, low, -3], [3, low, -3], [3, low, 3], [-3, low, 3.0]])
with_floor = pack.caster(np.vstack([V, floor]), np.vstack([F, np.array([[0, 2, 1], [0, 3, 2]]) + len(V)]))
a = pack.shade([with_floor], skin, n, rays=48, reach=0.25) ** 0.72
if back:  # Jimenez and others, 2016
    x, y, z = 2.0404 * back - 0.3324, -4.7951 * back + 0.6417, 2.7552 * back + 0.6903
    a = np.maximum(np.maximum(a, ((a * x + y) * a + z) * a), 0.15)
A = np.ones((SIZE,) * 2, 'f4')
A[at] = a
(A,) = pack.spread(at, A)
Image.fromarray(np.round(A * 255).astype('u1')).convert('RGB').save(cast + '-shade.webp', quality=84, method=4)
print(cast, 'mean', round(float(a.mean()), 3))
