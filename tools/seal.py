"""Model the seal of dark polished stone on the lawn behind the Spanish pavilion.

    python tools/seal.py raw.npz 0.0025
    python tools/sculpture/pack.py raw.npz public/sculpture/espagne-seal --height 0.564 --still --faces 16000 --cells 320 --far 5000

A45637 and A45638S show it from behind, once from each side. Both cameras are
solved, so head, nose, shoulder, tail and the corners of its block were found by crossing
their rays, within a few pixels. A45638S at 2000 pixels gives the turned hips, the flippers and the creases.
It is one stone: a low block with a rounded back, and the seal
lying on it, its hind flippers turned to one corner. x is across, y up, z towards the tail, in metres
from the top of the plinth. The far flipper is seen only as a pale mound in A45637, so its form is inferred.
Inferred too, because the plates are too coarse or look past them: eyes, nostrils and mouth, the second hind
flipper that lies against the first, and how the fold behind the neck ends on the far side.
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


def fan(points, across):
    """Flat limb through points (x, y, z, half thick, half wide), wide along `across`."""
    p = np.array(points, float)
    u = np.array(across, float)
    u /= np.linalg.norm(u)
    best = np.full(X.shape, 1, np.float32)
    at = np.linspace(0, len(p) - 1, 40)
    for q in np.stack([np.interp(at, range(len(p)), p[:, k]) for k in range(5)], 1):
        d = [X - q[0], Y - q[1], Z - q[2]]
        w = d[0] * u[0] + d[1] * u[1] + d[2] * u[2]
        r = np.sqrt(np.maximum(d[0] ** 2 + d[1] ** 2 + d[2] ** 2 - w**2, 0) + (w * q[3] / q[4]) ** 2) - q[3]
        np.minimum(best, r, out=best)
    return best


# Creases of the neck and belly and the grooves between the toes, traced on A45638S and laid on the
# stone through its camera: depth, half width, then x, y, z of each point.
creases = [
    (0.011, 0.016, [(0.0689999982714653, 0.17800000309944153, -0.02800000086426735), (0.07199999690055847, 0.1720000058412552, 0.017999999225139618), (0.07000000029802322, 0.16899999976158142, 0.057999998331069946)]),
    (0.007, 0.006, [(0.054999999701976776, 0.2549999952316284, -0.06700000166893005), (0.04399999976158142, 0.27399998903274536, -0.052000001072883606), (0.024000000208616257, 0.2919999957084656, -0.03200000151991844), (-0.004999999888241291, 0.3009999990463257, -0.029999999329447746), (-0.03700000047683716, 0.30799999833106995, -0.035999998450279236)]),
    (0.006, 0.005, [(0.07100000232458115, 0.20000000298023224, -0.029999999329447746), (0.06599999964237213, 0.2280000001192093, -0.007000000216066837), (0.054999999701976776, 0.24500000476837158, 0.006000000052154064)]),
    (0.006, 0.005, [(0.0729999989271164, 0.1899999976158142, 0.014999999664723873), (0.06499999761581421, 0.21299999952316284, 0.03799999877810478), (0.05400000140070915, 0.2290000021457672, 0.04800000041723251)]),
    (0.005, 0.005, [(0.0689999982714653, 0.18299999833106995, 0.06199999898672104), (0.05999999865889549, 0.20100000500679016, 0.0820000022649765), (0.05000000074505806, 0.20900000631809235, 0.08500000089406967)]),
    (0.004, 0.005, [(0.09200000017881393, 0.17299999296665192, 0.13300000131130219), (0.06800000369548798, 0.1850000023841858, 0.12399999797344208)]),
    (0.0035, 0.0035, [(0.20200000703334808, 0.125, -0.03999999910593033), (0.17000000178813934, 0.14499999582767487, -0.07000000029802322), (0.13699999451637268, 0.16200000047683716, -0.09300000220537186)]),
    (0.0035, 0.0035, [(0.17800000309944153, 0.13699999451637268, -0.052000001072883606), (0.14499999582767487, 0.1550000011920929, -0.07500000298023224), (0.11500000208616257, 0.16899999976158142, -0.08799999952316284)]),
    (0.0035, 0.0035, [(0.13199999928474426, 0.15199999511241913, -0.0729999989271164), (0.10999999940395355, 0.16500000655651093, -0.0820000022649765), (0.0949999988079071, 0.17499999701976776, -0.0820000022649765)]),
    (0.0035, 0.0035, [(0.20800000429153442, 0.10300000011920929, 0.2370000034570694), (0.14499999582767487, 0.13199999928474426, 0.2150000035762787), (0.06199999898672104, 0.1550000011920929, 0.16500000655651093)]),
    (0.0035, 0.0035, [(0.20499999821186066, 0.10999999940395355, 0.25999999046325684), (0.12600000202655792, 0.13500000536441803, 0.22200000286102295), (0.03700000047683716, 0.1589999943971634, 0.1589999943971634)]),
]


def carve(field, lines):
    for deep, wide, line in lines:
        p = np.array(line, float)
        at = np.linspace(0, len(p) - 1, 14 * len(p))
        fine = np.stack([np.interp(at, range(len(p)), p[:, k]) for k in range(3)], 1)
        lo_ = np.maximum(((fine.min(0) - 5 * wide - lo) / step).astype(int), 0)
        hi_ = ((fine.max(0) + 5 * wide - lo) / step).astype(int) + 2
        cut = tuple(slice(a, b) for a, b in zip(lo_, hi_))
        near_ = np.min([(X[cut] - q[0]) ** 2 + (Y[cut] - q[1]) ** 2 + (Z[cut] - q[2]) ** 2 for q in fine], 0)
        field[cut] += deep * np.exp(-near_ / wide**2)
    return field


# The block: upright sides, a rounded back, its far end rolled over.
half, tail, head = 0.208, 0.262, -0.268
back = 0.088 + 0.056 * np.sqrt(np.clip(1 - (X / 0.235) ** 2, 0, 1))
back = back - 0.07 * np.clip((head + 0.14 - Z) / 0.14, 0, 1) ** 2.4
sides = np.maximum(np.maximum(np.abs(X) - half, Z - tail), head - Z)
block = -melt(-(Y - back) * 0.93, -sides, 0.012)
block = np.maximum(block, -Y)

body = limb([
    (0.112, 0.17, 0.028, 0.086, 0.08),
    (0.06, 0.178, 0.0, 0.094, 0.094),
    (0.0, 0.192, -0.026, 0.104, 0.106),
    (-0.08, 0.222, -0.046, 0.112, 0.104),
    (-0.148, 0.29, -0.052, 0.1, 0.082),
    (-0.187, 0.375, -0.053, 0.082, 0.062),
    (-0.205, 0.45, -0.052, 0.063, 0.052),
    (-0.212, 0.495, -0.052, 0.05, 0.045),
])
# From the high hips the two hind flippers turn aside to the near corner of the block, one against the other.
hind = fan([
    (0.035, 0.188, 0.13, 0.06, 0.062),
    (0.08, 0.176, 0.165, 0.042, 0.05),
    (0.12, 0.159, 0.192, 0.026, 0.044),
    (0.16, 0.139, 0.213, 0.014, 0.042),
    (0.196, 0.12, 0.228, 0.007, 0.044),
], (-0.42, 0, 0.9))
second = fan([
    (0.02, 0.165, 0.155, 0.05, 0.042),
    (0.075, 0.155, 0.202, 0.034, 0.034),
    (0.122, 0.142, 0.226, 0.021, 0.028),
    (0.16, 0.131, 0.238, 0.011, 0.026),
], (-0.5, 0, 0.86))
body = melt(melt(body, hind, 0.025), second, 0.005)
# The back is planed to one broad face that meets both flanks in a soft edge.
plane = 0.241 + (0.13 - Z) * 0.43 + 4 * np.clip(-0.075 - Z, 0, 1) ** 1.5
body = -melt(-body, (plane - Y) * 0.9, 0.012)
snout = limb([(-0.205, 0.505, -0.052, 0.045, 0.042), (-0.25, 0.533, -0.056, 0.03, 0.03), (-0.283, 0.552, -0.059, 0.016, 0.019)])
seal = melt(body, snout, 0.03)
# The top of the head is one flat face that rises to the nose.
seal = -melt(-seal, (0.541 - 0.33 * (Z + 0.21) - 5 * (X + 0.055) ** 2 - Y) * 0.95, 0.018)
# The fore flippers lie flat on the block and spread towards their ends. The far one is inferred.
near = fan([
    (0.045, 0.186, -0.12, 0.036, 0.046),
    (0.095, 0.16, -0.12, 0.02, 0.042),
    (0.14, 0.143, -0.105, 0.012, 0.046),
    (0.18, 0.126, -0.082, 0.007, 0.055),
], (0.45, 0, 0.9))
far = fan([
    (-0.12, 0.19, -0.14, 0.04, 0.055),
    (-0.155, 0.168, -0.145, 0.026, 0.058),
    (-0.19, 0.14, -0.14, 0.016, 0.066),
], (-0.2, 0, 0.98))
seal = melt(melt(seal, near, 0.02), far, 0.02)
seal = melt(seal, block, 0.004)

# A45638S's camera, from the plinth.
eye = np.array([4.516, 1.294, 5.309])


def laid(point):
    """The same place of the photograph, on the stone."""
    way = np.array(point) - eye
    for t in np.arange(0.9, 1.1, 0.0004):
        at = eye + t * way
        i = np.round((at - lo) / step).astype(int)
        if (i >= 0).all() and (i < n).all() and seal[tuple(i)] < 0:
            return at
    return np.array(point)


seal = carve(seal, [(deep, wide, [laid(p) for p in line]) for deep, wide, line in creases])


def skin(y, z, side):
    """The point of the stone at this height and depth, met from one side."""
    j, k = round((y - lo[1]) / step), round((z - lo[2]) / step)
    row = np.flatnonzero(seal[:, j, k] < 0)
    return lo[0] + step * row[0 if side < 0 else -1], y, z


def bow(points):
    """A soft curve through three points of the far flank, each (y, z)."""
    t = np.linspace(0, 1, 25)[:, None]
    a, b, c = np.array(points, float)
    line = a * (1 - t) ** 2 + (4 * b - a - c) * t * (1 - t) + c * t**2
    p = np.array([skin(y, z, -1) for y, z in line])
    p[:, 0] = np.polyval(np.polyfit(t[:, 0], p[:, 0], 3), t[:, 0])
    return p


# The fold behind the neck runs on round the far side. A45637 shows that flank smooth.
seal = carve(seal, [
    (0.005, 0.009, bow([(0.303, -0.05), (0.275, -0.08), (0.225, -0.095)])),
])
# The face: a long mouth under the snout, a nostril and an eye in a shallow socket on each side.
for side in (-1, 1):
    seal = carve(seal, [
        (0.0045, 0.0035, [skin(y, z, side) for y, z in [(0.545, -0.29), (0.533, -0.27), (0.52, -0.25), (0.511, -0.235)]]),
        (0.004, 0.003, [skin(0.556, -0.289, side), skin(0.553, -0.286, side)]),
        (0.0055, 0.009, [skin(0.531, -0.231, side), skin(0.529, -0.222, side)]),
    ])
    x, y, z = skin(0.5295, -0.2265, side)
    eye = np.sqrt((X - x + side * 0.0035) ** 2 + (Y - y) ** 2 + (Z - z) ** 2) - 0.0055
    seal = melt(seal, eye, 0.0015)
seal = ndimage.gaussian_filter(seal, 0.0016 / step)

v, f, *_ = measure.marching_cubes(seal, 0, spacing=(step,) * 3)
# The sketch above counts x to the side of the tail. The walk counts it the other way.
v = (v + lo) * [-1, 1, 1]
f = f[:, ::-1] if np.einsum('ij,ij->i', v[f[:, 0]], np.cross(v[f[:, 1]], v[f[:, 2]])).sum() < 0 else f
# pack.py takes shapes that stand along z.
standing = np.stack([v[:, 0], -v[:, 2], v[:, 1]], 1)
np.savez(sys.argv[1], v=np.float32(standing), f=np.int32(f))
print(len(f), 'triangles', v.min(0).round(3), v.max(0).round(3))
