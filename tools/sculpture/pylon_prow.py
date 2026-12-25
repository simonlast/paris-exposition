"""The ship's prow on the pedestals of the Pont Alexandre III, as a solid.

  python tools/sculpture/pylon_prow.py prow.npz [--fine 0.007]
  python tools/sculpture/pack.py prow.npz public/sculpture/pylon-prow --height 1.95 --still --faces 24000

It is a real bow. It comes straight out of the wall for nearly a metre and is the same on both sides, so a carving read
from one slanted photograph is wrong from everywhere else. Three open photographs of the south face (Panoramax 0aefc123
of 2024, 9235b081 and dbe90998 of 2025, Immergis for the City of Paris, Etalab 2.0) were set by the pylon's corners and
fourteen points of the carving. The stem, the figurehead and the console lie on the axis, so one view gives their
outline. docs/history/log/2026-12-23-pylon-trophies.md has the numbers, and what is inferred.

Metres: x along the wall, y up from the pedestal's foot, o out from the wall."""

import argparse

import numpy as np
from scipy import ndimage
from skimage import measure

p = argparse.ArgumentParser()
p.add_argument('out')
p.add_argument('--fine', type=float, default=0.007)
a = p.parse_args()

FOOT = 1.681  # prowFoot in src/kit/sculptureSites.ts, where the piece begins
LOW, HIGH = np.array([-1.26, 1.66, -0.07]), np.array([1.26, 3.7, 1.16])
s = a.fine
N = np.ceil((HIGH - LOW) / s).astype(int)
axes = [(LOW[i] + s * np.arange(N[i])).astype('f4') for i in range(3)]
field = np.full(N, 1.0, 'f4')
rng = np.random.default_rng(3)


def merge(d, e, k):
    """The nearer of two distances, with the corner between them filled over a width k."""
    if not k:
        return np.minimum(d, e)
    h = np.clip(0.5 + 0.5 * (d - e) / k, 0, 1)
    return d * (1 - h) + e * h - k * h * (1 - h)


def put(low, high, shape, k=0.0, cut=False):
    """Joins a shape to the piece, within a box. shape(x, y, o) gives a distance."""
    i = [slice(max(0, int((low[j] - LOW[j]) / s) - 6), min(N[j], int((high[j] - LOW[j]) / s) + 8)) for j in range(3)]
    x, y, o = np.meshgrid(*(axes[j][i[j]] for j in range(3)), indexing='ij', sparse=True)
    e = shape(x, y, o).astype('f4')
    part = field[tuple(i)]
    field[tuple(i)] = -merge(-part, e, k) if cut else merge(part, e, k)


def blob(at, size, k=0.0, turn=None, cut=False):
    """An ellipsoid. turn holds its own three axes as rows."""
    at, size = np.array(at, float), np.broadcast_to(np.array(size, float), 3)
    m = np.eye(3) if turn is None else np.array(turn, float)
    r = size.max()

    def shape(x, y, o):
        d = (x - at[0], y - at[1], o - at[2])
        q = [sum(m[i, j] * d[j] for j in range(3)) / size[i] for i in range(3)]
        n = np.sqrt(sum(v * v for v in q))
        g = np.sqrt(sum((v / size[i]) ** 2 for i, v in enumerate(q))) + 1e-6
        return n * (n - 1) / g

    put(at - r - k, at + r + k, shape, k, cut)


def limb(points, radii, k=0.0, flat=1.0, cut=False):
    """A tube through points, thicker or thinner along the way. flat squeezes it towards the wall."""
    points = np.array(points, float)
    for (p0, p1), (r0, r1) in zip(zip(points, points[1:]), zip(radii, radii[1:])):
        def shape(x, y, o, p0=p0, p1=p1, r0=r0, r1=r1):
            v = p1 - p0
            d = (x - p0[0], y - p0[1], o - p0[2])
            t = np.clip(sum(c * w for c, w in zip(d, v)) / (v @ v), 0, 1)
            return np.sqrt(sum((c - t * w) ** 2 * (1 if j < 2 else 1 / flat**2) for j, (c, w) in enumerate(zip(d, v)))) - (r0 + (r1 - r0) * t)

        r = max(r0, r1) + k
        put(np.minimum(p0, p1) - r, np.maximum(p0, p1) + r, shape, k, cut)


def curve(points, n=24):
    """A smooth line through a few points."""
    points = np.array(points, float)
    t = np.linspace(0, 1, len(points))
    from scipy.interpolate import CubicSpline

    return CubicSpline(t, points)(np.linspace(0, 1, n))


def line(y, at, to):
    return np.interp(y, at, to).astype('f4')


def surface(low, high, g, k=0.0, cut=False):
    """A shape given by any function below zero inside, brought to true distance near its skin."""

    def shape(x, y, o):
        q = np.broadcast_to(g(x, y, o), np.broadcast_shapes(x.shape, y.shape, o.shape)).astype('f4')
        slope = np.sqrt(sum(d * d for d in np.gradient(q, s)))
        return q / np.maximum(slope, 0.3)

    put(low, high, shape, k, cut)


# The bow. How far the stem stands out at each height, and how wide the hull meets the wall there.
STEM = ([1.9, 1.95, 2.0, 2.1, 2.2, 2.38, 2.5, 2.6, 2.68, 2.75], [0.28, 0.34, 0.42, 0.55, 0.69, 0.85, 0.92, 0.945, 0.93, 0.9])
WIDE = ([1.9, 1.98, 2.07, 2.15, 2.3, 2.5, 2.68, 2.75], [0.3, 0.6, 0.92, 0.96, 0.97, 0.95, 0.92, 0.9])


BODY = ([1.9, 1.98, 2.1, 2.2, 2.35, 2.5, 2.7], [0.05, 0.12, 0.3, 0.5, 0.68, 0.78, 0.8])


def bow(x, y, o, less=0.0, wide=WIDE):
    """Below zero inside the hull. The flanks swell as those of a real bow."""
    st, wide = line(y, *STEM) - 0.045 - less, line(y, *wide) - less
    return o - st * (1 - np.clip(np.abs(x) / wide, 0, 1.4) ** 1.75)


def wale(o):
    """The lower edge of the planking: it climbs from the wall to the stem."""
    return 2.07 + 0.47 * np.clip(o / 0.9, 0, 1.1) ** 0.9


hull_low, hull_high = (-1.1, 1.88, -0.07), (1.1, 2.72, 1.0)
surface(hull_low, hull_high, lambda x, y, o: np.maximum(bow(x, y, o, 0.07, BODY), y - 2.66))
# The rough stone it was cut from closes the space between keel, wall and shells.
blob((0, 2.03, 0.02), (0.86, 0.17, 0.2), 0.05)
blob((0, 1.95, 0.16), (0.5, 0.14, 0.19), 0.05)
# Planking above the wale: four strakes with a joint between each, then a plain board and the rail.
surface(hull_low, hull_high, lambda x, y, o: np.maximum(np.maximum(bow(x, y, o), wale(o) - y), y - 2.67), 0.006)
for j, (rise, deep) in enumerate([(0.0, 0.034), (0.052, 0.026), (0.104, 0.03), (0.156, 0.022)]):
    surface(
        hull_low,
        hull_high,
        lambda x, y, o, rise=rise, deep=deep: np.maximum(
            bow(x, y, o, -deep * np.clip(1 - ((y - wale(o) - rise - 0.022) / 0.024) ** 2, -1, 1)), np.abs(y - wale(o) - rise - 0.022) - 0.023
        ),
        0.006,
    )
surface(hull_low, hull_high, lambda x, y, o: np.maximum(bow(x, y, o, -0.03), np.abs(y - 2.645) - 0.02), 0.008)

# The stem: a broad band down the axis, hollowed along its face, with a roll at either side of its head.
edge = curve([(0, 2.62, 0.97), (0, 2.5, 0.955), (0, 2.36, 0.86), (0, 2.2, 0.71), (0, 2.08, 0.55), (0, 1.97, 0.4), (0, 1.86, 0.4), (0, 1.76, 0.42)], 90)
broad = np.interp(np.linspace(0, 1, 90), [0, 0.3, 0.7, 0.86, 1], [0.1, 0.088, 0.062, 0.058, 0.066])
for side in (-1, 0, 1):
    rib = edge + np.stack([side * broad, 0 * broad, -0.012 * abs(side) * np.ones(90)], 1)
    limb(rib, np.where(side == 0, 0.034, 0.027) * np.ones(90), 0.018)
limb(edge - [0, 0, 0.05], broad * 0.9, 0.02)


def flank(y, o):
    """Half the breadth of the planked hull at a height and a distance from the wall."""
    st, wide = line(y, *STEM) - 0.045, line(y, *WIDE)
    return wide * np.clip(1 - o / st, 0, 1) ** (1 / 1.75)


# The roll that ends the stem lies flat on the bow, over the ends of the planks.
for side in (-1, 1):
    for t in np.linspace(0, 1, 120):
        turn, r = 1.1 - t * 2 * np.pi * 1.35, 0.122 - 0.095 * t
        y, o = 2.515 + r * np.sin(turn), 0.75 + r * np.cos(turn)
        blob((side * (flank(y, o) - 0.002 + 0.016 * t), y, o), 0.034 - 0.006 * t, 0.016)
    tail = [(2.62, 0.83), (2.44, 0.86), (2.3, 0.75), (2.18, 0.6), (2.08, 0.47)]
    limb([(side * (min(flank(y, o), 0.2) + 0.008), y, o - 0.02) for y, o in curve([(*q, 0) for q in tail], 40)[:, :2]], np.linspace(0.03, 0.016, 40), 0.014)

# The console over it: a drum lying along the wall, waisted between bands, with a scroll cut in either end.
middle, back = 3.475, 0.17


def drum(x, y, o):
    u = np.abs(x)
    r = 0.134 + 0.018 * np.clip((u - 0.1) / 0.06, 0, 1) ** 2 + 0.014 * np.exp(-(((u - 0.075) / 0.014) ** 2)) + 0.012 * np.exp(-((u / 0.03) ** 2))
    return np.maximum(np.hypot(y - middle, o - back) - r, u - 0.2)


put((-0.23, 3.3, 0), (0.23, 3.64, 0.34), drum, 0.0)
for side in (-1, 1):
    for j in range(150):
        t = j / 149
        turn, r = 0.8 + t * 2 * np.pi * 2.1, 0.124 - 0.104 * t
        blob((side * 0.205, middle + r * np.sin(turn), back + r * np.cos(turn)), (0.02, 0.013 - 0.004 * t, 0.013 - 0.004 * t), 0.004, cut=True)
put((-0.17, 3.3, -0.05), (0.17, 3.62, 0.17), lambda x, y, o: np.maximum(np.maximum(np.abs(x) - 0.17, np.abs(y - 3.46) - 0.13), o - 0.15), 0.02)
blob((0, 3.27, 0.0), (0.3, 0.24, 0.13), 0.05)
# The strap from it: a flat band between two cords. It spreads and turns under where it reaches the cloth.
for x0, r0 in ((-0.13, 0.026), (-0.045, 0.012), (0.045, 0.012), (0.13, 0.026)):
    cord = curve([(x0, 3.38, 0.2), (x0 * 1.02, 3.26, 0.155), (x0 * 1.2, 3.13, 0.2), (x0 * 1.55, 3.0, 0.37)], 40)
    limb(cord, np.linspace(r0, 1.3 * r0, 40), 0.012)
for low, high in zip(*(lambda c: (c, c[1:]))(curve([(0.13, 3.38, 0.185), (0.133, 3.26, 0.14), (0.156, 3.13, 0.18), (0.2, 3.0, 0.35)], 30))):
    limb([(-low[0] + 0.02, *low[1:]), (low[0] - 0.02, *low[1:])], [0.02, 0.02], 0.004)
put((-0.13, 3.0, -0.05), (0.13, 3.36, 0.14), lambda x, y, o: np.maximum(np.abs(x) - 0.12, o - 0.1 - 0.3 * np.clip(3.2 - y, 0, 1)), 0.03)


# The sail, thrown over the deck: high at the strap, down to the rail all round, in folds that run from the strap.
def sail(x, y, o):
    way = np.arctan2(x, o + 0.12)
    far = np.hypot(x / 0.86, (o + 0.02) / 0.8)
    top = 3.12 - 0.38 * np.clip(far, 0, 1.2) ** 1.7
    fold = 0.03 * np.cos(9 * way + 0.9 * np.sin(5 * far)) + 0.016 * np.cos(17 * way + 2 + 1.5 * far)
    return np.maximum(y - top - fold * np.clip(3 * far - 0.4, 0, 1), np.maximum(far - 0.93 - 0.03 * np.cos(9 * way), 2.6 - y))


surface((-0.92, 2.55, -0.07), (0.92, 3.2, 0.9), sail, 0.012)
# Its hem, rolled.
hem = [(0.84 * np.sin(t) * 0.95, 2.735 + 0.022 * np.cos(9 * t), 0.74 * np.cos(t) - 0.01) for t in np.linspace(-1.5, 1.5, 60)]
limb(hem, 0.026 + 0.008 * np.cos(np.linspace(0, 40, 60)), 0.014)

# Fruit and leaves against the wall at either hand, larger near the ship. Read on the left of the south side and on the
# right of the west one.
FRUIT = [(-0.62, 3.1, 0.12, 0.085), (-0.5, 3.0, 0.2, 0.06), (-0.75, 2.98, 0.14, 0.07), (-0.6, 2.93, 0.24, 0.062), (-0.88, 3.06, 0.07, 0.05),
         (-0.72, 2.84, 0.24, 0.068), (-0.88, 2.88, 0.13, 0.066), (-1.0, 2.95, 0.06, 0.05), (-0.98, 2.79, 0.1, 0.055), (-0.84, 2.74, 0.17, 0.056),
         (-1.08, 2.85, 0.03, 0.04), (-0.92, 2.63, 0.11, 0.06), (-1.04, 2.65, 0.05, 0.045), (-0.98, 2.5, 0.06, 0.05), (-0.76, 3.17, 0.05, 0.05)]
# Shells and pebbles in a chain under the bow.
SHELL = [(-0.78, 2.03, 0.12, 0.05), (-0.66, 2.1, 0.2, 0.055), (-0.55, 2.02, 0.25, 0.066), (-0.42, 1.97, 0.33, 0.052), (-0.33, 1.9, 0.36, 0.072),
         (-0.2, 1.86, 0.4, 0.05), (-0.14, 1.95, 0.36, 0.05), (-0.13, 1.78, 0.42, 0.058), (-0.27, 1.79, 0.38, 0.042), (-0.46, 1.89, 0.3, 0.04)]


def turned(n, up):
    """Three axes: the way something points, its breadth and its thickness."""
    n = np.array(n, float) / np.linalg.norm(n)
    b = np.cross(up, n)
    b /= np.linalg.norm(b)
    return np.array([n, b, np.cross(n, b)])


def leaf(at, way, long, broad, k=0.008):
    """A leaf with a rib, lobed sides and a tip that bends back."""
    at, way = np.array(at, float), np.array(way, float) / np.linalg.norm(way)
    m = turned(way, (0, 0, 1))
    m[2] *= np.sign(m[2][2] or 1)

    def shape(x, y, o):
        d = (x - at[0], y - at[1], o - at[2])
        u, v, h = (sum(m[i, j] * d[j] for j in range(3)) for i in range(3))
        q = np.clip(u / long, 0, 1)
        w = broad * np.sin(np.pi * q**0.75) * (0.86 + 0.2 * np.abs(np.cos(3.6 * np.pi * (q - 0.35 * np.abs(v) / broad)))) + 0.002
        side = np.clip(np.abs(v) / w, 0, 1.5)
        # Domed across, dipping at the rib, and lifted from the wall half way along.
        mid = 0.3 * long * (q - 1.15 * q * q) + 0.3 * broad * (0.5 - (side - 0.45) ** 2 * 2.2) + 0.006 * np.cos(26 * q - 5 * side)
        return np.maximum(np.maximum(np.abs(h - mid) - 0.015, (side - 1) * w), np.maximum(-u, u - long)) * 0.7

    end = at + way * long
    put(np.minimum(at, end) - broad - 0.04, np.maximum(at, end) + broad + 0.04, shape, k)


for side in (-1, 1):
    # The leaves lie under the fruit and reach past it.
    for x, y, o, way, long, broad in [(-0.62, 3.05, 0.05, (-0.5, 1, 0), 0.26, 0.07), (-0.78, 3.05, 0.03, (-1, 0.7, 0), 0.27, 0.07), (-0.86, 2.95, 0.03, (-1, 0.25, 0), 0.3, 0.07),
                                      (-0.88, 2.8, 0.03, (-1, -0.1, 0), 0.3, 0.07), (-0.86, 2.68, 0.03, (-1, -0.35, 0), 0.3, 0.075), (-0.84, 2.58, 0.03, (-0.8, -0.8, 0), 0.26, 0.065),
                                      (-0.5, 3.05, 0.06, (0.1, 1, 0), 0.2, 0.06), (-0.7, 2.62, 0.16, (-1, -0.45, 0), 0.25, 0.06), (-0.55, 2.86, 0.27, (-1, -0.6, 0.2), 0.22, 0.055)]:
        x, y = x + rng.normal(0, 0.012), y + rng.normal(0, 0.012)
        leaf((-side * x, y, o), (-side * way[0] * -1 * -1, way[1], way[2]), long, broad)
    more = [(x + rng.normal(0, 0.05), y + rng.normal(0, 0.05), max(0.03, o + rng.normal(-0.02, 0.03)), 0.62 * r) for x, y, o, r in FRUIT for _ in range(3)]
    # They trail forward along the rail and down the flank.
    more += [(-0.6 + 0.34 * q, 2.78 - 0.05 * q + rng.normal(0, 0.02), 0.34 + 0.24 * q, 0.05 - 0.018 * q) for q in np.linspace(0, 1, 8)]
    more += [(-0.9 + rng.normal(0, 0.04), 2.55 - 0.1 * q, 0.09, 0.042) for q in np.linspace(0, 1, 5)]
    for x, y, o, r in FRUIT + more:
        r *= rng.uniform(1.12, 1.4)
        at = np.array([-side * x, y, o]) + rng.normal(0, 0.02, 3) * [1, 1, 0.4]
        kind = rng.integers(3)
        way = turned((side * 0.6, rng.uniform(-1, 1), 0.5), (0, 0, 1))
        if kind == 0:  # round, with its eye
            blob(at, (r, r * rng.uniform(0.86, 1.05), r), 0.012)
            blob(at + 0.93 * r * way[0], 0.2 * r, 0.006, cut=True)
        elif kind == 1:  # long, narrowing to the stalk
            blob(at, (1.05 * r, 0.8 * r, 0.8 * r), 0.006, way)
            blob(at + 0.75 * r * way[0], (0.6 * r, 0.42 * r, 0.42 * r), 0.03, way)
        else:  # a bunch
            for _ in range(9):
                n = rng.standard_normal(3)
                n[2] = abs(n[2])
                blob(at + 0.62 * r * n / np.linalg.norm(n), 0.48 * r, 0.003)
    put((-1.05 if side < 0 else 0.45, 2.55, -0.05), (-0.45 if side < 0 else 1.05, 3.12, 0.12),
        lambda x, y, o, side=side: np.hypot(np.hypot((x - side * 0.74) / 0.28, (y - 2.86) / 0.25), o / 0.11) * 0.11 - 0.11, 0.02)
    bed = lambda x, y: np.interp(y, [1.74, 1.86, 2, 2.12, 2.32], [0.34, 0.24, 0.16, 0.1, 0])
    # Under the keel they are packed close on a rough bed.
    for q in np.linspace(0, 1, 9):
        x, y = 0.08 + 0.78 * q, 1.86 + 0.2 * q
        blob((side * x, y, bed(0, y) + 0.02), (0.12, 0.1, 0.075 - 0.03 * q), 0.04)
    heap = []
    for _ in range(34):
        q = rng.uniform(0, 1)
        y = 1.86 + 0.2 * q + rng.normal(0, 0.05)
        heap.append((-(0.08 + 0.78 * q), y, float(bed(0, y)) + 0.075 - 0.03 * q, rng.uniform(0.026, 0.05)))
    for x, y, o, r in SHELL + heap:
        r *= rng.uniform(0.92, 1.1)
        blob(np.array([-side * x, y, o]) + rng.normal(0, 0.01, 3), (r * 1.12, r * 0.86, r), 0.008, turned((1, rng.normal(0, 0.5), 0), (0, 0, 1)))
    # Foam runs out from the chain, low on the slope of the stone.
    for x, y, long in [(0.6, 2.04, 0.4), (0.5, 1.95, 0.55), (0.42, 1.87, 0.5), (0.3, 1.79, 0.5)]:
        way = np.linspace(0, 1, 40)
        up = y + 0.035 * np.sin(7 * way + x * 9)
        rise = np.interp(up, [1.74, 1.86, 2, 2.12, 2.32], [0.34, 0.24, 0.16, 0.1, 0]) - 0.012
        limb(np.stack([side * (x + long * way), up, rise], 1), 0.052 * (1 - way) ** 0.6 * (1 + 0.25 * np.sin(19 * way + y * 30)) + 0.004, 0.03)
blob((0, 1.76, 0.43), (0.075, 0.06, 0.07), 0.02)

# The figurehead. She leans out over the stem, one arm across her breast, the other hand up beside her head.
SKIN = 0.022
blob((0, 2.68, 0.8), (0.155, 0.13, 0.13), 0.03)
blob((0, 2.8, 0.82), (0.138, 0.125, 0.11), 0.035)
blob((0, 2.92, 0.83), (0.158, 0.125, 0.11), 0.03)
limb([(-0.155, 2.995, 0.81), (0, 3.02, 0.82), (0.155, 2.995, 0.81)], [0.052, 0.058, 0.052], 0.03)
for side in (-1, 1):
    blob((side * 0.062, 2.905, 0.905), (0.06, 0.06, 0.05), 0.03)
limb([(0, 3.0, 0.825), (0, 3.1, 0.85)], [0.052, 0.046], 0.024)
limb([(-0.17, 2.985, 0.82), (-0.255, 2.86, 0.92)], [0.058, 0.05], SKIN)
limb([(-0.255, 2.86, 0.92), (-0.1, 2.862, 0.975), (0.045, 2.905, 0.965)], [0.049, 0.043, 0.03], 0.014)
blob((0.075, 2.92, 0.952), (0.034, 0.024, 0.017), 0.012)
for j in range(4):
    limb([(0.095, 2.935 - 0.012 * j, 0.957), (0.125, 2.944 - 0.014 * j, 0.95), (0.146 - 0.004 * j, 2.946 - 0.015 * j, 0.936)], [0.0075, 0.007, 0.0055], 0.003)
# The swell of shoulder, upper arm and forearm.
for at, size in (((-0.175, 2.965, 0.835), 0.062), ((0.178, 2.965, 0.835), 0.062), ((-0.215, 2.915, 0.875), 0.056), ((0.225, 2.945, 0.885), 0.055), ((-0.2, 2.862, 0.945), 0.05), ((0.258, 2.945, 0.955), 0.05)):
    blob(at, size, 0.03)
limb([(0.17, 2.985, 0.82), (0.275, 2.905, 0.94)], [0.058, 0.05], SKIN)
limb([(0.275, 2.905, 0.94), (0.22, 3.01, 0.965), (0.135, 3.1, 0.93)], [0.049, 0.043, 0.03], 0.014)
blob((0.11, 3.13, 0.92), (0.022, 0.032, 0.024), 0.014)
for j in range(4):
    limb([(0.112, 3.145, 0.94 - 0.014 * j), (0.103, 3.18, 0.932 - 0.017 * j), (0.086, 3.205, 0.915 - 0.018 * j)], [0.0075, 0.007, 0.0055], 0.003)
# Her head, bent forward. Its features are too small for the photographs and are plain ones.
tip = np.radians(16)
HEAD = np.array([0, 3.16, 0.862])


def on(x, y, o):
    """A place on the head: to her left, up and forward from its middle."""
    return HEAD + np.array([x, np.cos(tip) * y - np.sin(tip) * o, np.sin(tip) * y + np.cos(tip) * o])


up = np.array([[1, 0, 0], [0, np.cos(tip), np.sin(tip)], [0, -np.sin(tip), np.cos(tip)]])
blob(HEAD, (0.079, 0.096, 0.09), 0.02, up)
blob(on(0, -0.045, 0.028), (0.056, 0.066, 0.06), 0.02, up)
for side in (-1, 1):
    blob(on(side * 0.031, 0.012, 0.098), (0.02, 0.012, 0.014), 0.014, up, cut=True)
    blob(on(side * 0.031, 0.008, 0.077), (0.0155, 0.0095, 0.012), 0.007, up)
    limb([on(side * 0.012, 0.03, 0.09), on(side * 0.036, 0.034, 0.083), on(side * 0.056, 0.024, 0.066)], [0.005, 0.005, 0.003], 0.014)
    blob(on(side * 0.038, -0.028, 0.062), (0.024, 0.028, 0.02), 0.022, up)
limb([on(0, 0.024, 0.088), on(0, -0.012, 0.102), on(0, -0.022, 0.1)], [0.006, 0.0085, 0.0095], 0.01)
blob(on(0, -0.045, 0.086), (0.022, 0.0065, 0.009), 0.004, up)
blob(on(0, -0.057, 0.084), (0.018, 0.007, 0.009), 0.004, up)
blob(on(0, -0.082, 0.074), (0.02, 0.016, 0.017), 0.012, up)
# Her hair: waves back from the brow, a pale knot on the crown and tresses down to the shoulders.
for row in range(4):
    for side in (-1, 1):
        lock = [on(side * (0.004 + 0.092 * np.sin(t)), 0.078 + 0.016 * row - (0.085 + 0.012 * row) * (1 - np.cos(t)), 0.066 - 0.032 * row - 0.035 * np.sin(t)) for t in np.linspace(0, 1.75, 12)]
        limb(lock, 0.021 + 0.004 * np.cos(np.linspace(0, 14, 12)), 0.007)
blob(on(0, 0.108, -0.015), (0.075, 0.034, 0.066), 0.012, up)
for side in (-1, 1):
    # Locks fall over the shoulder and blow back along the sail, each with its own wave.
    for j in range(7):
        q, way = j / 6, np.linspace(0, 1, 60)
        lock = curve([on(side * (0.086 - 0.03 * q), 0.03 + 0.05 * q, -0.02 - 0.05 * q), (side * (0.125 - 0.02 * q), 3.07 + 0.03 * q, 0.79 - 0.05 * q), (side * (0.17 + 0.02 * q), 2.96 + 0.02 * q, 0.7 - 0.08 * q), (side * (0.19 + 0.11 * q), 2.86, 0.6 - 0.12 * q), (side * (0.25 + 0.16 * q), 2.84 - 0.03 * q, 0.5 - 0.14 * q)], 60)
        lock[:, 0] += side * 0.02 * way * np.sin(11 * way + 2.1 * j)
        lock[:, 1] += 0.018 * way * np.cos(12 * way + 1.3 * j)
        limb(lock, 0.026 * (1 - way**2.2) + 0.006, 0.007)
    # Cloth from the shoulder back to the ship, slack between its two ends.
    for j in range(3):
        fold = curve([(side * (0.15 + 0.01 * j), 2.97 - 0.05 * j, 0.77), (side * (0.2 + 0.03 * j), 2.8 - 0.03 * j, 0.68), (side * (0.3 + 0.05 * j), 2.755, 0.5 - 0.02 * j)], 40)
        limb(fold, np.linspace(0.022, 0.034, 40), 0.014)
# Leaves about her hips, over the head of the stem.
for j in range(5):
    t = (j - 2) * 0.42
    root = np.array([0.13 * np.sin(t), 2.7, 0.8 + 0.13 * np.cos(t)])
    leaf(root, (0.55 * np.sin(t), -1, 0.34 * np.cos(t)), 0.17 if j % 2 else 0.2, 0.05, 0.008)

# Tool marks: the stone was never perfectly even.
rough = sum(ndimage.gaussian_filter(rng.standard_normal(N, 'f4'), w / s) * w / s * k for w, k in ((0.014, 0.0045), (0.04, 0.012)))
worn = ndimage.gaussian_filter(rng.standard_normal(N, 'f4'), 0.018 / s) * (0.018 / s) ** 1.5
field += rough * 0.5 + 0.012 * np.clip(worn - 0.32, 0, 1)
# Closed at the back, a little inside the wall.
field = np.maximum(field, (-0.045 - axes[2])[None, None, :])
field = np.pad(field, 2, constant_values=1)
label, count = ndimage.label(field < 0)
size = np.bincount(label.ravel())
size[0] = 0
field[(label > 0) & (label != size.argmax())] = 0.5
v, f, _, _ = measure.marching_cubes(field, 0)
v = LOW + (v - 2) * s - [0, FOOT, 0]
assert abs(v[:, 1].min()) < 0.01, f'set FOOT and prowFoot to {v[:, 1].min() + FOOT:.3f}'
np.savez(a.out, v=v.astype('f4'), f=f.astype('i4'))
print(N, count, 'pieces, largest', round(size.max() / size.sum(), 3), len(f), 'faces', v.min(0).round(2), v.max(0).round(2))
