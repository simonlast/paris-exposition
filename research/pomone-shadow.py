"""Fit and validate June shadows in A45587S native coordinates.

Run at repository root. Supply folders of A45587S-salons.png from compare --raw.
Optional --prediction is the JSON output of pomone-casters.mjs, restricted to opaque walls.
"""

import argparse
import json
from pathlib import Path

import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, map_coordinates

arg = argparse.ArgumentParser(description=__doc__)
arg.add_argument("crops", nargs="+", type=Path)
arg.add_argument("--prediction", type=Path)
args = arg.parse_args()


def read(path):
    return np.asarray(Image.open(path).convert("L"), float)


def crop(folder):
    v = read(folder / "A45587S-salons.png")
    assert v.shape == (865, 1293)
    return v


x0, y0 = 85, 525
y, x = np.indices((865, 1293))
y += y0
x += x0
# Same 14-patch affine registration as research/pomone-salons.py.
a = read("public/photos/full/A45587S.jpg")[y, x]
b = map_coordinates(
    read("research/photographs/full/A45588S.jpg"),
    [
        y - 4.7172 - 0.0026891 * x - 0.0001429 * y,
        x + 10.7916 + 0.0004684 * x + 0.0021078 * y,
    ],
    order=1,
)
images = np.stack([a, b, *map(crop, args.crops)])
blurred = gaussian_filter(images, (0, 7, 4))
rows = [980, 1020, 1060, 1100, 1140, 1180, 1220, 1260, 1300, 1330]
print("Columns: 87, 88,", *[p.name for p in args.crops])


def series(arr):
    return " ".join(f"{n:6.2f}" for n in arr)


for name, x1, x2 in [("right", 944, 1082), ("left", 474, 605)]:
    # Strongest falling transition. A selected x can be a geometric corner,
    # scratch or paint fluctuation if the broad shadow is absent.
    t = blurred[:, np.array(rows) - y0, x1 - x0 : x2 - x0]
    d = t[:, :, :-1] - t[:, :, 1:]
    e = d.argmax(axis=-1) + x1 + 1
    print(name, "positions")
    for y, v in zip(rows, e.T, strict=True):
        print(y, *v)
    print("median gradient", series(np.median(d.max(axis=-1), axis=-1)))
    for label, ref in zip(["87", "88"], e[:2], strict=True):
        diff = abs(e - ref)
        print("mean abs error vs", label, series(diff.mean(axis=1)))
        print("median abs error vs", label, series(np.median(diff, axis=1)))
    if args.prediction:
        data = [
            line for line in json.loads(args.prediction.read_text()) if line[0] == name
        ]
        assert rows == [line[1] for line in data]
        hours = [a[0] for a in data[0][2]]
        q = np.array([[sample[1] for sample in line[2]] for line in data], float).T
        print("CPU opaque edge by trial hour UTC", series(hours))
        for label, ref in zip(["87", "88"], e[:2], strict=True):
            print("median abs error vs", label, series(np.median(abs(q - ref), axis=1)))
for label, x1, x2 in [
    ("left", 470, 565),
    ("right", 956, 1070),
    ("across corner", 963, 1150),
]:
    lit, shaded = [
        np.median(
            images[:, 1110 - y0 : 1280 - y0, x - x0 - 12 : x - x0 + 12], axis=(1, 2)
        )
        for x in (x1, x2)
    ]
    print(
        label,
        "lit",
        series(lit),
        "shaded",
        series(shaded),
        "ratio",
        series(shaded / lit),
    )

# Independent line vote against the vertical crease. Allow the maximum
# to be vertical, as it is on the earlier 11 UTC reconstruction.
print("Right wall, strongest coherent falling line over y980–1330")
for name, img in zip(["87", "88", *[p.name for p in args.crops]], images, strict=True):
    d = -np.diff(gaussian_filter(img, (4, 3)), axis=1)
    slopes = np.arange(-0.52, 0.021, 0.005)
    starts = np.arange(948, 1096)
    ys = np.arange(980, 1331, 4)
    votes = np.zeros((len(slopes), len(starts)))
    for row in ys:
        xx = starts[None, :] + slopes[:, None] * (row - 1155)
        votes += np.interp(xx - x0 - 0.5, np.arange(d.shape[1]), d[row - y0])
    i, j = np.unravel_index(np.argmax(votes), votes.shape)
    print(
        name,
        "x at y1155",
        starts[j],
        "dx/dy",
        round(slopes[i], 3),
        "mean gradient",
        round(votes[i, j] / len(ys), 2),
    )
