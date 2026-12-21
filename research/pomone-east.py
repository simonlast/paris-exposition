"""Compare native-size Pomone front crops with both registered scans.

Run from the project root. Regions and offsets are in A47152S pixels.
"""

from pathlib import Path
import argparse

import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter

# Name, offset into 53, enclosing patch on 52 and detail fields.
REGIONS = [
    (
        (-9, 6),
        (397, 688, 590, 1468),
        {
            "west bevel": (451, 984, 480, 1380),
            "west step": (451, 1030, 480, 1100),
            "west dots": (451, 1110, 480, 1250),
            "west foot": (451, 1384, 474, 1444),
            "west salon": (400, 1080, 440, 1438),
        },
    ),
    (
        (-7, 4),
        (1800, 650, 2008, 1465),
        {
            "east high": (1843, 693, 1940, 764),
            "east mid": (1848, 810, 1939, 855),
            "east bevel": (1844, 965, 1914, 1440),
        },
    ),
    (
        (-7, 4),
        (1910, 800, 2010, 1470),
        {
            "cheek": (1927, 840, 1990, 1440),
            "coil": (1936, 1080, 1990, 1148),
            "foot": (1938, 1350, 1999, 1408),
            "upper": (1940, 961, 1992, 1014),
        },
    ),
    (
        (-9, 4),
        (945, 580, 1515, 728),
        {
            "pale tooth": (1006, 633, 1053, 676),
            "plain": (1150, 659, 1410, 684),
            "tooth end": (967, 662, 1196, 694),
        },
    ),
    (
        (-6, 4),
        (1980, 1000, 2240, 1460),
        {
            "upper wing": (2005, 1046, 2126, 1145),
            "strip": (2005, 1045, 2092, 1445),
            "rays": (2005, 1280, 2092, 1338),
            "middle": (2005, 1171, 2092, 1248),
            "lower wing": (2005, 1376, 2139, 1449),
        },
    ),
]


def data(path, index=None):
    parts = {}
    with Image.open(path) as image:
        expected = (1860, 1000) if index is None else (2560, 1900)
        if image.size != expected:
            raise ValueError(f"{path}: expected {expected}")
        for offset, (x, y, X, Y), fields in REGIONS:
            dx, dy = {None: (-380, -505), 52: (0, 0), 53: offset}[index]
            v = np.asarray(
                image.crop((x + dx, y + dy, X + dx, Y + dy)).convert("L"), float
            )
            delta = gaussian_filter(v, 0.86) - gaussian_filter(v, 6)
            for key, (l, t, r, b) in fields.items():
                parts[key] = delta[t - y : b - y, l - x : r - x].clip(-18, 18).ravel()
    return parts


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("raw", nargs="+", type=Path)
    args = parser.parse_args()
    a, b = [data(Path(f"public/photos/full/A4715{n}S.jpg"), 50 + n) for n in [2, 3]]
    for path in args.raw:
        print(path)
        print("field          scans   vs52   vs53   SD 52/53/simulation")
        for key, v in data(path).items():
            p = np.stack([a[key], b[key], v])
            m = np.corrcoef(p)
            print(
                f"{key:12}  {m[0, 1]:.3f}  {m[0, 2]:.3f}  {m[1, 2]:.3f}  "
                + " / ".join(f"{s:.2f}" for s in p.std(1))
            )
