"""Model the glazed elephant of the flower court from A46203S, A46204S, A45446S.

    python tools/elephant.py raw.npz 0.0021 [tusks]
    python tools/sculpture/pack.py raw.npz public/sculpture/court-elephant --height 0.61

The plate shows one design four times: from the right, the left, the front and
behind. Outline and places are read from the right side view, widths from the
front one, in metres. Solids melt into each other as clay does, and the cloth,
straps, ear folds and pot are laid over them. x is across, y up, z ahead.
"""
import sys

import numpy as np
from scipy import ndimage
from scipy.sparse import coo_matrix
from skimage import measure

step = float(sys.argv[2]) if len(sys.argv) > 2 else 0.0019
lo, hi = np.array([-0.16, -0.012, -0.335]), np.array([0.16, 0.63, 0.385])
n = np.ceil((hi - lo) / step).astype(int)
X, Y, Z = np.meshgrid(*[np.float32(lo[a] + step * np.arange(n[a])) for a in range(3)], indexing='ij')
S = np.abs(X)  # both sides alike


def melt(a, b, k):
    h = np.clip(0.5 + 0.5 * (b - a) / k, 0, 1)
    return b * (1 - h) + a * h - k * h * (1 - h)


def carve(a, b, k):
    return -melt(-a, b, k)


def egg(c, r, x=None):
    q = [(v - m) / s for v, m, s in zip((S if x is None else x, Y, Z), c, r)]
    k = np.sqrt(q[0] ** 2 + q[1] ** 2 + q[2] ** 2)
    g = np.sqrt((q[0] / r[0]) ** 2 + (q[1] / r[1]) ** 2 + (q[2] / r[2]) ** 2) + 1e-6
    return k * (k - 1) / g


def limb(points, across=None, squash=1.0):
    """Round limb through points (x, y, z, radius). Returns distance and place."""
    best, along = None, None
    x = S if across is None else across
    for i in range(1, len(points)):
        a, b = np.array(points[i - 1], float), np.array(points[i], float)
        d = b[:3] - a[:3]
        t = np.clip(((x - a[0]) * d[0] + (Y - a[1]) * d[1] + (Z - a[2]) * d[2]) / (d @ d), 0, 1)
        r = np.sqrt(((x - a[0] - t * d[0]) / squash) ** 2 + (Y - a[1] - t * d[1]) ** 2 + (Z - a[2] - t * d[2]) ** 2) - (a[3] + t * (b[3] - a[3]))
        if best is None:
            best, along = r, t
        else:
            along = np.where(r < best, i - 1 + t, along)
            best = np.minimum(best, r)
    return best, along


def smooth(points, m=7):
    p = np.array(points, float)
    out = []
    for i in range(len(p) - 1):
        q = [p[max(0, i - 1)], p[i], p[i + 1], p[min(len(p) - 1, i + 2)]]
        for s in np.arange(m) / m:
            out.append(0.5 * (2 * q[1] + (q[2] - q[0]) * s + (2 * q[0] - 5 * q[1] + 4 * q[2] - q[3]) * s**2 + (3 * q[1] - q[0] - 3 * q[2] + q[3]) * s**3))
    return [*out, p[-1]]


def ridge(d, w):
    return np.exp(-((d / w) ** 2))


# Barrel, haunches and shoulders.
body = melt(egg((0, 0.301, -0.06), (0.119, 0.164, 0.2)), egg((0.012, 0.303, -0.172), (0.112, 0.157, 0.116)), 0.04)
body = melt(body, egg((0.02, 0.299, 0.092), (0.097, 0.143, 0.098)), 0.04)
# Straight legs with a knee, spreading at the foot.
for z, x, y in ((0.093, 0.064, 0.27), (-0.198, 0.066, 0.28)):
    leg, _ = limb(smooth([(x - 0.004, y, z, 0.066), (x, 0.17, z + 0.004, 0.054), (x, 0.1, z - 0.002, 0.045), (x, 0.045, z, 0.046), (x, 0.012, z + 0.003, 0.053)]))
    leg = np.maximum(leg, -Y)
    # Four toenails.
    for a in (-0.95, -0.32, 0.32, 0.95):
        leg = melt(leg, egg((x + 0.05 * np.sin(a), 0.012, z + 0.003 + 0.05 * np.cos(a)), (0.01, 0.012, 0.009)), 0.006)
    body = melt(body, leg, 0.022)
# Head with two domes, parted in the middle, and a hollow at the temple.
head = melt(egg((0.036, 0.386, 0.245), (0.047, 0.056, 0.068)), egg((0, 0.335, 0.262), (0.066, 0.082, 0.07)), 0.03)
head = melt(head, egg((0.036, 0.29, 0.25), (0.03, 0.045, 0.05)), 0.025)
head = carve(head, egg((0.086, 0.352, 0.3), (0.02, 0.026, 0.026)), 0.02)
body = melt(body, head, 0.03)
# The trunk hangs, then curls back between the fore feet.
trunk, t = limb(smooth([(0, 0.33, 0.3, 0.054), (0, 0.265, 0.318, 0.044), (0, 0.19, 0.316, 0.035), (0, 0.118, 0.302, 0.029), (0, 0.058, 0.272, 0.0245), (0, 0.032, 0.226, 0.0215), (0, 0.046, 0.184, 0.0195), (0, 0.062, 0.172, 0.019)]), across=X)
trunk = carve(trunk, egg((0, 0.075, 0.163), (0.009, 0.014, 0.009), X), 0.004)
body = melt(body, trunk, 0.022)
# Only the larger pair by the walk shows tusks, short and blunt (A45446S).
if 'tusks' in sys.argv:
    tusk, _ = limb(smooth([(0.042, 0.272, 0.27, 0.013), (0.052, 0.244, 0.292, 0.0115), (0.056, 0.222, 0.312, 0.0095), (0.056, 0.21, 0.324, 0.006)]))
    body = melt(body, tusk, 0.005)
# A drooping lip.
body = melt(body, egg((0, 0.248, 0.25), (0.022, 0.026, 0.032)), 0.012)
# Eyes under a heavy fold.
eye = egg((0.0575, 0.333, 0.296), (0.0065, 0.0048, 0.0085))
body = melt(np.minimum(melt(body, egg((0.055, 0.344, 0.296), (0.0095, 0.0055, 0.019)), 0.01), eye), eye, 0.002)
# Ears: broad flaps from the crown to below the jaw (left and front views), hanging free at the
# back, combed into long folds that fan out from the root.
v = Y - 0.35
half = 0.066 * np.clip(1 - 0.34 * np.clip(-v / 0.155, 0, 1) ** 1.6, 0.3, 1)
u = Z - 0.188 + 0.10 * v
ear_r = np.sqrt((u / half) ** 2 + (v / np.where(v > 0, 0.066, 0.155)) ** 2)
fold = 0.088 + 0.034 * np.clip(-u / 0.066, -0.4, 1) ** 2 + 0.014 * np.clip(-v / 0.15, 0, 1) - 0.014 * ear_r**2
fan = np.arctan2(u + 0.004, np.clip(0.075 - v, 0.004, None))
comb = 0.0021 * np.cos(fan * 27 + 1.3 * np.sin(v * 22)) * np.clip((0.93 - ear_r) / 0.2, 0, 1) * np.clip((0.045 - v) / 0.04, 0, 1)
thick = 0.0065 + 0.0042 * ridge(ear_r - 0.93, 0.06) + comb
ear = np.maximum(np.abs(S - fold) - thick, (ear_r - 1) * 0.055)
body = melt(body, ear, 0.006)
# Saddle cloth with a raised border. The plates show its middle only as runs of glaze.
z0, z1 = -0.128, 0.036
inside = np.minimum(np.minimum(Z - z0, z1 - Z), (Y - 0.152 - 0.02 * np.cos((Z + 0.046) * np.pi / 0.082) ** 2) * 0.8)
cloth = 0.0055 * np.clip(inside / 0.003, 0, 1) + 0.003 * ridge(inside - 0.007, 0.0032) + 0.0018 * ridge(inside - 0.017, 0.002)
wrap = cloth
# Cover along the spine and rump with a scalloped hem (left view).
hem = 0.05 + 0.007 * np.abs(np.sin((Y - Z) * np.pi / 0.034)) - S
hem = np.minimum(hem, Y - 0.285 - 0.01 * np.abs(np.sin(X * np.pi / 0.034)))
cover = 0.0045 * np.clip(hem / 0.003, 0, 1) * (Z < z0 + 0.002)
# Straps round chest and haunches, with bells.
crupper = (Y - 0.31) * 0.94 - (Z + 0.128) * 0.34
breast = (Y - 0.312) * 0.8 + (Z - 0.036) * 0.6
strap = 0.0045 * ridge(crupper, 0.005) * (Z < z0 + 0.003) + 0.0045 * ridge(breast, 0.005) * (Z > z1 - 0.003) * (Z < 0.16)
# The two domes stand out over the forehead like the brim of a cap (front view).
brow = (Y - 0.392) * 0.9 - (Z - 0.29) * 0.45
cap = (0.0085 * np.clip(brow / 0.0035 + 0.5, 0, 1) * np.clip(1 - brow / 0.075, 0, 1)) * np.clip((Z - 0.215) / 0.02, 0, 1) * np.clip((0.084 - S) / 0.004, 0, 1)
body = body - cover - wrap - strap - cap
for q in range(3):
    z = -0.16 - 0.045 * q
    bell = egg((0.12 - 0.022 * q - 0.02 * (q == 2), 0.31 + (z + 0.128) * 0.36 - 0.011, z), (0.008, 0.009, 0.008))
    body = melt(body, bell, 0.003)
# Tail against the left haunch, with a tuft.
tail, _ = limb(smooth([(0, 0.385, -0.262, 0.012), (0.006, 0.33, -0.293, 0.0105), (0.014, 0.25, -0.288, 0.009), (0.022, 0.18, -0.268, 0.009), (0.026, 0.14, -0.262, 0.013), (0.027, 0.105, -0.262, 0.006)]), across=X)
body = melt(body, tail, 0.008)
# Square flaring pot, moulded at foot and lip.
h = np.clip((Y - 0.472) / 0.138, 0, 1)
half = 0.076 + 0.046 * h**1.25
square = np.maximum(np.abs(X), np.abs(Z + 0.046))
other = np.minimum(np.abs(X), np.abs(Z + 0.046))
corner = np.maximum(square, (square + other) * 0.76)
pot = np.maximum((corner - half) * 0.95, np.maximum(0.44 - Y, Y - 0.61))
pot = pot - 0.002 * ridge(square - half * 0.98, 0.004) * ridge(other - half * 0.93, 0.005)
lip = np.maximum(corner - 0.131, np.abs(Y - 0.6) - 0.01)
foot = np.maximum(corner - 0.083 - 0.0025 * np.cos(other * 2 * np.pi / 0.013), np.abs(Y - 0.478) - 0.006)
pot = melt(melt(pot, lip, 0.006), foot, 0.005)
pot = np.maximum(pot, -np.maximum(corner - half + 0.013, 0.575 - Y))
body = melt(body, pot, 0.006)
# Thick glaze has run down and stands in soft, uneven threads.
grain = ndimage.gaussian_filter(np.random.default_rng(7).random((64, 64, 64)).astype('f4'), 0.6, mode='wrap')
grain = (grain - grain.mean()) / grain.std()
runs = lambda k, down, p: ndimage.map_coordinates(grain, [X * k + p, Y * down + p, Z * k + 2 * p], order=1, mode='grid-wrap')
body = body - 0.0005 * np.clip(runs(150, 7, 9), -1, 1.5) - 0.0005 * runs(45, 5, 23)
body = np.maximum(body, -Y)
v, f, _, _ = measure.marching_cubes(np.float32(body), 0, spacing=(step,) * 3)
v += lo
f = f[:, ::-1] if np.einsum('ij,ij->', v[f[:, 0]], np.cross(v[f[:, 1]], v[f[:, 2]])) < 0 else f
# Limbs are strung from short cones, which leave rings. Rub them off legs and trunk.
x, y, z = np.abs(v[:, 0]), v[:, 1], v[:, 2]
free = np.where((z > -0.12) & (z < 0.03), 0.145, 0.25)
rub = np.clip((free - y) / 0.02, 0, 1) * np.clip((y - 0.024) / 0.01, 0, 1)
rub = np.maximum(rub, np.clip((z - 0.262) / 0.012, 0, 1) * np.clip((0.315 - y) / 0.015, 0, 1))
rub *= 1 - np.clip((x - 0.074) / 0.006, 0, 1) * (y > 0.185) * (z > 0.11) * (z < 0.262)
if 'tusks' in sys.argv:
    rub *= ~((x > 0.03) & (y > 0.195) & (y < 0.3) & (z > 0.25))
e = np.unique(np.sort(np.concatenate([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]]), 1), axis=0)
near = coo_matrix((np.ones(2 * len(e)), (np.r_[e[:, 0], e[:, 1]], np.r_[e[:, 1], e[:, 0]])), shape=(len(v),) * 2).tocsr()
count = np.asarray(near.sum(1))
for push in [0.6] * 24:
    v += push * rub[:, None] * (near @ v / count - v)
print(len(v), len(f), v.min(0).round(3), v.max(0).round(3))
# The packer takes z up.
np.savez(sys.argv[1], v=np.stack([v[:, 0], -v[:, 2], v[:, 1]], 1), f=f)
