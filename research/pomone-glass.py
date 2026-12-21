"""Check the east jamb of Pomone against both October scans.

Optional arguments are raw 1280 × 950 A47152S-transom.png captures.
Requires NumPy, Pillow and SciPy. See reviews/M68-glass.md.
"""

from argparse import ArgumentParser
from pathlib import Path

import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, label, map_coordinates

PHOTOS = Path(__file__).resolve().parents[1] / "public/photos/full"
# Same four corners as pomone-score.py. Order clockwise from top left.
SCANS = {
    "A47152S": [(940, 741), (1503, 709), (1498, 1190), (940, 1197)],
    "A47153S": [
        (930.87, 745.29),
        (1494.81, 712.33),
        (1490.40, 1194.23),
        (931.46, 1202.05),
    ],
}
RENDER = [(76.19, 70.40), (1215.51, 10.03), (1215.34, 980.38), (76.44, 1002.75)]
# Chart centimetres. The lower cup is a subset of the jamb.
REGIONS = {
    "jamb": (478, 285, 531, 390),
    "lower cup": (490, 362, 525, 389),
    "upper hook": (480, 210, 520, 258),
    "left control": (420, 180, 453, 225),
}


def chart(path, corners, size):
    with Image.open(path) as image:
        if image.size != size:
            raise ValueError(f"{path} expected {size}, got {image.size}")
        gray = np.asarray(image.convert("L"), float)
    rows = []
    for (x, y), (u, v) in zip([(0, 0), (534, 0), (534, 435), (0, 435)], corners):
        rows.extend(
            [[x, y, 1, 0, 0, 0, -x * u, -y * u], [0, 0, 0, x, y, 1, -x * v, -y * v]]
        )
    a, b, c, d, e, f, g, h = np.linalg.solve(rows, np.ravel(corners))

    def sample(y, x):
        w = g * x + h * y + 1
        return map_coordinates(
            gray, [(d * x + e * y + f) / w, (a * x + b * y + c) / w], order=3
        )

    # The render cuts the foot off. Keep only the common field before blurring.
    field = sample(*np.mgrid[:400, :534])
    return field, sample


def glint(sample, x, y):
    # 0.1 cm interpolation, four-connected area at three contrast fractions.
    dy, dx = np.mgrid[-60:60, -60:60] / 10
    patch = sample(y + dy, x + dx)
    lo, hi = np.percentile(patch, [20, 99])
    areas = []
    for fraction in (0.4, 0.5, 0.6):
        ids, _ = label(patch > lo + fraction * (hi - lo))
        seed = ids[60, 60]
        areas.append(np.count_nonzero(ids == seed) / 100 if seed else 0)
    return " / ".join(f"{area:.1f}" for area in areas)


def main():
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("captures", nargs="*", type=Path)
    args = parser.parse_args()
    fields = []
    for plate, corners in SCANS.items():
        field, sample = chart(PHOTOS / f"{plate}.jpg", corners, (2560, 1900))
        fields.append(field)
        for centre in [(506, 331), (512, 353)]:
            print(plate, centre, "glint cm² at 40/50/60%", glint(sample, *centre))
    for i, path in enumerate(args.captures, 1):
        print(f"#{i} {path}")
        fields.append(chart(path, RENDER, (1280, 950))[0])

    print("region        sigma   scan pair    each capture vs 52 / 53")
    for sigma in (1.1, 2.5, 4):
        bands = [
            gaussian_filter(im, sigma) - gaussian_filter(im, 3 * sigma) for im in fields
        ]
        for name, (x, y, X, Y) in REGIONS.items():
            data = np.stack([band[y:Y, x:X].ravel() for band in bands])
            data -= data.mean(axis=1, keepdims=True)
            norm = np.linalg.norm(data, axis=1, keepdims=True)
            # Flat captures have no signed shape evidence.
            unit = np.divide(data, norm, out=np.zeros_like(data), where=norm > 1e-9)
            scores = unit @ unit[:2].T
            cells = [f"{a:+.3f}/{b:+.3f}" for a, b in scores[2:]]
            print(
                f"{name:13} {sigma:4.1f}    {scores[1, 0]:+.3f}      ", "  ".join(cells)
            )


if __name__ == "__main__":
    main()
