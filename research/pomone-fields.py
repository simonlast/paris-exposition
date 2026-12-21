"""Compare small painted marks and the open gate in the two October scans and native walls crop.

Run from the checkout root with one or more A47152S-walls.png paths from
tools/compare.mjs --raw. These selected details informed the drawing.
They test reproduction at one camera, not generalization or relief.
"""

import argparse
from pathlib import Path

import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter

# Native A47152S coordinates x, y, width, height. No per-mark registration.
FIELDS = {
    "high dots": (806, 759, 57, 45),
    "fan": (733, 1105, 50, 27),
    "rays": (716, 1102, 35, 39),
    "angle": (770, 1101, 33, 33),
    "base": (726, 1234, 69, 48),
    "foot": (720, 1319, 74, 95),
    "return": (820, 1020, 69, 81),
    "descent": (845, 1104, 35, 46),
    "cheek": (804, 1195, 14, 227),
    "west curl": (597, 1260, 60, 60),
    "east curl": (1760, 1246, 42, 60),
    "west core": (609, 1286, 25, 25),
    "east core": (1776, 1269, 29, 27),
    "east post": (1756, 1265, 61, 46),
    "stile": (828, 1210, 19, 240),
    "shoulder": (845, 1198, 67, 115),
    "stems": (843, 1318, 26, 131),
    "drops": (889, 1330, 43, 115),
}


def measure(path, size, dx, dy):
    with Image.open(path) as image:
        if image.size != size:
            raise ValueError(f"{path} expected {size}, got {image.size}")
        # Keep 20 px around each side for the broad Gaussian.
        values = np.asarray(
            image.crop((570 + dx, 730 + dy, 1840 + dx, 1480 + dy)).convert("L"),
            dtype=float,
        )
    band = gaussian_filter(values, 1.4) - gaussian_filter(values, 5)
    patches = {}
    for name, (x, y, w, h) in FIELDS.items():
        u, v = x - 570, y - 730
        patch = band[v : v + h, u : u + w]
        patches[name] = patch - patch.mean()
    return patches


def corr(a, b):
    denom = a.std() * b.std()
    return (a * b).mean() / denom if denom else float("nan")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("renders", nargs="+", type=Path)
    args = parser.parse_args()
    photos = Path("public/photos/full")
    a = measure(photos / "A47152S.jpg", (2560, 1900), 0, 0)
    b = measure(photos / "A47153S.jpg", (2560, 1900), -9, 5)
    for path in args.renders:
        print(path)
        m = measure(path, (1860, 1000), -380, -505)
        print("field      scans   vs52   vs53  joint     RMS 52 / 53 / sim")
        for name in FIELDS:
            x, y, z = a[name], b[name], m[name]
            # Equal weight even if one exposure has higher contrast.
            mean = x / x.std() + y / y.std()
            print(
                f"{name:9} {corr(x,y):+.2f}  {corr(x,z):+.2f}  {corr(y,z):+.2f}"
                f"  {corr(z,mean):+.2f}     {x.std():.2f} / {y.std():.2f} / {z.std():.2f}"
            )


if __name__ == "__main__":
    main()
