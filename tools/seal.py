"""Model the seal of dark polished stone on the lawn behind the Spanish pavilion.

    python tools/seal.py raw.npz 0.0025
    python tools/sculpture/pack.py raw.npz public/sculpture/espagne-seal --height 0.546 --still --faces 12000 --cells 320 --far 5000

A45637 and A45638S show it from behind, once from each side. Both cameras are
solved, so head, nose, shoulder, tail and the corners of its block were found by crossing
their rays, within a few pixels. It is one stone: a low block with a rounded back, and the seal
lying on it, its tail turned to one corner. x is across, y up, z towards the tail, in metres
from the top of the plinth. The far side of the chest is inferred.
"""
import sys

import numpy as np
from scipy import ndimage
from skimage import measure

step = float(sys.argv[2]) if len(sys.argv) > 2 else 0.0025
lo, hi = np.array([-0.26, -0.02, -0.35]), np.array([0.27, 0.6, 0.31])
n = np.ceil((hi - lo) / step).astype(int)
X, Y, Z = np.meshgrid(*[np.float32(lo[a] + step * np.arange(n[a])) for a in range(3)], indexing='ij')


def melt(a, b, k):
    h = np.clip(0.5 + 0.5 * (b - a) / k, 0, 1)
    return b * (1 - h) + a * h - k * h * (1 - h)


def limb(points, thin=lambda t: 1.0):
    """Limb through points (z, y, x, half depth, half width), each round in its own measure."""
    p = np.array(points, float)
    fine = []
    # A soft curve through the points.
    for i in range(len(p) - 1):
        a, b, c, d = p[max(i - 1, 0)], p[i], p[i + 1], p[min(i + 2, len(p) - 1)]
        for t in np.linspace(0, 1, 9, endpoint=False):
            fine.append(0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t**2 + (3 * b - a - 3 * c + d) * t**3))
    fine.append(p[-1])
    best = None
    for a, b in zip(fine, fine[1:]):
        k = (a[4] + b[4]) / (a[3] + b[3])
        A, B = a[[2, 1, 0]] / [k, 1, 1], b[[2, 1, 0]] / [k, 1, 1]
        D = B - A
        t = np.clip(((X / k - A[0]) * D[0] + (Y - A[1]) * D[1] + (Z - A[2]) * D[2]) / (D @ D), 0, 1)
        r = np.sqrt((X / k - A[0] - t * D[0]) ** 2 + (Y - A[1] - t * D[1]) ** 2 + (Z - A[2] - t * D[2]) ** 2)
        r = (r - a[3] - t * (b[3] - a[3])) * min(k, 1)
        best = r if best is None else np.minimum(best, r)
    return best


# The block: upright sides, a rounded back, its far end rolled over.
half, tail, head = 0.208, 0.262, -0.268
back = 0.088 + 0.056 * np.sqrt(np.clip(1 - (X / 0.235) ** 2, 0, 1))
back = back - 0.07 * np.clip((head + 0.14 - Z) / 0.14, 0, 1) ** 2.4
sides = np.maximum(np.maximum(np.abs(X) - half, Z - tail), head - Z)
block = -melt(-(Y - back) * 0.93, -sides, 0.012)
block = np.maximum(block, -Y)

body = limb([
    (0.235, 0.1, 0.19, 0.014, 0.032),
    (0.17, 0.125, 0.145, 0.036, 0.055),
    (0.09, 0.155, 0.08, 0.07, 0.092),
    (0.0, 0.185, 0.0, 0.11, 0.125),
    (-0.09, 0.222, -0.042, 0.123, 0.12),
    (-0.155, 0.29, -0.049, 0.108, 0.086),
    (-0.187, 0.38, -0.05, 0.088, 0.062),
    (-0.201, 0.455, -0.05, 0.07, 0.05),
    (-0.207, 0.505, -0.05, 0.05, 0.043),
])
# The back is planed to one broad face that meets both flanks in an edge.
plane = 0.128 + (0.2 - Z) * 0.762 + 4 * np.clip(-0.075 - Z, 0, 1)
body = -melt(-body, (plane - Y) * 0.8, 0.006)
snout = limb([(-0.2, 0.513, -0.05, 0.044, 0.04), (-0.255, 0.53, -0.056, 0.028, 0.028), (-0.284, 0.538, -0.059, 0.016, 0.019)])
seal = melt(body, snout, 0.03)
# So is the top of the head, from the nose to the nape.
seal = -melt(-seal, 0.546 + 0.12 * np.clip(Z + 0.2, -1, 0) - 0.5 * np.clip(Z + 0.2, 0, 1) - Y, 0.006)
# The fore flippers lie flat, spread to both sides under the chest.
for s in (1, -1):
    flipper = limb([
        (-0.13, 0.18, -0.04 + s * 0.06, 0.045, 0.05),
        (-0.17, 0.15, -0.035 + s * 0.11, 0.024, 0.04),
        (-0.195, 0.128, -0.03 + s * 0.15, 0.012, 0.045),
    ])
    # Three grooves between the toes.
    along = np.clip((-0.15 - Z) / 0.05, 0, 1)
    flipper = flipper + 0.004 * along * np.exp(-(((np.abs(((X + 0.03) * s + 0.35 * Z) / 0.024 % 1 - 0.5)) / 0.16) ** 2))
    seal = melt(seal, flipper, 0.022)
seal = ndimage.gaussian_filter(seal, 0.003 / step)
whole = melt(seal, block, 0.004)

v, f, *_ = measure.marching_cubes(whole, 0, spacing=(step,) * 3)
# The sketch above counts x to the side of the tail. The walk counts it the other way.
v = (v + lo) * [-1, 1, 1]
f = f[:, ::-1] if np.einsum('ij,ij->i', v[f[:, 0]], np.cross(v[f[:, 1]], v[f[:, 2]])).sum() < 0 else f
# pack.py takes shapes that stand along z.
standing = np.stack([v[:, 0], -v[:, 2], v[:, 1]], 1)
np.savez(sys.argv[1], v=np.float32(standing), f=np.int32(f))
print(len(f), 'triangles', v.min(0).round(3), v.max(0).round(3))
