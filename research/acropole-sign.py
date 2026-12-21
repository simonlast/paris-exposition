"""Measure dark stroke IoU on the fixed A47195-fascia.png raw crop.
From the repo root, pass one or more files. This removes relative roll
and height for the word, so it cannot judge camera fit or absolute size.
"""

import sys
from pathlib import Path
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, map_coordinates


# A47195, native 1520 × 2048. X values relative to the 218,640 crop.
# Bands are fixed once for the complete word. No per-glyph registration.
def band(image, photo):
    if image.size != (1090, 182):
        raise ValueError("Expected native A47195-fascia.png crop")
    a = gaussian_filter(np.asarray(image.convert("L"), float), 0.85)
    y, x = np.mgrid[:56, :1090]
    if photo:
        base = 121.9 - 0.022 * x - 0.000008 * (x - 500) ** 2
        top = 66.2 - 0.024 * x
    else:
        base = 116.5 - 0.0047 * x
        top = 56.5 - 0.0044 * x
    return map_coordinates(a, [top + (base - top) * (y + 0.5) / 56, x], order=1)


def score(src, sim):
    X = (103, 199, 300, 394, 495, 594, 695, 792, 895, 994)

    # Only sample strokes below the continuous shadow line. Exclude
    # the top nine rows and the last row where the ledge touches the ink.
    def iou(a, b):
        return (a & b).sum() / (a | b).sum()

    for t in (105, 115, 125):
        ref = src[9:-1] < t
        test = sim[9:-1] < t
        values = [iou(ref[:, i:j], test[:, i:j]) for i, j in zip(X, X[1:])]
        print(
            t,
            " ".join(f"{v * 100:.1f}" for v in values),
            f"{100 * np.mean(values):.1f}",
        )


if __name__ == "__main__":
    src = Image.open("public/photos/full/A47195.jpg").crop((218, 640, 1308, 822))
    for f in sys.argv[1:]:
        print(f, "threshold L A C R O P O L E mean (%)", sep="\n")
        score(band(src, True), band(Image.open(f), False))
