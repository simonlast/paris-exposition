"""Measure visible contrast on the October plaster. Pass A47152S-walls.png files.

Work in A47152S pixels. Only the second photograph is registered to the first,
by translation on each side. Compare edges in two bands to separate replacing
a motif from merely increasing ink density. Visible area includes any shadow,
print grain and surface texture. Do not interpret it as percentage painted.
"""

from pathlib import Path
import sys
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter

# x, y, right, bottom. The middle strip on the east salon is held out.
fields = {
    "east head": (2005, 1046, 2126, 1145),
    "east middle": (2005, 1185, 2110, 1274),
    "east foot": (2005, 1376, 2139, 1449),
    "upright fan": (1939, 1090, 1991, 1140),
    "upright foot": (1939, 1350, 1991, 1408),
    "west shadow": (804, 1195, 818, 1422),
    "west line": (803, 1217, 815, 1261),
    "west foot": (771, 1355, 800, 1403),
    "high marks": (1002, 630, 1070, 684),
}


def luma(path):
    with Image.open(path) as img:
        return np.asarray(img.convert("L"), float)


def report(paths):
    shots = [luma(Path("public/photos/full") / f"A4715{i}S.jpg") for i in (2, 3)]
    frames = [luma(p) for p in paths]
    assert all(f.shape == (1000, 1860) for f in frames)
    for name, (x, y, r, b) in fields.items():
        dx, dy = (-7, 4) if x > 1500 else (-9, 5)

        def crop(image, u, v):
            return image[y + v - 20 : b + v + 20, x + u - 20 : r + u + 20]

        images = np.stack(
            [
                crop(shots[0], 0, 0),
                crop(shots[1], dx, dy),
                *[crop(m, -380, -505) for m in frames],
            ]
        )

        def band(sigma):
            return (
                gaussian_filter(images, (0, sigma, sigma))
                - gaussian_filter(images, (0, 6, 6))
            )[:, 20:-20, 20:-20]

        corr = np.corrcoef(band(0.86).clip(-18, 18).reshape(len(images), -1))
        area = (np.abs(band(1.6)) > 4).mean(axis=(1, 2)) * 100
        print(
            f"{name:14} 52/53 r {corr[0, 1]:+.3f}  area {area[0]:4.1f} {area[1]:4.1f}"
        )
        for i, path in enumerate(paths, start=2):
            print(
                f"  {path.parent.name:12} r {corr[i, 0]:+.3f} {corr[i, 1]:+.3f}  area {area[i]:4.1f}"
            )

        if name.startswith("west "):
            # Isolate the vertical gate shadow from the actual strokes.
            detail = (
                gaussian_filter(images, (0, 1.4, 1.4))
                - gaussian_filter(images, (0, 5, 5))
            )[:, 20:-20, 20:-20]
            centred = detail - detail.mean(axis=1, keepdims=True)
            matrix = np.corrcoef(centred.reshape(len(images), -1))
            print(
                "  without column means",
                matrix[:2, 1:].round(3).tolist(),
                "SD",
                centred.std(axis=(1, 2)).round(2).tolist(),
            )


if __name__ == "__main__":
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    report([Path(p) for p in sys.argv[1:]])
