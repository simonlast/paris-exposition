"""Check signed detail around both west fans in the October Pomone views.

Run from the repository root. Supply native A47152S-walls.png renders.
Coordinates are in A47152S. Both exposures informed the drawing and
thus the controls. The measurements test fit, not independent views.
"""

import sys
from pathlib import Path

import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter


def grey(path, size):
    with Image.open(path) as im:
        if im.size != size:
            raise ValueError(f"Expected {size} for {path}, got {im.size}")
        return np.asarray(im.convert("L"), float)


fields = {
    "West breast": (610, 1173, 662, 1235),
    "Breast tips": (633, 1180, 661, 1217),
    "East breast": (1775, 1145, 1806, 1220),
    "Bevel": (757, 1227, 800, 1400),
    "Top infill": (762, 1230, 790, 1248),
    "Mid infill": (762, 1341, 785, 1358),
    "Foot rays": (770, 1369, 800, 1400),
}
centres = {
    "West breast": [
        (652, 1189),
        (654, 1196),
        (655, 1204),
        (654, 1210),
        (635, 1199),
        (641, 1205),
        (641, 1184),
        (654, 1215),
        (638, 1233),
    ],
    "Bevel": [
        (778, 1238),
        (769, 1351),
        (773, 1378),
        (776, 1381),
        (782, 1389),
        (788, 1393),
        (794, 1374),
        (795, 1381),
        (795, 1388),
    ],
}


def check(paths):
    photos = Path("public/photos/full")
    left, right = [grey(photos / f"A4715{i}S.jpg", (2560, 1900)) for i in (2, 3)]
    frames = [grey(path, (1860, 1000)) for path in paths]
    for label, (x, y, r, b) in fields.items():

        def area(image, dx, dy):
            return image[y + dy - 24 : b + dy + 24, x + dx - 24 : r + dx + 24]

        offset = (-7, 4) if x > 1500 else (-9, 5)
        data = np.stack(
            [
                area(left, 0, 0),
                area(right, *offset),
                *[area(a, -380, -505) for a in frames],
            ]
        )
        band = gaussian_filter(data, (0, 1.2, 1.2)) - gaussian_filter(data, (0, 6, 6))
        band = band[:, 24:-24, 24:-24]
        v = band.reshape(len(data), -1)
        print(label, "52, 53, renders in order")
        print(
            "SD", v.std(axis=1).round(2), "r to scans", np.corrcoef(v)[:2, :].round(3)
        )
        if label in centres:
            u, t = np.array(centres[label]).T
            print("Signed contrasts", band[:, t - y, u - x].round(1))


if __name__ == "__main__":
    check(sys.argv[1:])
