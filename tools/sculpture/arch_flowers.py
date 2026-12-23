"""The flowers and leaves on the arches of the bridge, as heights.

Read by eye from the averaged tile of A47154 (bridge_casts.py), in units of
0.6 mm from its upper left corner. The carving is packed edge to edge. A45530
looks along it: the forms stand 4 to 5 cm out with steep sides, and each is round
in itself. The heights below give the order of the forms, and `raise_` the depth.
"""
import cv2, numpy as np
from scipy.ndimage import distance_transform_edt

UNIT = 0.6
GROUND = 16.0  # mm. The forms are packed so close that little of it shows.
# Broad petals and leaves, back ones first: height in mm, then the outline.
FACES = [
    (5, [(860, 330), (900, 180), (1060, 190), (1250, 262), (1335, 190), (1342, 330), (1312, 446), (1120, 438), (960, 402)]),
    # One broad leaf. The fine lines across it come from the plate.
    (7, [(188, 1204), (420, 1188), (512, 1236), (546, 1400), (552, 1556), (746, 1640), (650, 1726), (420, 1768), (300, 1702), (110, 1650), (98, 1482), (146, 1390)]),
    (12, [(1380, 300), (1424, 186), (1540, 146), (1660, 196), (1700, 300), (1676, 396), (1610, 416), (1566, 456), (1506, 420), (1452, 446), (1396, 402)]),
    (6, [(960, 720), (1130, 700), (1130, 880), (1010, 960), (900, 1040), (860, 1000), (930, 880)]),
    (6, [(500, 1010), (640, 1000), (630, 1160), (500, 1160)]),
    (12, [(880, 1092), (980, 1000), (1078, 908), (1184, 930), (1150, 952), (1060, 962), (962, 1062)]),
    (15, [(800, 1336), (880, 1150), (1000, 1072), (1110, 1058), (1204, 1080), (1212, 1112), (1090, 1152), (1000, 1204), (900, 1304)]),
    (12, [(822, 1402), (930, 1320), (1022, 1216), (1100, 1182), (1262, 1150), (1272, 1192), (1120, 1212), (1034, 1272), (962, 1352)]),
    (14, [(1330, 1504), (1400, 1340), (1480, 1262), (1592, 1238), (1560, 1300), (1440, 1440), (1402, 1504)]),
    (10, [(1420, 1500), (1500, 1396), (1580, 1290), (1640, 1240), (1604, 1330), (1500, 1470)]),
]
# Stems: points along the middle with half the width there.
STEMS = [
    [(138, 690, 10), (150, 800, 22), (160, 1010, 22), (174, 1210, 10)],
    [(366, 890, 12), (388, 1010, 20), (430, 1100, 22), (506, 1190, 20)],
    [(590, 304, 10), (700, 344, 18), (824, 398, 22), (908, 500, 24), (948, 650, 16)],
    [(490, 1176, 12), (610, 1184, 24), (712, 1244, 30), (764, 1350, 32), (780, 1480, 32), (786, 1640, 30), (806, 1720, 14)],
]
# Blooms: middle, radius and height, then the cup's middle, radius and depth.
BLOOMS = [
    (1130, 20, 192, 9, 1092, 40, 106, 15), (735, 1090, 140, 9, 742, 1096, 82, 15), (820, 256, 126, 7, 812, 262, 88, 13),
    # A fringed bloom. Its folds and dots are too fine to draw. The plate gives them.
    (1400, 785, 268, 11, 0, 0, 0, 0),
    (370, 245, 92, 11, 326, 232, 32, 16), (576, 240, 74, 10, 552, 232, 27, 14), (1010, 226, 80, 10, 982, 216, 33, 14),
    (200, 560, 100, 11, 188, 516, 40, 15), (272, 914, 76, 9, 260, 910, 29, 13), (286, 1084, 94, 12, 262, 1058, 46, 16),
    (1044, 602, 108, 13, 1002, 566, 34, 17), (614, 1368, 84, 13, 590, 1326, 30, 16), (624, 1562, 66, 10, 0, 0, 0, 0),
    (1192, 1352, 128, 14, 1172, 1330, 40, 18), (1522, 1122, 126, 14, 1524, 1106, 50, 17), (1580, 1634, 86, 12, 1556, 1596, 40, 15),
]
ROSE = [(318, 800), (328, 600), (376, 456), (590, 330), (800, 396), (898, 540), (926, 690), (872, 876), (790, 902), (640, 984), (480, 988), (372, 906)]


def flowers(high, wide, tile, curve):
    h, hand = np.full((high, wide), GROUND, np.float32), np.random.default_rng(3)
    grid = np.float32([wide / tile[0], high / tile[1]]) * UNIT
    mm, p = tile[0] / wide, 60
    down, across = np.mgrid[0:high, 0:wide].astype(np.float32)

    def side(outline):
        """Distance in mm inside an outline that may run on over the tile's edge."""
        mask = np.zeros((high, wide), np.uint8)
        for dx in (-wide, 0, wide):
            for dy in (-high, 0, high):
                one = np.round((np.float32(outline) * grid + [dx, dy]) * 16).astype(np.int32)
                cv2.fillPoly(mask, [one], 1, shift=4)
        z = np.pad(mask, p, mode='wrap')
        d = distance_transform_edt(z) - distance_transform_edt(1 - z)
        return cv2.GaussianBlur(d.astype(np.float32), (0, 0), 1.2)[p:-p, p:-p] * mm

    def ring(points):
        """A closed line through the points, smooth but not round."""
        q = [(*c, 1) for c in points]
        whole = curve(q[-2:] + q + q[:2])[:, :2]
        ends = [i for i in range(len(whole)) if np.hypot(*(whole[i] - q[0][:2])) < 1e-3]
        return whole[ends[0] : ends[-1]]

    def circle(cx, cy, r, rough=0.05, n=9):
        a = 2 * np.pi * (np.arange(n) + hand.uniform(-0.2, 0.2, n)) / n
        r = r * (1 + rough * hand.normal(size=n))
        return ring(np.c_[cx + r * np.cos(a), cy + r * np.sin(a)])

    def raise_(top):
        """The true height in mm from the order given above."""
        return 16 + 3.9 * (top - 5)

    edges = np.full((high, wide), 1e3, np.float32)

    def note(d):
        np.minimum(edges, abs(d), out=edges)

    def lean(outline):
        """-1 at the upper left of a form, 1 at its lower right."""
        q = np.float32(outline) * grid
        far = lambda z, c, n: (z - c + n / 2) % n - n / 2
        reach = np.hypot(np.ptp(q[:, 0]), np.ptp(q[:, 1])) / 2.6
        return np.clip((far(across, q[:, 0].mean(), wide) + far(down, q[:, 1].mean(), high)) / 1.414 / reach, -1, 1)

    def lay(outline, top, tilt=1.0):
        """The forms lie like shingles. The plate, lit from the upper left, is dark
        along that side of each one, where it is tucked in under its neighbour, and
        again where its lower right edge stands free and drops."""
        nonlocal h
        d = side(outline)
        note(d)
        top, broad = raise_(top), np.clip(0.9 * d.max(), 5, 60)
        level = top * (1 - 0.36 * tilt * (1 - lean(outline)))
        swell = 1 - np.clip(1 - d / broad, 0, 1) ** 2
        lip = np.sqrt(np.clip(1 - np.clip(1 - d / 2.5, 0, 1) ** 2, 0, 1))
        # Flat faces with cut edges. Rounder ones looked like dough and doughnuts.
        face = level * (0.7 + 0.2 * lip + 0.1 * swell)
        behind = h * (0.6 + 0.4 * np.clip(-d / 9, 0, 1))
        h = np.where(d > 0, face, behind)

    def vein(outline, top):
        """A soft fold down the middle of a leaf."""
        nonlocal h
        q = np.float32(outline)
        mid = q.mean(0)
        along = np.linalg.svd(q - mid)[2][0]
        reach = (q - mid) @ along
        a, b = mid + along * reach.min() * 0.8, mid + along * reach.max() * 0.86
        bow = np.float32([-along[1], along[0]]) * 9
        inside = np.clip(side(ring(outline)) / 6, 0, 1)
        line = np.r_[[a], [(a + mid) / 2 + bow], [mid + bow * 0.4], [(b + mid) / 2 - bow], [b]]
        h = h - inside * trace(line, 7) * 0.3 * raise_(top)

    def trace(points, width):
        """A soft line of this width in mm, 1 on the line and 0 away from it."""
        mask = np.zeros((high, wide), np.uint8)
        line = curve(np.c_[points, np.ones(len(points))])[:, :2] * grid
        for dx in (-wide, 0, wide):
            for dy in (-high, 0, high):
                cv2.polylines(mask, [np.round((line + [dx, dy]) * 16).astype(np.int32)], False, 1, 1, shift=4)
        away = distance_transform_edt(1 - np.pad(mask, p, mode='wrap'))[p:-p, p:-p] * mm
        return np.exp(-((away / width) ** 2)).astype(np.float32)

    def cup(outline, depth, wall=2.5):
        """A hollow that is deep at the upper left and runs out at the lower right."""
        nonlocal h
        d = side(outline)
        note(d)
        deep = 3 * depth * np.clip(0.62 - 0.45 * lean(outline), 0, 1)
        h = np.maximum(h - deep * (1 - np.exp(-np.maximum(d, 0) / wall)), 2) + 1.0 * np.exp(-(((d + 2) / 2) ** 2))

    def ribbon(points):
        line = curve(points)
        n = np.gradient(line[:, :2], axis=0)
        n = np.c_[-n[:, 1], n[:, 0]] / np.maximum(np.hypot(*n.T), 1e-3)[:, None] * line[:, 2:]
        return np.r_[line[:, :2] + n, (line[:, :2] - n)[::-1]]

    for top, outline in FACES:
        lay(ring(outline), top, 0.6)
        if len(outline) < 10:
            vein(outline, top)
    for bx, by, size, top, cx, cy, across, depth in BLOOMS:
        lay(circle(bx, by, size), top)
        if depth:
            cup(circle(cx, cy, across, 0.04), depth)
    for points in STEMS:
        lay(ribbon(points), 13, 0.2)
    # The large rose is one broad petal round a sunken heart.
    lay(ROSE, 16)
    cup(circle(618, 668, 176, 0.04), 10, 3)
    # The small petals of the heart are faint. The plate gives them.
    return h, edges
