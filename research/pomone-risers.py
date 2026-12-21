"""Measure west-facing garden risers and level apron at June native scale.

Run from the repository root with one or more A45587S-risers.png raw crops.
Find lip gradients in 87/88 independently. Rendered edges use the fixed
camera projection, never a tone fit. All coordinates originate in A45587S.
"""

import sys
from pathlib import Path

import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter1d, map_coordinates


def load(path, expected):
    with Image.open(path) as img:
        if img.size != expected:
            raise ValueError(f"{path} expected {expected}, got {img.size}")
        return np.asarray(img.convert("L"), float)


# Registered crop x1400–2249 y1430–1829. Nosings project from the
# leading -X edges of the five solid steps. Surveyed endpoints in px.
edges = np.array(
    [
        [1372, 1628, 1799, 1721],
        [1413, 1607, 1855, 1691],
        [1454, 1586, 1909, 1660],
        [1495, 1565, 1963, 1630],
        [1535, 1544, 2016, 1601],
    ]
)
xcols = np.arange(1550, 1801, 10)
x0, y0, x1, y1 = edges.T
projected = y0 + np.outer(xcols, (y1 - y0) / (x1 - x0)) - x0 * (y1 - y0) / (x1 - x0)
# Windows are centred on the observed lips, not the bright treads above.
search = np.array([1692, 1660, 1629, 1603, 1576]) + np.outer(
    xcols - 1650, [0.173, 0.148, 0.134, 0.111, 0.091]
)


def report(label, img, photo=False):
    dark, bright, lips = [], [], []
    for col, expected in zip(xcols, search if photo else projected):
        x = col - 1400
        profile = gaussian_filter1d(img[:, x - 6 : x + 7].mean(axis=1), 1.4)
        slope = np.gradient(profile)
        choices = (expected[:, None] - 1430).round().astype(int) + np.arange(-5, 6)
        row = choices[np.arange(5), np.argmin(slope[choices], axis=1)]
        lips.append(row + 1430)
        dark.append(profile[row[:, None] + np.arange(1, 16)].min(axis=1))
        bright.append(profile[row[:, None] - np.arange(1, 15)].max(axis=1))
    print(
        label,
        "p10 p50 p90",
        np.percentile(img[118:286, 170:340], [10, 50, 90]).round(1),
        "apron",
        round(np.median(img[286:334, 170:292]), 1),
    )
    for name, data in [("tread", bright), ("riser", dark)]:
        print(name, np.median(data, axis=0).round(1))
    print("lips at 1650", lips[10])
    return np.array(lips)


if __name__ == "__main__":
    y, x = np.mgrid[1430:1830, 1400:2250]
    a, b = [
        load(Path("public/photos/full") / f"A4558{i}S.jpg", (2560, 1900))
        for i in [7, 8]
    ]
    # Same two-exposure survey as pomone-salons.py.
    aligned = map_coordinates(
        b,
        [
            y - 4.7172 - 0.0026891 * x - 0.0001429 * y,
            x + 10.7916 + 0.0004684 * x + 0.0021078 * y,
        ],
        order=1,
    )
    first = report("87", a[y, x], True)
    second = report("88", aligned, True)
    print("lip pair RMS px", round(np.mean((first - second) ** 2) ** 0.5, 2))
    for path in sys.argv[1:]:
        report(path, load(path, (850, 400)))
