"""Compare the six L’Acropole transom paintings to their source at native size.

Supply a 1520×2048 frame or its exact 1100×370 crop at (225,735).
This checks image fidelity only. The same photograph supplied the artwork.
"""

from pathlib import Path
import argparse
from PIL import Image
import numpy as np
from scipy.ndimage import gaussian_filter as g

# Native A47195. Exclude the metalwork and each opaque rebate.
boxes = [(293, 392), (469, 589), (654, 728), (785, 872), (946, 1070), (1140, 1231)]


def measure(src, shot):
    def band(a):
        return g(a, 1.15) - g(a, 5.0)

    f, t = map(band, (src, shot))

    def correlation(a, b):
        a = a - a.mean()
        b = b - b.mean()
        return (a * b).sum() / np.sqrt((a * a).sum() * (b * b).sum())

    rows = []
    for x1, x2 in boxes:
        x1 -= 225
        x2 -= 225
        y, z = 855 - 735, 1008 - 735
        sl = np.s_[y:z, x1:x2]
        a = f[sl]
        corr, dx, dy = max(
            (correlation(a, t[y + j : z + j, x1 + i : x2 + i]), i, j)
            for i in range(-13, 14)
            for j in range(-13, 14)
        )
        rows.append(
            (
                correlation(a, t[sl]),
                corr,
                dx,
                dy,
                np.hypot(dx, dy),
                shot[sl].mean(),
                shot[sl].std(),
                t[sl].std(),
            )
        )
    return np.array(rows)


def read(path):
    with Image.open(path) as image:
        if image.size == (1520, 2048):
            image = image.crop((225, 735, 1325, 1105))
        if image.size != (1100, 370):
            raise ValueError(f"Unexpected size {image.size} in {path}")
        return np.asarray(image.convert("L"), float)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("frames", type=Path, nargs="+")
    args = parser.parse_args()
    ref = Path(__file__).resolve().parents[1] / "public/photos/full/A47195.jpg"
    src = read(ref)
    for path in [ref, *args.frames]:
        rows = measure(src, read(path))
        print(path.name, "  r    best-r  dx    dy    shift   mean    SD   band-SD")
        for i, row in enumerate(rows):
            print(i + 1, row.round(3))
        print("mean", rows.mean(0).round(3))
