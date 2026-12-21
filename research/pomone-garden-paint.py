"""Check the two June clerestory heads. Pass native A45587S-drum.png crops.

From the repository root. Coordinates in cm from each face centre and
down from its plaster top at y=12.20 m. The measured strokes inform
the drawing. Correlation tests registration at one station only.
"""

from pathlib import Path
import sys

import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, map_coordinates

# Project using the M85 camera matrices of research/pomone-roof.py.
# Outer plaster at z=8.25/sqrt(2)-.12 on facet 5 and z=5.18 on 6.
faces = {
    5: (
        110,
        [
            (713.1203, 286.2963),
            (713.1447, 356.5034),
            (940.3141, 315.6619),
            (940.3284, 384.0209),
        ],
    ),
    6: (
        245,
        [
            (245.5614, 372.1082),
            (245.6025, 436.9150),
            (620.8756, 287.6901),
            (620.9039, 357.8095),
        ],
    ),
}


def project(face, along, drop):
    half, targets = faces[face]
    rows, pixels = [], []
    for (r, d), (x, y) in zip(
        [(-half, 0), (-half, 67), (half, 0), (half, 67)], targets
    ):
        rows.extend(
            [[r, d, 1, 0, 0, 0, -x * r, -x * d], [0, 0, 0, r, d, 1, -y * r, -y * d]]
        )
        pixels.extend([x, y])
    p = np.r_[np.linalg.solve(rows, pixels), 1].reshape((3, 3))
    a, b, c = p @ np.stack([along.ravel(), drop.ravel(), np.ones(drop.size)])
    return (a / c).reshape(drop.shape), (b / c).reshape(drop.shape)


def detail(path, second=False, render=False):
    image = np.asarray(Image.open(path).convert("L"), float)
    y, x = np.indices((860, 1300))
    if not render:
        y += 135
        x += 65
        if second:
            # Independent displacement of the second June exposure.
            dx = 10.7916 + 0.0004684 * x + 0.0021078 * y
            dy = -4.7172 - 0.0026891 * x - 0.0001429 * y
            image = map_coordinates(image, [y + dy, x + dx])
        else:
            image = image[y, x]
    assert image.shape == x.shape
    return gaussian_filter(image, 1.25) - gaussian_filter(image, 6)


def tips(plates):
    # Centimetres from the start of the repeat, then below the cap.
    # A central sample and four neighbours one centimetre away avoid
    # deciding on one pixel. Flanks and notch should stay relatively quiet.
    groups = {
        "rising": [(148, 27), (156, 26), (163, 21), (169, 18)],
        "lip": [(171, 18), (173, 15), (174, 12)],
        "notch": [(177, 12), (179, 14), (181, 16)],
        "upper fall": [(184, 19), (187, 21), (190, 25), (192, 29)],
        "bend": [(193, 31), (195, 34), (197, 36), (199, 40), (201, 44)],
        "inner gap": [(180, 31), (181, 34), (184, 36), (186, 40), (188, 44)],
        "outer gap": [(204, 23), (206, 28), (209, 33), (210, 41)],
    }
    for label, start in [("L", -248.9), ("R", 17.2)]:
        for key, pts in groups.items():
            u, d = np.asarray(pts).T
            dr = np.array([0, -1, 1, 0, 0])
            dd = np.array([0, 0, 0, -1, 1])
            u = start + u[:, None] + dr
            d = d[:, None] + dd
            means = []
            for i, plate in enumerate(plates):
                x, y = project(6, u, d + (0.029 if i < 2 else 0.0) * u)
                means.append(map_coordinates(plate, [y - 135, x - 65], order=1).mean())
            print(label, key, *np.round(means, 2))


if __name__ == "__main__":
    folder = Path("public/photos/full")
    scans = [
        detail(folder / "A45587S.jpg"),
        detail(folder / "A45588S.jpg", second=True),
    ]
    for path in sys.argv[1:]:
        print(path, "  87/88  vs87  vs88  detail SD 87/88/render")
        plates = [*scans, detail(path, render=True)]
        tests = [
            ("narrow", 5, 0.0, [(-107, 18, 48), (25, 95, 32)]),
            ("broad", 6, 0.0, [(-217, -10, 48), (23, 219, 48)]),
            # Secondary diagnostic. In the M85 chart the leading edge
            # of the coping, its underside and the glass head have
            # apparent slopes +.031, +.028, +.029 in the Dumas plates.
            # Centre unchanged. No per-motif adjustment or image warp.
            ("relative", 6, 0.029, [(-217, -10, 48), (23, 219, 48)]),
        ]
        for label, face, fall, intervals in tests:
            half = faces[face][0]
            d, r = np.mgrid[13:48.5:0.5, -half:half:0.5]
            values = []
            for i, plate in enumerate(plates):
                x, y = project(face, r, d + (fall if i < 2 else 0.0) * r)
                values.append(map_coordinates(plate, [y - 135, x - 65], order=1))
            # Above the right shoulder of the hedge keep only the high dashes.
            for left, right, depth in intervals:
                a = np.array(values)[:, (r > left) & (r < right) & (d <= depth)]
                b = np.corrcoef(a)
                print(
                    label,
                    left,
                    right,
                    *np.round([b[0, 1], b[0, 2], b[1, 2], *a.std(axis=1)], 3),
                )
        print("signed tip detail 87 / 88 / render")
        tips(plates)
