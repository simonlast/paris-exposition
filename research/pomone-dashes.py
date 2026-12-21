"""Raw October controls in native A47152S coordinates. Run from the checkout."""

import argparse
from pathlib import Path

import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter

ap = argparse.ArgumentParser(description=__doc__)
ap.add_argument("raw", nargs="+", type=Path)
areas = {
    "dashes": (716, 968, 768, 999),
    "shell": (718, 965, 797, 1009),
    "old fan": (725, 1085, 805, 1145),
    "middle": (766, 857, 815, 902),
}
groups = {
    "dashes": [(721, 987), (733, 984), (746, 980), (759, 977)],
    "between": [(727, 986), (739, 982), (753, 979)],
    "lower arc": [(745, 996), (750, 997), (769, 1009), (788, 1002)],
    "inner rim": [(763, 989), (770, 992), (778, 989)],
    "open": [(767, 981), (769, 984), (771, 985)],
    "pale rise": [(772, 891), (776, 885), (788, 876), (802, 874), (808, 863)],
}


def load(path, offset=(-380, -505)):
    dx, dy = offset
    with Image.open(path) as image:
        if offset == (-380, -505) and image.size != (1860, 1000):
            raise ValueError("Expected an A47152S-walls crop at (380,505)")
        a = np.asarray(
            image.convert("L").crop((650 + dx, 770 + dy, 995 + dx, 1160 + dy)), float
        )
    return gaussian_filter(a, 1.0) - gaussian_filter(a, 7.0)


ref = [
    load(Path(f"public/photos/full/A4715{i}S.jpg"), offset)
    for i, offset in [(2, (0, 0)), (3, (-9, 5))]
]
for path in ap.parse_args().raw:
    print(path)
    band = np.stack([*ref, load(path)])
    for label, (x, y, X, Y) in areas.items():
        v = band[:, y - 770 : Y - 770, x - 650 : X - 650].reshape(3, -1)
        r = np.corrcoef(v)
        print(
            f"{label:10} scans {r[0, 1]:.3f} vs {r[0, 2]:.3f} {r[1, 2]:.3f}, SD",
            v.std(1).round(2),
        )
    for label, points in groups.items():
        w = np.array(
            [
                band[:, y - 771 : y - 768, x - 651 : x - 648].mean(axis=(1, 2))
                for x, y in points
            ]
        )
        print(f"{label:10} signed mean", w.mean(0).round(2))
