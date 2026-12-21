"""Check the west salon and lower eastern entrance field on both October plates.

Run at repository root on one or more native A47152S-walls.png crops
from tools/compare.mjs --raw. Both scans informed the drawing. The
negative control keeps the unresolved lower fan in view. Scores describe
alignment and contrast at this camera. They cannot establish the pigment.
"""

import argparse
from pathlib import Path

import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter

# Two local plate registrations. Each uses a fixed A47153S offset, a
# padded native rectangle and one filter pair for all its details.
# Rectangles in A47152S pixels, left/top inclusive and right/bottom exclusive.
REGIONS = [
    (
        (-9, 6),
        (380, 1057, 478, 1466),
        (1.12, 5.5),
        {
            "west field": (400, 1088, 453, 1440),
            "upper string": (400, 1088, 453, 1156),
            "descending stair": (389, 1174, 415, 1224),
            "broken elbow": (400, 1156, 453, 1251),
            "rising stair": (400, 1251, 453, 1304),
            "middle marks": (400, 1304, 453, 1346),
            "lower string": (400, 1346, 453, 1440),
        },
    ),
    (
        (-7, 4),
        (1500, 1220, 1602, 1460),
        (0.75, 4),
        {
            "east field": (1524, 1240, 1580, 1440),
            "upper angle": (1524, 1240, 1578, 1270),
            "striped oval": (1524, 1270, 1543, 1316),
            "lower angle": (1534, 1345, 1578, 1378),
            "old stair": (1545, 1373, 1584, 1400),
            "low fan (control)": (1524, 1400, 1558, 1437),
        },
    ),
]


def measure(path, plate=None):
    values = {}
    with Image.open(path) as image:
        expected = (2560, 1900) if plate else (1860, 1000)
        if image.size != expected:
            raise ValueError(f"{path} expected {expected}, got {image.size}")
        for shift, (x0, y0, x1, y1), (fine, broad), fields in REGIONS:
            dx, dy = {52: (0, 0), 53: shift, None: (-380, -505)}[plate]
            crop = image.crop((x0 + dx, y0 + dy, x1 + dx, y1 + dy))
            gray = np.asarray(crop.convert("L"), dtype=float)
            band = gaussian_filter(gray, fine) - gaussian_filter(gray, broad)
            for name, (x, y, right, bottom) in fields.items():
                values[name] = band[y - y0 : bottom - y0, x - x0 : right - x0].ravel()
    return values


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("renders", nargs="+", type=Path)
    args = parser.parse_args()
    photos = Path("public/photos/full")
    a = measure(photos / "A47152S.jpg", 52)
    b = measure(photos / "A47153S.jpg", 53)
    for path in args.renders:
        print(path)
        print("field                 scans    vs52    vs53    RMS 52 / 53 / sim")
        for name, sim in measure(path).items():
            rows = np.stack([a[name], b[name], sim])
            sd = rows.std(axis=1)
            with np.errstate(invalid="ignore"):
                r = np.corrcoef(rows)
            print(
                f"{name:20} {r[0, 1]:+.3f}  {r[0, 2]:+.3f}  {r[1, 2]:+.3f}"
                f"   {sd[0]:.2f} / {sd[1]:.2f} / {sd[2]:.2f}"
            )


if __name__ == "__main__":
    main()
