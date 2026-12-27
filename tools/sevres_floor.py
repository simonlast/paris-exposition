"""Draw the stoneware floor of the Sèvres garden: public/south/sevres-floor.webp.

    python tools/sevres_floor.py

The design is measured on A47066 and A47087S, turned upright with the solved
cameras: a pale ring round the bed, four round medallions on the axes and, between
them, three peaks with a long and a short band each, rosettes under the peaks and a
double line outside. A47088S shows the paving beyond it, broken stones with dark
joints. One quarter is drawn, from the south to the west; the others are turned
copies. The shape of each single stone is inferred.

The upper square is the quarter, 5 by 5 m from the middle of the fountain, x to the
west and z to the south. The strip under it is 5 by 2.5 m of paving for the paths,
which repeats along its length.
"""
from pathlib import Path
import cv2
import numpy as np
from scipy.ndimage import distance_transform_edt, gaussian_filter
from scipy.spatial import cKDTree

ROOT = Path(__file__).resolve().parents[1]
N = 2048
# The first fit of the two plates came out 14% too large. The design below is in its
# metres; 5 m on the ground are 5.73 of them.
SIZE = 5.0 / 0.873
PX = SIZE / N
roll = np.random.default_rng(1925)
hexes = lambda s: np.array([int(s[i : i + 2], 16) for i in (0, 2, 4)], float)
PALE, MID, WARM, BAND, JOINT = map(hexes, ('dcd6c8', 'c6bfaf', 'cabfad', 'aeaba0', '7d776b'))

x = (np.arange(N) + 0.5) * PX
X, Z = np.meshgrid(x, x)
R = np.hypot(X, Z)
# Degrees from the south medallion toward the west one.
A = np.degrees(np.arctan2(X, Z))


def polar(a, r):
    a = np.radians(a)
    return np.array([r * np.sin(a), r * np.cos(a)])


def from_line(p, q, X=X, Z=Z):
    """Signed distance to the line p-q and the way along it."""
    d = (q - p) / np.hypot(*(q - p))
    return (X - p[0]) * d[1] - (Z - p[1]) * d[0], (X - p[0]) * d[0] + (Z - p[1]) * d[1]


BED, RING, OUT, DOUBLE = 2.36, 2.95, 4.68, 4.86
PEAKS = (22.5, 45.0, 67.5)
MEDALS = (polar(0, 3.9), polar(90, 3.9))
kind = np.zeros((N, N), np.uint8)
# Kinds: what the stones are like, and their colour.
kinds = {}


def region(mask, cells, colour, vary=0.05, joint=0.35, gap=0.0022):
    k = len(kinds) + 1
    # Fired in one batch: beside each other the tiles hardly differ, and the joints are pale (A47066).
    kinds[k] = (cells, colour, vary * 0.45, joint * 0.7, gap)
    kind[mask] = k


def grid(size, angle=0.0, long=1.0, bond=False):
    """Seeds of tiles laid in rows."""

    def seeds(box):
        x0, x1, z0, z1 = box
        c, s = np.cos(np.radians(angle)), np.sin(np.radians(angle))
        m = np.array([(x0 + x1) / 2, (z0 + z1) / 2])
        reach = np.hypot(x1 - x0, z1 - z0) / 2 + size
        i = np.arange(-int(reach / size) - 1, int(reach / size) + 2)
        u, v = np.meshgrid(i * size * long, i * size)
        if bond:
            u = u + (np.arange(len(i)) % 2)[:, None] * size * long / 2
        p = np.stack([u.ravel(), v.ravel()], 1) + roll.normal(0, size * 0.012, (u.size, 2))
        return p @ np.array([[c, s], [-s, c]]) + m

    return seeds


def broken(size):
    """Seeds of broken stones: scattered, then spread evenly once."""

    def seeds(box):
        x0, x1, z0, z1 = box
        n = int((x1 - x0) * (z1 - z0) / size**2) + 4
        p = roll.uniform((x0, z0), (x1, z1), (n, 2))
        for _ in range(3):
            q = roll.uniform((x0, z0), (x1, z1), (n * 12, 2))
            owner = cKDTree(p).query(q)[1]
            total = np.stack([np.bincount(owner, q[:, k], n) for k in (0, 1)], 1)
            count = np.bincount(owner, minlength=n)[:, None]
            p = np.where(count > 0, total / np.maximum(count, 1), p)
        return p

    return seeds


def round_(centre, sizes, wide):
    """Seeds of tiles laid in rings."""

    def seeds(box):
        p = []
        for i, r in enumerate(sizes):
            n = max(3, round(2 * np.pi * r / wide))
            a = (np.arange(n) + 0.5 * (i % 2)) / n * 2 * np.pi
            p.append(np.stack([centre[0] + r * np.sin(a), centre[1] + r * np.cos(a)], 1))
        return np.concatenate(p)

    return seeds


O = np.zeros(2)
region(R > 0, broken(0.095), PALE, 0.1, 0.75, 0.0055)
# Dark and plain panels among the broken stones, one beyond each peak.
for a, w in ((12, 5.5), (33, 4), (56, 6), (79, 4.5)):
    t = np.abs((A - a + 0.05 * 100 * (R - 5.3)) / w)
    region((R > DOUBLE + 0.02) & (R < 5.62) & (t < 1), grid(0.1, -a), BAND * 0.92 if a in (12, 56) else MID, 0.07)
region(R < DOUBLE, broken(0.055), PALE, 0.07, 0.4, 0.003)
region(R < OUT, grid(0.1, 45), MID, 0.05)
# Panels between the bands: a strip of broken stones beside each long band, then
# plain tiles, darker in two of the three, then broken stones again.
long_ = [(polar(a, RING), polar(a - 15, OUT)) for a in PEAKS]
short = [(polar(a, RING), polar(a + 12.8, 3.78)) for a in PEAKS]
inside = (R > RING) & (R < OUT)
for i, (p, q) in enumerate(long_):
    d, s = from_line(p, q)
    d = d if from_line(p, q, *polar(PEAKS[i] + 5, 4.2))[0] > 0 else -d
    right = inside & (d > 0)
    region(right & (d < 0.32), broken(0.055), PALE, 0.08, 0.45, 0.003)
    turn = np.degrees(np.arctan2(*(q - p)))
    region(right & (d >= 0.32) & (d < 0.76), grid(0.1, 90 - turn), BAND * 0.95 if i == 1 else MID * 0.97, 0.06)
    region(right & (d >= 0.76), broken(0.06), WARM * 1.03, 0.07, 0.45, 0.003)
    # The next peak takes over beyond its own long band.
first = from_line(*long_[0])[0]
side = np.sign(from_line(*long_[0], *polar(5, 4.2))[0])
region(inside & (first * side > 0), grid(0.1, 10), MID, 0.05)
# Under the peaks, down to the short bands, the ground is pale.
for i, a in enumerate((0, *PEAKS)):
    left = short[i - 1] if i else None
    right = long_[i] if i < 3 else None
    mask = inside.copy()
    for line in (left, right):
        if line is None:
            continue
        d = from_line(*line)[0]
        mask &= d * np.sign(from_line(*line, *polar(a + (11 if i else 14), 3.05))[0]) > 0
    if i == 0:
        mask &= R < 3.75
    if i == 3:
        mask &= A > a
    region(mask, broken(0.05), PALE * 0.985, 0.06, 0.35, 0.0026)
# The bands themselves, in tiles set across them.
for p, q in short + long_:
    d, s = from_line(p, q)
    turn = np.degrees(np.arctan2(*(q - p)))
    region(inside & (np.abs(d) < 0.055) & (s > -0.02) & (s < np.hypot(*(q - p))), grid(0.11, 90 - turn), BAND, 0.08)
# Rosettes: a white ring round a grey button, three under each peak pair and one
# beside each medallion.
flowers = [polar(m + da, r) for m in (11.25 + 22.5, 11.25 + 45) for da, r in ((-3.4, 3.12), (3.4, 3.12), (0, 3.38))]
flowers += [polar(15.5, 3.13), polar(74.5, 3.13)]
for f in flowers:
    r = np.hypot(X - f[0], Z - f[1])
    region(r < 0.125, round_(f, (0.09,), 0.055), PALE * 1.07, 0.03, 0.45, 0.002)
    region(r < 0.052, round_(f, (0.034,), 0.036), BAND, 0.05, 0.3, 0.0015)
    region(r < 0.02, lambda box, f=f: f[None], MID, 0.02)
# Medallions.
for m in MEDALS:
    r = np.hypot(X - m[0], Z - m[1])
    a = np.arctan2(X - m[0], Z - m[1])
    region((r < 0.95) & (R > RING), round_(m, (0.905,), 0.09), PALE, 0.05)
    region((r < 0.86) & (R > RING), round_(m, (0.715,), 0.17), BAND * 1.09, 0.1)
    # Every other tile of the grey ring has a pale tooth.
    n = 28
    t = (a / (2 * np.pi) * n) % 1
    region((r < 0.70) & (r > 0.57) & (np.abs(t - 0.5) < (0.70 - r) / 0.13 * 0.5), round_(m, (0.6,), 0.128), MID * 1.0, 0.05)
    region(r < 0.57, broken(0.045), PALE * 1.06, 0.05, 0.4, 0.0026)
    region((r < 0.33) & (r > 0.2), round_(m, (0.265,), 0.06), MID * 1.06, 0.06)
    region(r < 0.045, lambda box, m=m: m[None], BAND * 1.1, 0.02)
# The pale ring round the bed, in narrow tiles that point to the middle.
region(R < RING, round_(O, np.arange(0.05, 3.0, 0.147), 0.07), PALE * 1.02, 0.045, 0.3, 0.002)


def draw(kind, box, wrap=False):
    """Colour of every pixel, stone by stone."""
    h, w = kind.shape
    x0, x1, z0, z1 = box
    px = (x1 - x0) / w
    XX, ZZ = np.meshgrid(x0 + (np.arange(w) + 0.5) * px, z0 + (np.arange(h) + 0.5) * px)
    out = np.zeros((h, w, 3), np.float32)
    # Distance to where one kind meets another, for the joint between them.
    edge = np.zeros((h, w), bool)
    edge[:, 1:] |= kind[:, 1:] != kind[:, :-1]
    edge[1:] |= kind[1:] != kind[:-1]
    border = distance_transform_edt(~edge) * px
    big = [gaussian_filter(roll.normal(size=(h, w)).astype(np.float32), s, mode='wrap') * s * 3.5 for s in (3, 14, 90)]
    for k in np.unique(kind):
        cells, colour, vary, dark, gap = kinds[k]
        at = kind == k
        pts = np.stack([XX[at], ZZ[at]], 1)
        lo, hi = pts.min(0) - 0.2, pts.max(0) + 0.2
        seeds = cells((lo[0], hi[0], lo[1], hi[1]))
        turns = wrap and lo[0] < 0
        if turns:
            seeds = seeds[(seeds[:, 0] >= 0) & (seeds[:, 0] < SIZE)]
            seeds = np.concatenate([seeds + (s, 0) for s in (-SIZE, 0, SIZE)])
        d, own = cKDTree(seeds).query(pts, k=min(2, len(seeds)))
        if d.ndim == 1:
            near, away = own, np.full(len(pts), 1.0)
        else:
            near = own[:, 0]
            span = np.hypot(*(seeds[own[:, 1]] - seeds[own[:, 0]]).T)
            away = (d[:, 1] ** 2 - d[:, 0] ** 2) / (2 * span)
        away = np.minimum(away, border[at])
        count = len(seeds) // 3 if turns else len(seeds)
        tone = 1 + roll.normal(0, vary, count)[near % count, None]
        warm = roll.normal(0, vary * 0.16, count)[near % count, None] * np.array([1, 0.2, -1.2])
        stone = colour * (tone + warm)
        # Worn edges, a grain, and cloudy glaze within a stone.
        g = 1 + 0.03 * big[0][at] + 0.045 * big[1][at]
        stone = stone * g[:, None] * (1 - 0.1 * np.exp(-np.maximum(away - gap, 0) / 0.004))[:, None]
        t = np.clip((away - gap * 0.45) / (gap * 0.8), 0, 1)[:, None]
        mortar = colour * (1 - dark) + JOINT * 0.9 * dark
        out[at] = mortar * (1 - t) + stone * t
    return out * (1 + 0.035 * big[2])[..., None]


quarter = draw(kind, (0, SIZE, 0, SIZE))
# Dark joint lines that frame the design.
for r0, w in ((RING, 0.007), (OUT, 0.007), (DOUBLE, 0.007)):
    t = np.clip((np.abs(R - r0) - w * 0.4) / 0.003, 0, 1)[..., None]
    quarter = quarter * t + quarter * 0.68 * (1 - t)
strip = np.zeros((N // 2, N), np.uint8) + 1
sx, sz = np.meshgrid(x, x[: N // 2])
# Plain panels cut to large triangles lie among the broken stones of the paths.
for c, flip, w in ((0.9, 1, 1.0), (2.6, -1, 0.9), (4.2, 1, 0.7)):
    d = ((sx - c + SIZE / 2) % SIZE) - SIZE / 2
    strip[(np.abs(d) < w * (0.25 + 0.75 * (sz / 2.5 if flip > 0 else 1 - sz / 2.5)) * 0.62) & (np.abs(sz - 1.25) < 0.9)] = 2 + (flip < 0)
kinds[2] = (grid(0.1, 30), MID, 0.03, 0.25, 0.0022)
kinds[3] = (grid(0.1, 60), BAND * 1.08, 0.03, 0.25, 0.0022)
kinds[1] = (broken(0.095), PALE, 0.05, 0.6, 0.0055)
paths = draw(strip, (0, SIZE, 0, SIZE / 2), True)
sheet = np.concatenate([quarter, paths])
sheet = np.clip(sheet, 0, 255).astype(np.uint8)
if __name__ == '__main__':
    cv2.imwrite(str(ROOT / 'public/south/sevres-floor.webp'), sheet[..., ::-1], [cv2.IMWRITE_WEBP_QUALITY, 82])
    print(sheet.shape, (ROOT / 'public/south/sevres-floor.webp').stat().st_size)
