"""Plan-only sensitivity test. Keep rays.py and aperture.py alongside."""
import numpy as np
import rays
from aperture import slab

SCALE = np.array([2560 / 942, 1899 / 699])


def plan(u, v):
    """Approximate Plumet stations in scan pixels, following tools/plan.py."""
    return np.array([(1143 + .009 * (v - 134) - u) * .47, (1400 - v) * .47])


# Terminal line marked Pont de la Concorde, south to north, then north and south turns.
A, B = plan(271, 1274), plan(159, 1568)
C, D = plan(347, 1637), plan(409, 1327)


def hits(p, d, a, b, height, r):
    """Intersect vertical segment extruded to a trial height above the water."""
    slope = d[:, 2] / d[:, 0]
    line = b - a
    t = (p[:, 2] - a[1] + slope * (a[0] - p[:, 0])) / (line[1] - slope * line[0])
    dx = a[0] + line[0] * t - p[:, 0]
    ceiling = height / np.hypot(height, dx * np.hypot(1, slope))
    return ((dx > 0) & (t >= 0) & (t <= 1))[:, None] & (r < ceiling[:, None])


def band(i, j):
    u, v = np.meshgrid(np.arange(80, 260, 3) + .5, np.arange(i, j) + .5)
    p, d = rays.rays(u.ravel(), v.ravel())
    w, r = rays.integral(d[:, 1], np.sqrt(rays.variance(p, d)))
    lo, hi = slab(p, d)
    clear = (r < lo[:, None]) | (r > hi[:, None])
    visible = w * clear / w.sum()
    span, north, south = [hits(p, d, a, b, 10, r) for a, b in [(A, B), (C, B), (D, A)]]
    values = [(visible * mask).sum() for mask in (span, north, south, span | north)]
    print(i, j, "crossing, north, south, crossing or north (% of total reflection)",
          np.round(100 * np.array(values), 2))


def waterline(point):
    x, z = point
    q = rays.ROT.inv().apply([x, rays.WATER, z] - rays.EYE)
    scale = -rays.FOCAL / q[2]
    return np.array([471 + scale * q[0], 349.5 - 699 * .006836 - scale * q[1]]) * SCALE


def contact(u, v):
    q = [u / SCALE[0] - 471, 349.5 - v / SCALE[1] - 699 * .006836, -rays.FOCAL]
    d = rays.ROT.apply(q)
    return rays.EYE + (rays.WATER - rays.EYE[1]) * d / d[1]


if __name__ == "__main__":
    for pt in [A, B, C, D]:
        print("X,Z", np.round(pt, 1), "native water", np.round(waterline(pt), 1))
    for u, v in [(160, 1012), (1320, 1102)]:
        print("native", u, v, "assuming Y = −8", np.round(contact(u, v), 1))
    for i, j in rays.WINDOWS:
        band(i, j)
