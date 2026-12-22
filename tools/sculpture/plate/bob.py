"""bob.py in.npz out.npz : the head of the seated girl made as broad and round as the plate has it, and her upper arm calmed.

Beside A45501S her head was a tenth too small, the crown flat with a peak, a pit stood open at the temple and the side lock was a rope."""
import sys

from soften import *

sys.path.insert(0, '/home/user/py')
from rl import *

d = np.load(sys.argv[1])
v = d['v'].astype(float)
grow = np.clip((v[:, 1] - 0.145) / 0.06, 0, 1)
grow = grow * grow * (3 - 2 * grow) * np.clip((v[:, 0] + 0.20) / 0.05, 0, 1)
mid = np.array([-0.030, 0.150, -0.030])
v += (v - mid) * (0.10 * grow)[:, None]
s = Scan(v, d['f'])
o, q, R = ortho(0, 5, np.array([-0.05, 0.2, 0]), 0.17, 500)
spots = []
grown = lambda a: int(np.clip((a - 250) * 1.1 + 250, 0, 499))
for a, b, r, g in ((292, 226, 0.026, 0.010), (318, 160, 0.036, 0.0055), (315, 270, 0.036, 0.0055), (308, 335, 0.030, 0.0045)):
    i = grown(b) * 500 + grown(a)
    spots.append((s.cast(o[i][None], q[i][None])[2][0], r, g))
o, q, R = ortho(0, 5, np.array([0.18, 0, 0]), 0.17, 500)
for a, b, r, g in ((185, 295, 0.050, 0.011), (270, 345, 0.050, 0.011), (215, 250, 0.045, 0.009)):
    i = b * 500 + a
    spots.append((s.cast(o[i][None], q[i][None])[2][0] + q[0] * 0.012, r, g))
D, X, Y, Z, h = field(v, d['f'], v.min(0), v.max(0), h=0.0015, reach=0.008, N=5000000)


def part(lo, hi):
    c = tuple(slice(*np.searchsorted(g, (a, b))) for g, a, b in zip((X, Y, Z), lo, hi))
    return c, np.stack(np.meshgrid(X[c[0]], Y[c[1]], Z[c[2]], indexing='ij'), -1)


for p, r, g in spots:
    c, G = part(p - r, p + r)
    w = np.clip((r - np.linalg.norm(G - p, axis=-1)) / (r * 0.5), 0, 1)
    w = w * w * (3 - 2 * w)
    for _ in range(2):
        D[c] += (nd.gaussian_filter(D[c], g / h / 1.4) - D[c]) * w
# A round crown under and between the locks; it sinks away toward the fringe
c, G = part(np.array([-0.20, 0.13, -0.20]), np.array([0.16, 0.40, 0.12]))
m, r, k = np.array([-0.022, 0.236, -0.040]), np.array([0.124, 0.137, 0.116]), 0.007
P = (G - m) / r
P[..., 1] = np.where(P[..., 1] < 0, 0.35 * P[..., 1], P[..., 1])  # below its widest line the hair hangs, it does not curl in
ease = lambda x: (lambda u: u * u * (3 - 2 * u))(np.clip(x, 0, 1))
front = ease(((G - m) @ np.array([-0.707, 0, 0.707]) + 0.01) / 0.10) * ease((0.355 - G[..., 1]) / 0.10)
dome = (np.linalg.norm(P, axis=-1) - 1) * r.min() + front * 0.027 + ease((0.300 - G[..., 1]) / 0.12) * 0.016
dome = np.maximum(dome, 0.212 - G[..., 1])
t = np.clip(0.5 + 0.5 * (D[c] - dome) / k, 0, 1)
D[c] = np.where(dome < 0.02, D[c] + (dome - D[c]) * t - k * t * (1 - t), D[c])
D = nd.gaussian_filter(D, 0.45)
a, b, _, _ = marching_cubes(np.pad(D, 1, constant_values=1.0), 0.0)
m = max(trimesh.Trimesh((a - 1) * h + [X[0], Y[0], Z[0]], b).split(only_watertight=False), key=lambda q: len(q.faces))
print(m.is_watertight, len(m.faces))
np.savez(sys.argv[2], v=np.asarray(m.vertices).astype('f4'), f=np.asarray(m.faces).astype('i4'), up=1)
