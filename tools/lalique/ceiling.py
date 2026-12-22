"""Bakes src/south/laliqueCeiling.bin, one quarter of the plaster and glass
ceiling in the hall of the Pavillon Lalique.

A46182S was solved for its camera and the ceiling, with the wall under it,
unrolled into a flat picture in which one step across is as long as one step
down: `across` is twentieths of a degree, `down` counts from 6.6 m to 1.9 m from
the middle in 1400 equal ratios. Every line below was read from that picture.
The middle bay and the corner bay stand alone, the bays between are mirrored, as
in the plate. Inside 2.2 m the plate shows nothing: the same pattern goes on
there once more, turned by half a quarter, and ends in a ring before the boss.
That part is inferred.

    python3 tools/lalique/ceiling.py          bake
    python3 tools/lalique/ceiling.py --flat x draw the outline on a flat picture
"""

import gzip
import struct
import sys

import numpy as np
import triangle
from scipy.ndimage import distance_transform_edt, gaussian_filter, gaussian_filter1d, label, map_coordinates
from skimage.measure import approximate_polygon, find_contours

AXIS, QUARTER = 911, 1800
X0 = AXIS - QUARTER // 2
ROW = 860
STEP = np.log(6.6 / 1.9) / 1400
HALF = 4.475
ROOF = 5.96
BOSS = 0.6
END = int(np.log(6.6 / BOSS) / STEP)

# Half a rib from its middle to the groove, and on to the edge of its lip. A point
# with a third number has its own half width.
RIB, LIP = 20, 30
ribs = {
    'a': [(1023.5, 3000), (1023.5, 540, 20), (1023.5, 492, 16), (1023.5, 452, 8)],
    'b': [(1248.5, 3000), (1248.5, 600), (1251, 500), (1255, 440, 20), (1267, 390, 17), (1296, 348, 13), (1370, 308, 12), (1430, 287, 12), (1480, 275, 12), (1522, 271, 12)],
    'c': [(1473.5, 3000), (1473.5, 800), (1469, 660), (1477, 555), (1491, 475), (1511, 410), (1541, 361), (1581, 331), (1617, 313), (1643, 285), (1655, 235), (1653, 150), (1653, 60), (1653, -640)],
    'd': [(1698.5, 3000), (1698.5, 640), (1705, 540), (1716, 470), (1737, 400), (1747, 320), (1740, 230), (1726, 140), (1719, 60), (1717, -20), (1717, -640)],
}  # fmt: skip
# The scalloped edge where the ceiling meets the wall: the rib divides over a
# cusp and each half runs along the wall into the next one. (line, half width)
edges = [
    ([(911, 430), (950, 431), (984, 437), (1006, 452), (1014, 480), (1018, 530)], 11),
    ([(1029, 540), (1032, 490), (1040, 455), (1064, 433), (1100, 422), (1150, 416), (1200, 414), (1236, 416), (1250, 440)], 11),
    ([(1576, 350), (1604, 372), (1622, 405), (1634, 442)], 8),
]  # fmt: skip
W = 11
middle = [
    ([(815, 498), (860, 494), (911, 490), (960, 493), (1010, 501)], 5),
    ([(842, 497, 5), (858, 484, 4), (867, 473, 2)], 4),
    ([(985, 497, 5), (962, 483, 4), (948, 472, 2)], 4),
    ([(812, 520), (850, 538), (885, 558), (918, 583), (945, 622), (965, 665), (985, 725), (1016, 800)], 10),
    ([(1010, 531), (965, 542), (935, 556), (915, 576), (893, 612), (871, 660), (853, 715), (840, 765), (822, 822)], 10),
    ([(812, 603), (850, 622), (880, 641), (915, 650), (955, 635), (1014, 610)], 9),
    ([(897, 648), (925, 680), (955, 718), (985, 752), (1010, 784)], 10),
    ([(815, 806), (865, 845), (910, 880), (960, 905), (1018, 936)], 13),
    ([(888, 866), (930, 843), (975, 822), (1016, 798)], 11),
    ([(810, 1003), (860, 1055), (900, 1103), (940, 1150), (980, 1200), (1020, 1246)], 13),
    ([(1018, 980), (975, 1030), (935, 1080), (905, 1117), (870, 1165), (840, 1220), (812, 1272)], 13),
]  # fmt: skip
side = [
    ([(1034, 490), (1085, 494), (1120, 499), (1142, 506)], 6),
    ([(1240, 465), (1200, 482), (1160, 500), (1135, 520), (1115, 545), (1100, 575), (1085, 610), (1065, 650), (1036, 700)], 10),
    ([(1242, 541), (1190, 551), (1140, 558), (1100, 567), (1030, 592)], 9),
    ([(1186, 554), (1172, 585), (1150, 615), (1115, 655), (1080, 695), (1034, 748)], 12),
    ([(1138, 636), (1165, 665), (1195, 705), (1240, 768)], 10),
    ([(1240, 734), (1190, 775), (1155, 815), (1125, 860), (1080, 900), (1030, 940)], 14),
    ([(1130, 862), (1160, 912), (1190, 965), (1212, 1000)], 13),
    ([(1240, 920), (1205, 975), (1170, 1025), (1140, 1070), (1105, 1125), (1070, 1190), (1034, 1250)], 14),
    ([(1026, 1107), (1080, 1096), (1130, 1088), (1180, 1083), (1240, 1079)], 12),
    ([(1262, 449), (1310, 445), (1370, 442), (1430, 445), (1490, 451)], 7),
    ([(1284, 384), (1308, 401), (1336, 420), (1366, 442)], 7),
    ([(1398, 442), (1411, 470), (1411, 495), (1402, 522)], 7),
    ([(1262, 531), (1300, 533), (1335, 537), (1370, 546)], 9),
    ([(1482, 487), (1440, 506), (1400, 526), (1367, 549), (1342, 580), (1327, 615), (1312, 640), (1290, 658), (1254, 682)], 12),
    ([(1316, 636), (1334, 680), (1349, 730), (1365, 780), (1395, 822), (1430, 862), (1476, 902)], 11),
    ([(1478, 610), (1440, 621), (1400, 637), (1366, 657), (1334, 688)], 10),
    ([(1362, 792), (1330, 815), (1290, 848), (1252, 880)], 13),
    ([(1366, 812), (1381, 860), (1391, 910), (1396, 960), (1397, 1060), (1395, 1120), (1386, 1180), (1380, 1240), (1374, 1312)], 11),
    ([(1252, 1003), (1310, 981), (1360, 960), (1410, 940), (1474, 915)], 12),
    ([(1252, 1070), (1330, 1073), (1398, 1068)], 13),
    ([(1252, 1234), (1310, 1196), (1360, 1163), (1410, 1121), (1476, 1074)], 16),
    ([(1500, 497), (1530, 480), (1570, 462), (1615, 449), (1660, 444), (1712, 441)], 7),
    ([(1510, 566), (1534, 543), (1562, 521), (1595, 508), (1636, 499)], 8),
    ([(1496, 530), (1520, 572), (1546, 630), (1570, 682), (1590, 730), (1604, 778)], 11),
    ([(1526, 602), (1565, 582), (1610, 571), (1660, 566), (1704, 562)], 9),
    ([(1634, 440), (1639, 500), (1636, 550), (1627, 600), (1617, 650), (1608, 700), (1601, 745), (1606, 792), (1628, 828), (1655, 862), (1692, 906)], 11),
    ([(1620, 630), (1645, 655), (1682, 700)], 8),
    ([(1606, 788), (1580, 825), (1545, 855), (1482, 895)], 15),
    ([(1592, 830), (1582, 880), (1574, 940), (1566, 1000), (1561, 1060), (1564, 1120), (1567, 1180), (1569, 1250), (1571, 1300), (1571, 1366)], 11),
    ([(1482, 1090), (1550, 1062), (1600, 1036), (1650, 1008), (1702, 972)], 18),
]  # fmt: skip
corner = [
    ([(1696, 442), (1760, 443), (1811, 444), (1862, 443), (1926, 442)], 7),
    ([(1856, 440), (1826, 474), (1801, 507), (1785, 547), (1778, 590), (1776, 645), (1785, 702), (1800, 770), (1815, 850), (1830, 920), (1845, 990), (1862, 1060), (1885, 1130), (1926, 1200)], 11),
    ([(1924, 530), (1900, 580), (1868, 625), (1845, 680), (1826, 740), (1800, 790), (1775, 845), (1750, 895), (1702, 960)], 14),
    ([(1816, 494), (1858, 512), (1890, 540), (1924, 584)], 9),
    ([(1702, 555), (1740, 565), (1790, 577), (1840, 588), (1892, 595)], 9),
    ([(1778, 648), (1755, 666), (1735, 695), (1704, 736)], 9),
    ([(1803, 798), (1840, 845), (1875, 885), (1926, 936)], 13),
    ([(1698, 965), (1735, 1005), (1775, 1040), (1820, 1068), (1870, 1084), (1926, 1092)], 15),
]  # fmt: skip
# Panes with a spray of round leaves pressed into them:
# foot, tip, radius of a leaf, pairs of leaves.
sprays_middle = [
    ((985, 520), (850, 516), 14, 5),
    ((848, 574), (884, 612), 13, 2),
    ((978, 578), (948, 612), 13, 2),
    ((850, 915), (930, 1062), 21, 4),
]
sprays_side = [
    ((1078, 860), (1160, 722), 18, 4),
    ((1090, 1290), (1190, 1140), 20, 4),
    ((1300, 484), (1394, 514), 13, 4),
    ((1318, 566), (1300, 640), 13, 3),
    ((1412, 836), (1396, 670), 19, 4),
    ((1306, 942), (1364, 880), 17, 3),
    ((1306, 1048), (1376, 1014), 12, 3),
    ((1306, 1190), (1372, 1126), 15, 3),
    ((1530, 846), (1530, 690), 18, 4),
    ((1586, 716), (1570, 622), 13, 3),
    ((1612, 538), (1548, 570), 11, 3),
    ((1645, 822), (1645, 706), 12, 4),
    ((1604, 1220), (1650, 1136), 17, 3),
]
sprays_corner = [
    ((1766, 545), (1800, 486), 11, 3),
    ((1822, 540), (1884, 572), 14, 3),
    ((1808, 716), (1828, 620), 13, 3),
    ((1760, 840), (1762, 700), 14, 4),
    ((1880, 868), (1868, 710), 15, 4),
    ((1868, 1000), (1866, 916), 13, 3),
]


def mirrored(points):
    return [(2 * AXIS - x, *rest) for x, *rest in points] if isinstance(points, list) else points * [-1, 1, 1] + [2 * AXIS, 0, 0]


def smooth(points, step=3.0):
    """A curve through the points, evenly stepped."""
    p = np.array(points, float)
    if len(p) == 2:
        n = max(2, int(np.hypot(*(p[1] - p[0])) / 40))
        return p[0] + (p[1] - p[0]) * np.linspace(0, 1, n + 1)[:, None]
    q = np.vstack([2 * p[0] - p[1], p, 2 * p[-1] - p[-2]])
    out = []
    for a, b, c, d in zip(q, q[1:], q[2:], q[3:]):
        n = max(1, int(np.hypot(*(c - b)) / step))
        k = [0.0]
        for u, v in ((a, b), (b, c), (c, d)):
            k.append(k[-1] + max(1e-6, np.hypot(*(v - u)) ** 0.5))
        t = np.linspace(k[1], k[2], n, endpoint=False)[:, None]
        e = lambda u, v, i, j: (u * (k[j] - t) + v * (t - k[i])) / (k[j] - k[i])
        A, B, C = e(a, b, 0, 1), e(b, c, 1, 2), e(c, d, 2, 3)
        D, E = e(A, B, 0, 2), e(B, C, 1, 3)
        out.append(e(D, E, 1, 2))
    return np.vstack(out + [p[-1:]])


# The camera of the plate in the hall's own axes, from tools/lalique's first solve.
CAMERA = np.array([-1.058, 1.263, -6.364])


def first(r):
    """The curve the picture was unrolled on. It fell too low in the corners."""
    return 5.9 - np.where(r < 4.46, 0.42 * (np.maximum(0, r - 3.6) / 0.875) ** 2, 0.42 + 0.5 * (1 - np.exp(-(r - 4.46) / 0.52)))


def vault(r):
    """Flat over the room, rolled down to the walls, and level in the corners. A
    second photograph (record 00159342 of the ministry's library), solved on its
    own, puts the joint above the first shaft on the wall and as high as here."""
    return np.where(r < HALF, 0.42 * (np.maximum(0, r - 3.6) / 0.875) ** 2, 0.42 + 0.1 * (1 - np.exp(-(r - HALF) / 0.104)))


def settle(line):
    """Moves points beyond the glass along the plate's own line of sight from the
    curve they were traced on to the vault and walls as they were."""
    out = line.copy()
    for i, (x, y) in enumerate(line[:, :2]):
        if y >= 449:
            continue
        a, r = np.radians((x - 900) * 0.05), 6.6 * np.exp(-y * STEP)
        e = 4.46 / np.cos(a)
        q = min(r, e)
        p = np.array([q * np.sin(a), first(q) - max(0, r - e), q * np.cos(a)])
        t = np.linspace(0.8, 1.6, 8001)[:, None]
        ray = CAMERA + (p - CAMERA) * t
        far = np.hypot(ray[:, 0], ray[:, 2])
        wide = np.maximum(ray[:, 0], ray[:, 2])
        hit = ray[np.argmax((ray[:, 1] >= 5.9 - vault(far)) | (wide >= 4.46))]
        a, r = np.arctan2(hit[0], hit[2]), np.hypot(hit[0], hit[2])
        r += max(0, 5.9 - vault(r) - hit[1])
        out[i, :2] = 900 + np.degrees(a) / 0.05, np.log(6.6 / r) / STEP
    return out


def drawn(points, half):
    """A traced line, dense, with its half width at every step."""
    line = smooth([p[:2] for p in points])
    near = [int(np.argmin(np.hypot(*(line - p[:2]).T))) for p in points]
    order = np.argsort(near)
    width = [p[2] if len(p) > 2 else half for p in points]
    wide = np.interp(np.arange(len(line)), np.array(near)[order], np.array(width, float)[order])
    out = settle(np.column_stack([line, wide]))
    if len(out) > 150 and points[-1][1] < 400:
        # A shaft bends once, without the wobble of a line read by eye.
        t = np.linspace(0, 1, len(out))[:, None]
        chord = out[0] + (out[-1] - out[0]) * t
        out[:, :2] = (chord + gaussian_filter1d(out - chord, 13, axis=0))[:, :2]
    return out


def everything():
    """All lines of a quarter, and whether each is a rib or an edge."""
    lines = []
    # Along the wall the second rib runs up again into the joint over the shaft.
    joint = settle(np.array([[1604.0, 321.0, 12.0]]))[0]
    for name, k in ribs.items():
        k = drawn(k, RIB)
        if name == 'b':
            a, b = k[-50], k[-36]
            over = (b + joint) / 2 - [0, 13, 0]
            end = smooth([tuple(m[:2]) for m in (a, b, over, joint)])
            k = np.vstack([k[:-50], np.column_stack([end, np.full(len(end), 12.0)])])
        lines += [(k, True), (mirrored(k), True)]
    for m, w in edges:
        m = drawn(m, w)
        lines += [(m, True), (mirrored(m), True)]
    web = [drawn(m, w) for m, w in middle + corner]
    web += [x for m, w in side for x in (drawn(m, w), mirrored(drawn(m, w)))]
    lines += [(m, False) for m in web]
    # The pattern again, but for what belongs to the edge, and a ring to end it.
    again = [drawn(m, w) for i, (m, w) in enumerate(middle + corner) if i not in (1, 2)]
    again += [x for m, w in side for x in (drawn(m, w), mirrored(drawn(m, w)))]
    inner = [m for m in again if m[:, 1].min() > 425]
    ring = 463 + 2 * ROW
    lines += [(np.column_stack([m[:, 0] + 900, np.minimum(ring, m[:, 1] + ROW), m[:, 2]]), False) for m in inner]
    lines.append((np.array([(X0 + k * 50, ring, 13) for k in range(37)], float), False))
    return tied(lines)


def tied(lines):
    """Ends every branch on another one. Where the pattern starts again the lines
    of both run past each other, and their loose ends would show as knobs."""
    from scipy.spatial import cKDTree

    dense, owner = [], []
    for i, (line, _) in enumerate(lines):
        n = np.maximum(1, np.hypot(*np.diff(line[:, :2], axis=0).T) // 2).astype(int)
        fine = np.vstack([a + (b - a) * np.linspace(0, 1, k, endpoint=False)[:, None] for a, b, k in zip(line, line[1:], n)])
        for shift in (-QUARTER, 0, QUARTER):
            dense.append(fine + [shift, 0, 0])
            owner.append(np.full(len(fine), 3 * i + shift // QUARTER + 1))
    dense, owner = np.vstack(dense), np.concatenate(owner)
    tree = cKDTree(dense[:, :2])

    def meets(p, own, room):
        near = np.array(tree.query_ball_point(p[:2], 40), int)
        near = near[(owner[near] != own)]
        return len(near) and (np.hypot(*(dense[near, :2] - p[:2]).T) - dense[near, 2]).min() < room

    out = []
    for i, (line, stout) in enumerate(lines):
        if not stout and len(line) > 12:
            for _ in range(2):
                line = line[::-1]
                if line[-1, 1] < 1000:
                    continue
                back = next((k for k in range(len(line) - 1, len(line) // 2, -1) if meets(line[k], 3 * i + 1, -4)), None)
                if back:
                    line = line[: back + 1].copy()
                    line[-5:, 2] = np.minimum(line[-5:, 2], [9, 8, 7, 6, 5])
        out.append((line, stout))
    return out


def leaves():
    s = sprays_middle + sprays_corner + [x for a, b, r, n in sprays_side for x in ((a, b, r, n), (*mirrored([a, b]), r, n))]
    out = list(s)
    out += [((a[0] + 900, a[1] + ROW), (b[0] + 900, b[1] + ROW), r, n) for a, b, r, n in s]
    wrap = lambda p, d: (p[0] + d, p[1])
    res = []
    for a, b, r, n in out:
        d = -QUARTER * np.floor((a[0] - (AXIS - 900)) / QUARTER)
        res.append((wrap(a, d), wrap(b, d), r, n))
    return res


TOP = -700  # the foot of the shafts, below the floor
LEVELS = (3.5, 1.2, 0, -2.5, -5, -9)
BODY = (2.2, 0, -2.5, -6, -11, -17)


def least(a, b, k, out):
    """The smaller of two distances, with the corner between them filled."""
    h = np.clip(0.5 + 0.5 * (b - a) / k, 0, 1)
    out[...] = b + (a - b) * h - k * h * (1 - h)


def fields():
    """Distance from the edge of the web, distance from the groove of the
    nearest rib, and how far the ribs swell over the web."""
    from scipy.spatial import cKDTree

    h, w = END + 60 - TOP, QUARTER + 1
    web = np.full((h, w), 60.0, np.float32)
    groove = np.full((h, w), 60.0, np.float32)
    body = np.zeros((h, w), np.float32)
    for line, stout in everything():
        lip = LIP - RIB if stout else 0
        reach = line[:, 2].max() + lip + 40
        fine = [line[:1]]
        for a, b in zip(line, line[1:]):
            n = max(1, int(np.hypot(*(b - a)[:2]) / 0.6))
            fine.append(a + (b - a) * (np.arange(1, n + 1) / n)[:, None])
        fine = np.vstack(fine)
        fine, width = fine[:, :2], fine[:, 2]
        for shift in (-QUARTER, 0, QUARTER):
            p = fine + [shift - X0, -TOP]
            x0, x1 = int(max(0, p[:, 0].min() - reach)), int(min(w, p[:, 0].max() + reach))
            y0, y1 = int(max(0, p[:, 1].min() - reach)), int(min(h, p[:, 1].max() + reach))
            if x0 >= x1 or y0 >= y1:
                continue
            X, Y = np.meshgrid(np.arange(x0, x1), np.arange(y0, y1))
            d, which = cKDTree(p).query(np.stack([X.ravel(), Y.ravel()], 1), distance_upper_bound=reach)
            d = np.where(np.isfinite(d), d, reach + 20).reshape(X.shape).astype(np.float32)
            half_at = width[np.minimum(which, len(width) - 1)].reshape(X.shape).astype(np.float32)
            box = (slice(y0, y1), slice(x0, x1))
            least(web[box].copy(), d - half_at * (1 if stout else 0.88) - lip, 9, web[box])
            if stout:
                np.minimum(groove[box], d - half_at, out=groove[box])
                swell = 11.5 * half_at / RIB * np.sqrt(np.clip(1 - (d / half_at) ** 2, 0, 1))
                both = np.zeros_like(swell)
                least(-body[box], -swell, 3, both)
                body[box] = np.maximum(np.maximum(body[box], swell), np.where((body[box] > 0) & (swell > 0), -both, 0))
    # Crossing lines leave slits and notches where they part. Plaster fills them.
    web = around(web)
    far = distance_transform_edt(web > 0)
    wide = distance_transform_edt(far < 5) <= 5
    shut = (web > 0) & ~wide
    web[shut] = np.minimum(web[shut], -3)
    return gaussian_filter(web, 2.2)[:, SIDE:-SIDE], groove, body


SIDE = 320


def around(field):
    """A quarter with a strip of its neighbours, which are the same again."""
    return np.hstack([field[:, -SIDE - 1 : -1], field, field[:, 1 : SIDE + 1]])


def blur(field, size):
    return gaussian_filter(around(field), size)[:, SIDE:-SIDE]


def foliage(web):
    """The leaves of every spray: middle, lean, size and a number of their own.
    They overlap in rows along the stem and fill their pane, with a few gaps, as
    in the plate, and none reaches into the pane beside it."""
    rng = np.random.default_rng(1925)
    side, wide = SIDE, around(web)
    open_, _ = label(wide > 1)
    out, done = [], set()
    for a, b, r, _n in leaves():
        a, b = np.array(a, float), np.array(b, float)
        look = [a + (b - a) * t for t in np.linspace(0.2, 0.8, 9)]
        found = [open_[int(m[1] - TOP), int(m[0] - X0 + side)] for m in look]
        found = [k for k in found if k]
        if not found or (pane := max(set(found), key=found.count)) in done:
            continue
        done.add(pane)
        rows, cols = np.nonzero(open_ == pane)
        centre = np.array([cols.mean() - side + X0, rows.mean() + TOP])
        reach = np.hypot(np.ptp(rows), np.ptp(cols)) / 2 + r
        along = (b - a) / np.hypot(*(b - a))
        across = np.array([-along[1], along[0]])
        size = 0.56 * r * (1.25 if a[1] > 1300 else 1)
        for i in range(int(-reach / size), int(reach / size) + 1):
            for j in range(int(-reach / size), int(reach / size) + 1):
                s = (i + 0.5 * (j % 2)) * 1.45 * size + rng.normal(0, 0.22 * size)
                t = j * 1.02 * size + rng.normal(0, 0.2 * size)
                x, y = centre + along * s + across * t
                row, col = int(round(y - TOP)), int(round(x - X0 + side))
                if not (0 <= row < wide.shape[0] and 0 <= col < wide.shape[1]) or open_[row, col] != pane:
                    continue
                big = size * rng.uniform(0.8, 1.3)
                if rng.random() < 0.08 or wide[row, col] < rng.uniform(0.45, 1.2) * big:
                    continue
                lean = np.arctan2(along[1], along[0]) + np.clip(t / reach, -1, 1) * 0.9 + rng.normal(0, 0.2)
                out.append((x, y, lean, big, rng.random()))
    return np.array(out, '<f4')


def height(web, groove, body):
    """Out of the back of the glass, in steps of the flat picture."""
    s = -web
    at = [-3.5, -1.5, 0, 1.5, 3, 5, 9, 13, 20]
    high = [-9, 1.5, 6.5, 10.5, 13.4, 15.4, 16.7, 17.2, 17.4]
    full = np.interp(s, at, high) + body - 1.9 * np.exp(-((groove / 2.2) ** 2))
    # Over the walls the mouldings are shallow.
    y = np.arange(TOP, TOP + web.shape[0])[:, None]
    return np.where(full > 0, full * (0.55 + 0.45 * np.clip((y - 395) / 75, 0, 1)), full)


def back(a, r):
    """The glass and the wall behind the plaster, as one bent sheet."""
    e = HALF / np.cos(a)
    q = np.minimum(r, e)
    return np.stack([q * np.sin(a), ROOF - vault(q) - np.maximum(0, r - e), q * np.cos(a)], -1)


def bed(a, r):
    """The same sheet with its sharp turn at the wall eased, more so toward the
    corners, where the shafts swing down in a wide bend."""
    e = HALF / np.cos(a)
    wide = 0.12 + 0.5 * np.clip((e - HALF) / 1.2, 0, 1)
    k = np.linspace(-1, 1, 41)
    weight = (1 - k**2) ** 2
    return sum(w * back(a, r + d * wide) for d, w in zip(k, weight)) / weight.sum()


def lift(x, y, high):
    a = np.radians((x - AXIS) * 0.05)
    r = 6.6 * np.exp(-y * STEP)
    p = bed(a, r)
    n = np.cross(bed(a + 4e-3, r) - bed(a - 4e-3, r), bed(a, r + 2e-2) - bed(a, r - 2e-2))
    n /= np.linalg.norm(n, axis=-1, keepdims=True)
    # Toward the room.
    inward = np.stack([-p[..., 0], 2.0 - p[..., 1], -p[..., 2]], -1)
    n *= np.sign((n * inward).sum(-1, keepdims=True))
    return p + n * (high * STEP * np.minimum(r, HALF / np.cos(a)))[..., None]


def outline(field, levels, keep):
    """Contours as simplified lines, broken where `keep` says no."""
    runs = []
    for level in levels:
        for c in find_contours(field, level + 1e-4):
            ok = keep[np.clip(np.round(c[:, 0]).astype(int), 0, keep.shape[0] - 1), np.clip(np.round(c[:, 1]).astype(int), 0, keep.shape[1] - 1)]
            for part in np.split(c, np.flatnonzero(np.diff(ok.astype(int))) + 1):
                y, x = np.round(part[len(part) // 2]).astype(int)
                if len(part) > 3 and keep[y, x]:
                    line = approximate_polygon(part, 0.28)
                    # A straight rib still follows the bend of the vault.
                    fine = [line[:1]]
                    for a, b in zip(line, line[1:]):
                        n = int(np.hypot(*(b - a)) // 45) + 1
                        fine.append(a + (b - a) * (np.arange(1, n + 1) / n)[:, None])
                    runs.append(np.vstack(fine))
    return runs


def mesh():
    web, groove, body = fields()
    high = height(web, groove, body)
    runs = outline(web, LEVELS[:4], np.ones(web.shape, bool)) + outline(web, LEVELS[4:], groove > 3.5) + outline(groove, BODY, web < -4)
    points, segments = [], []
    for run in runs:
        n = len(points)
        closed = np.allclose(run[0], run[-1])
        if closed:
            run = run[:-1]
        if len(run) < 2:
            continue
        points += [(x, y) for y, x in run]
        segments += [(n + i, n + i + 1) for i in range(len(run) - 1)]
        if closed:
            segments.append((n + len(run) - 1, n))
    p = np.round(np.array(points), 3)
    _, first, inverse = np.unique(p, axis=0, return_index=True, return_inverse=True)
    p, segments = p[first], inverse.ravel()[np.array(segments)]
    # The quarter's own border, through every line that ends on it.
    h, w = web.shape
    corners = np.array([(0, 0), (w - 1, 0), (0, h - 1), (w - 1, h - 1)], float)
    p = np.vstack([p, corners])
    more = []
    for axis, value in ((0, 0), (0, w - 1), (1, 0), (1, h - 1)):
        on = np.flatnonzero(np.abs(p[:, axis] - value) < 1e-6)
        on = on[np.argsort(p[on, 1 - axis])]
        more += list(zip(on, on[1:]))
    segments = np.vstack([segments, more])
    segments = np.unique(np.sort(segments[segments[:, 0] != segments[:, 1]], 1), axis=0)
    t = triangle.triangulate({'vertices': p, 'segments': segments}, 'p')
    v, f = t['vertices'], t['triangles']
    middle = v[f].mean(1)
    f = f[map_coordinates(web, [middle[:, 1], middle[:, 0]], order=1) < 3.5]
    r = 6.6 * np.exp(-(v[:, 1] + TOP) * STEP)
    a = np.radians((v[:, 0] + X0 - AXIS) * 0.05)
    floor = HALF / np.cos(a) + 5.9
    f = f[(r[f] < floor[f]).any(1)]
    # Neighbours stay together, which packs and draws better.
    centre = v[f].mean(1)
    f = f[np.lexsort((centre[:, 0], np.floor(centre[:, 1] / 24)))]
    used, first = np.unique(f, return_index=True)
    used = used[np.argsort(first)]
    order = np.empty(len(v), int)
    order[used] = np.arange(len(used))
    f = order[f]
    v = v[used]
    at = lambda g, dx=0.0, dy=0.0: map_coordinates(g, [np.clip(v[:, 1] + dy, 0, h - 1), np.clip(v[:, 0] + dx, 0, w - 1)], order=1)
    x, y = v[:, 0] + X0, v[:, 1] + TOP
    soft = blur(high, 0.6)
    where = lift(x, y, at(high))
    d = 0.7
    n = np.cross(
        lift(x + d, y, at(soft, d)) - lift(x - d, y, at(soft, -d)),
        lift(x, y + d, at(soft, 0, d)) - lift(x, y - d, at(soft, 0, -d)),
    )
    n /= np.linalg.norm(n, axis=1, keepdims=True)
    # Facing the glass counts as seen from below: never into the sheet.
    q = where[f]
    face = np.cross(q[:, 1] - q[:, 0], q[:, 2] - q[:, 0])
    toward = np.array([0, 2.0, 0]) - q.mean(1)
    if ((face * toward).sum(1) > 0).mean() < 0.5:
        f = f[:, ::-1]
        face = -face
    if ((n[f].sum(1) * face).sum(1) > 0).mean() < 0.5:
        n = -n
    # The light grid is too coarse for the web. The sides of an opening catch the
    # light of its pane and the faces stand against it, as the plate shows. The
    # last number is how much of the pane each point sees: `glow` in the scene.
    deep = np.clip((blur(np.maximum(high, 0), 5) - high) / 9, 0, 1)
    side = np.clip((at(web) + 4.5) / 3.5, 0, 1)
    glazed = np.clip((y - np.where(np.abs(x - AXIS) < 325, 490, 440)) / 25, 0, 1)
    groove_ = np.exp(-((at(groove) / 2.4) ** 2)) * (at(web) < -4)
    shade = 0.92 - 0.12 * at(deep) * (1 - side) - 0.08 * groove_ - 0.05 * side
    glow = side**1.5 * glazed * np.clip((3 - at(web)) / 4, 0.45, 1)
    return where, n, np.clip(shade, 0, 1), glow, f, (web, groove, high)


def main():
    if '--flat' in sys.argv:
        import cv2

        web, groove, body = fields()
        cv2.imwrite(sys.argv[-1], np.clip(height(web, groove, body) * 7 + 20, 0, 255).astype(np.uint8))
        return
    where, n, shade, glow, f, (web, *_) = mesh()
    l = foliage(web)
    # Fifths of a millimetre, and one byte for each part of a normal.
    out = struct.pack('<4I', 0x514C4C31, len(where), len(f), len(l)) + l.tobytes() + f.astype('<u4').tobytes()
    out += np.round(where * 5000).astype('<i2').tobytes()
    out += np.round(n * 127).astype(np.int8).tobytes() + np.round(shade * 255).astype(np.uint8).tobytes() + np.round(glow * 255).astype(np.uint8).tobytes()
    open('src/south/laliqueCeiling.bin', 'wb').write(gzip.compress(out, 9, mtime=0))
    print(len(where), 'points', len(f), 'triangles', len(l), 'leaves', where.min(0).round(2), where.max(0).round(2))


main()
