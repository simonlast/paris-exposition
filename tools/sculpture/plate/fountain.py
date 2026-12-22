"""fountain.py in.npz out.npz : mends the small marble fountain beside the woman with the sword.

The shaping model gave the scroll, the flowers and the girl well. It left her upper arms out and spread her shoulders over the
pilasters, tore the slab and the back at the ground, and cut slits into the hair and the scroll. Everything is one distance field."""
import sys

import numpy as np
import trimesh
from scipy import ndimage as nd
from scipy.interpolate import PchipInterpolator
from skimage.measure import marching_cubes
from tortoise import join, limb
from weldn import field

A = lambda *p: np.array(p, float)
ease = lambda x: (lambda u: u * u * (3 - 2 * u))(np.clip(x, 0, 1))


def block(p, lo, hi, r=0.003):
    c, half = (np.array(lo) + hi) / 2, (np.array(hi) - lo) / 2 - r
    q = np.abs(p - c) - half
    return np.linalg.norm(np.maximum(q, 0), axis=-1) + np.minimum(q.max(-1), 0) - r


def drum(p, c, r, lo, hi, edge=0.003):
    q = np.stack([np.hypot(p[..., 0] - c[0], p[..., 2] - c[1]) - r + edge, np.abs(p[..., 1] - (lo + hi) / 2) - (hi - lo) / 2 + edge], -1)
    return np.linalg.norm(np.maximum(q, 0), axis=-1) + np.minimum(q.max(-1), 0) - edge


d = np.load(sys.argv[1])
V = d['v'].astype(float)
D, X, Y, Z, h = field(V, d['f'], V.min(0) - 0.004, V.max(0) + 0.004, h=0.0013, reach=0.008, N=6000000)
cap = lambda x: np.clip(x, -0.008, 0.008)


def part(lo, hi):
    c = tuple(slice(*np.searchsorted(g, (a, b))) for g, a, b in zip((X, Y, Z), lo, hi))
    return c, np.stack(np.meshgrid(X[c[0]], Y[c[1]], Z[c[2]], indexing='ij'), -1)


# Slits in the scroll and over the brow are closed, then the scroll's plain back is calmed; the flowers in front stay
c, p = part(A(-0.23, 0.39, -0.18), A(0.23, 0.51, 0.09))
full = nd.grey_erosion(nd.grey_dilation(-D[c], size=(13, 13, 13)), size=(13, 13, 13))
w = ease((0.045 - p[..., 2]) / 0.03) * ease((p[..., 1] - 0.40) / 0.03)
D[c] += (np.minimum(D[c], -full) - D[c]) * w
D[c] += (nd.gaussian_filter(D[c], 0.006 / h) - D[c]) * w
c, p = part(A(-0.05, 0.215, -0.05), A(0.05, 0.285, 0.07))
full = -nd.grey_erosion(nd.grey_dilation(-D[c], size=(9, 9, 9)), size=(9, 9, 9))
w = ease((0.036 - np.linalg.norm((p - A(0, 0.250, 0.012)) * [0.85, 1, 0.8], axis=-1)) / 0.014)
D[c] += (nd.gaussian_filter(np.minimum(D[c], full), 0.003 / h) - D[c]) * w
# Shoulders back off the pilasters, and the upper arms that lead to the raised forearms
c, p = part(A(-0.17, 0.08, -0.09), A(0.17, 0.27, 0.06))
x = np.abs(p[..., 0])
w = ease((x - 0.066) / 0.010) * ease((0.142 - x) / 0.004) * ease((p[..., 1] - 0.085) / 0.03) * ease((0.225 - p[..., 1]) / 0.04)
D[c] += (np.maximum(D[c], cap(p[..., 2] + 0.0235)) - D[c]) * w
# The bent sausages the model laid behind her head, where her arms should have been
w = ease((x - 0.043) / 0.006) * ease((0.090 - x) / 0.008) * ease((p[..., 1] - 0.155) / 0.012) * ease((0.250 - p[..., 1]) / 0.012)
D[c] += (np.maximum(D[c], cap(p[..., 2] + 0.030)) - D[c]) * w
for s in (-1, 1):
    arm = limb(p, (A(s * 0.050, 0.134, -0.026), 0.0205), (A(s * 0.072, 0.158, -0.018), 0.0185), (A(s * 0.104, 0.226, -0.006), 0.0145), k=0.01)
    D[c] = cap(join(D[c], arm, 0.007))
# Her hair is ribbed over the ears in A45568S
c, p = part(A(-0.075, 0.14, -0.04), A(0.075, 0.23, 0.05))
x = np.abs(p[..., 0])
w = ease((x - 0.032) / 0.006) * ease((0.032 - np.linalg.norm((p - A(0, 0.184, 0.004)) * [0, 1, 1], axis=-1)) / 0.010) * ease((0.054 - x) / 0.003)
D[c] = cap(D[c] + 0.0014 * w * np.cos(2 * np.pi * (p[..., 2] - 0.25 * (p[..., 1] - 0.184)) / 0.0075))
# Torn scraps between legs and pilasters go, and so does a stray shelf over her head
c, p = part(A(-0.09, -0.45, -0.09), A(0.09, -0.02, 0.03))
w = ease((-0.046 - p[..., 0]) / 0.004) * ease((-0.17 - p[..., 1]) / 0.02) + ease((p[..., 0] - 0.050) / 0.006) * ease((-0.14 - p[..., 1]) / 0.02)
w = np.maximum(w, ease((np.abs(p[..., 0]) - 0.0635) / 0.003) * ease((-0.03 - p[..., 1]) / 0.03)) * (np.abs(p[..., 0]) < 0.0755)
D[c] += (np.maximum(D[c], cap(p[..., 2] + 0.079)) - D[c]) * w
c, p = part(A(-0.08, 0.24, -0.04), A(0.08, 0.30, 0.06))
w = ease((0.066 - np.abs(p[..., 0])) / 0.01) * ease((p[..., 1] - 0.2525) / 0.004) * ease((0.290 - p[..., 1]) / 0.01)
D[c] += (np.maximum(D[c], cap(p[..., 2] + 0.006)) - D[c]) * w
# Her other leg, close beside the first and hidden by it in the plate
c, p = part(A(-0.06, -0.44, -0.09), A(0.09, -0.03, 0.10))
shape = np.array(
    [
        [0.030, -0.075, -0.034, 0.0350],
        [0.028, -0.140, -0.028, 0.0335],
        [0.021, -0.205, -0.016, 0.0262],
        [0.019, -0.235, -0.015, 0.0235],
        [0.020, -0.285, -0.025, 0.0228],
        [0.018, -0.340, -0.026, 0.0165],
        [0.016, -0.390, -0.025, 0.0125],
    ]
)
# Read level by level. A chain of round limbs leaves a ring at every link.
q = PchipInterpolator(shape[::-1, 1], shape[::-1][:, [0, 2, 3]])(np.clip(p[0, :, 0, 1], -0.39, -0.075))
leg = np.hypot(p[..., 0] - q[None, :, None, 0], p[..., 2] - q[None, :, None, 1]) - q[None, :, None, 2]
leg = np.maximum(leg + 0.024 * ease((p[..., 1] + 0.190) / 0.105), -0.396 - p[..., 1])  # it sinks into the thigh that is there
foot = limb(p, (A(0.016, -0.392, -0.030), 0.0135), (A(0.016, -0.394, -0.006), 0.0125), (A(0.018, -0.4015, 0.022), 0.0095), k=0.004)
for i, r in enumerate((0.0058, 0.0046, 0.0043, 0.0040, 0.0037)):
    toe = A(0.0065 + 0.0075 * i, -0.4045, 0.0275 - 0.0026 * i)
    foot = join(foot, limb(p, (toe, r), (toe + A(0.001, -0.0005, 0.0095 - 0.001 * i), r)), 0.0025)
D[c] = cap(join(D[c], join(leg, foot, 0.007), 0.004))
# A quiet wall behind her legs
c, p = part(A(-0.09, -0.46, -0.12), A(0.09, 0.08, -0.05))
D[c] = cap(np.minimum(D[c], block(p, (-0.076, -0.45, -0.115), (0.076, 0.055, -0.079))))
# The slab with its round basin, the disc under her foot, and the foot of the back
c, p = part(A(-0.24, -0.52, -0.20), A(0.24, -0.36, 0.20))
D[c] = np.where(p[..., 1] < -0.4325, 0.008, D[c])
out = (np.abs(p[..., 0]) > 0.1665) | (p[..., 2] > 0.157)
D[c] = np.where(out & (p[..., 1] < -0.40), 0.008, D[c])
rim = np.hypot(p[..., 0] + 0.034, p[..., 2] + 0.007)
D[c] = np.where((p[..., 1] < -0.4085) & (rim > 0.0715) & (p[..., 2] > -0.02), 0.008, D[c])
slab = block(p, (-0.166, -0.497, -0.166), (0.166, -0.431, 0.156), 0.0035)
basin = np.maximum(drum(p, (0.0015, 0.014), 0.106, -0.465, -0.40), -0.030 - p[..., 2])
slab = -join(-slab, basin, 0.003)
disc = drum(p, (-0.034, -0.007), 0.075, -0.47, -0.4085, 0.004)
back = block(p, (-0.151, -0.45, -0.164), (0.151, -0.365, -0.085), 0.003)
for s in (-1, 1):
    x = sorted((s * 0.0755, s * 0.1650))
    pier = block(p, (x[0], -0.44, -0.12), (x[1], -0.3530, -0.0150), 0.002)
    panel = block(p, (x[0] + 0.012, -0.424, -0.0168), (x[1] - 0.012, -0.367, 0.02), 0.001)
    D[c] = np.minimum(D[c], np.maximum(pier, -panel))
D[c] = cap(np.minimum(np.minimum(np.minimum(D[c], slab), disc), back))

D = nd.gaussian_filter(D, 0.45)
a, b, _, _ = marching_cubes(np.pad(D, 1, constant_values=1.0), 0.0)
m = max(trimesh.Trimesh((a - 1) * h + [X[0], Y[0], Z[0]], b).split(only_watertight=False), key=lambda q: len(q.faces))
print(m.is_watertight, len(m.faces), h)
np.savez(sys.argv[2], v=np.asarray(m.vertices).astype('f4'), f=np.asarray(m.faces).astype('i4'), up=1)
