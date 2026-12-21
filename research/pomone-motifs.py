"""Pomone lower wall strokes in A47152S coordinates, separate from overall strength.

Run from the project root with Python, Pillow, NumPy and SciPy.
    python research/pomone-motifs.py path/to/A47152S-walls.png [...]
Supply the native --raw crops from tools/compare.mjs. No registration search
on the renders. Both October exposures informed the traces and the drawing,
so this is a placement check. It cannot establish the exact pattern.
"""

from argparse import ArgumentParser
from pathlib import Path

import numpy as np
from PIL import Image
from scipy.ndimage import distance_transform_edt, gaussian_filter, map_coordinates

# Hand-traced centre lines, in native 2560 x 1900 pixels. Offsets into A47153S
# are local integer translations measured on the surrounding wall fields.
marks = {
    "west turn": (
        (-9, 5),
        [
            (763, 1088),
            (780, 1091),
            (778, 1101),
            (786, 1104),
            (785, 1111),
            (800, 1118),
            (799, 1133),
            (812, 1135),
            (810, 1147),
            (819, 1151),
        ],
    ),
    "east entrance": (
        (-7, 4),
        [
            (1525, 1257),
            (1535, 1259),
            (1534, 1268),
            (1540, 1271),
            (1540, 1280),
            (1549, 1285),
            (1548, 1294),
            (1558, 1299),
            (1556, 1310),
            (1564, 1316),
            (1564, 1330),
        ],
    ),
    "outer high": (
        (-7, 4),
        [
            (1871, 1035),
            (1874, 1021),
            (1882, 1024),
            (1885, 1015),
            (1890, 1017),
            (1899, 999),
            (1906, 1004),
            (1912, 990),
            (1921, 993),
            (1924, 987),
        ],
    ),
    "outer low": (
        (-7, 4),
        [
            (1875, 1428),
            (1878, 1416),
            (1886, 1420),
            (1890, 1412),
            (1895, 1415),
            (1901, 1396),
            (1909, 1401),
            (1916, 1387),
            (1922, 1390),
            (1928, 1381),
        ],
    ),
    "wing high": (
        (-6, 4),
        [
            (2088, 1106),
            (2091, 1094),
            (2099, 1096),
            (2104, 1088),
            (2111, 1090),
            (2118, 1076),
            (2126, 1078),
            (2137, 1064),
            (2144, 1066),
            (2148, 1061),
        ],
    ),
    "wing descending": (
        (-6, 4),
        [
            (2047, 1288),
            (2055, 1288),
            (2053, 1299),
            (2061, 1301),
            (2059, 1308),
            (2072, 1314),
            (2071, 1324),
            (2086, 1327),
            (2084, 1335),
            (2093, 1338),
        ],
    ),
    "wing low": (
        (-6, 4),
        [
            (2089, 1436),
            (2094, 1422),
            (2103, 1425),
            (2108, 1417),
            (2115, 1419),
            (2123, 1404),
            (2134, 1408),
            (2141, 1393),
            (2149, 1396),
            (2152, 1392),
        ],
    ),
    "west head": ((-9, 6), [(531, 1198), (572, 1196), (575, 1181), (608, 1168)]),
    "east head": ((-7, 4), [(1652, 1177), (1734, 1168), (1739, 1153), (1773, 1140)]),
    "west angle": ((-9, 6), [(520, 1229), (543, 1260), (610, 1214)]),
    "east angle": ((-7, 4), [(1622, 1223), (1676, 1202), (1699, 1239), (1774, 1190)]),
    "west tail": ((-9, 6), [(576, 1239), (603, 1283), (625, 1275)]),
    "east tail": ((-7, 4), [(1741, 1212), (1767, 1263), (1787, 1255)]),
}


def support(image, points):
    # Sample at one pixel of arc length. Two parallel controls 11 pixels
    # either side test for a dense pattern that would match any position.
    p = np.asarray(points, float)
    arc = np.r_[0, np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]
    line = np.array([np.interp(np.arange(arc[-1]), arc, v) for v in p.T])
    dx, dy = p[-1] - p[0]
    normal = np.array([-dy, dx]) * (11 / np.hypot(dx, dy))
    x, y = p.min(axis=0).astype(int) - 40
    r, b = p.max(axis=0).astype(int) + 40
    a = np.asarray(image.crop((x, y, r, b)), float)
    # A seven-level local dip suppresses grain. The 6 and 1.1 px filters
    # remove broad illumination and isolated scan noise, respectively.
    dark = gaussian_filter(a, 6) - gaussian_filter(a, 1.1) >= 7
    distance = distance_transform_edt(~dark)

    def fraction(offset):
        xy = line + (offset * normal - [x, y])[:, None]
        return np.mean(map_coordinates(distance, xy[::-1], order=1) < 3)

    return fraction(0), (fraction(-1) + fraction(1)) / 2


def report(path, plate=None):
    image = Image.open(path).convert("L")
    size = (1860, 1000) if plate is None else (2560, 1900)
    if image.size != size:
        raise ValueError(f"{path} must be {size}, got {image.size}")
    print(path, "   % within 3 px of a dark stroke    near controls    difference (pp)")
    for name, (shift, points) in marks.items():
        offset = {52: (0, 0), 53: shift, None: (-380, -505)}[plate]
        on, off = support(image, np.array(points) + offset)
        print(f"{name:16} {on * 100:10.1f} {off * 100:18.1f} {(on - off) * 100:+16.1f}")


if __name__ == "__main__":
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("crops", nargs="*", type=Path, help="A47152S-walls.png files")
    crops = parser.parse_args().crops
    photos = Path(__file__).resolve().parents[1] / "public/photos/full"
    for plate in (52, 53):
        report(photos / f"A471{plate}S.jpg", plate)
    for path in crops:
        report(path)
