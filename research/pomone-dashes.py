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


# East has different scan registration from the west, including a small
# vertical offset between tiers. Keep the larger reveal control alongside
# the inside of the painted area to expose errors at the foot of the panel.
def east(path, upper):
    from scipy.ndimage import shift

    if upper:
        box = (1813, 635, 1973, 920)
        sigma = (1.05, 5.4)
        second = (-7, 3)
        fields = {
            "high ink": (1850, 688, 1924, 728),
            "high face": (1840, 686, 1920, 767),
        }
    else:
        box = (1835, 792, 1935, 886)
        sigma = (0.86, 6)
        second = (-7, 4)
        fields = {
            "east": (1848, 810, 1929, 874),
            "east eye": (1850, 824, 1889, 872),
        }

    def sample(file, dx, dy):
        with Image.open(file) as image:
            x, y, right, bottom = box
            patch = image.crop((x + dx, y + dy, right + dx, bottom + dy))
            gray = np.asarray(patch.convert("L"), float)
        band = gaussian_filter(gray, sigma[0]) - gaussian_filter(gray, sigma[1])
        return band if upper else np.clip(band, -18, 18)

    a = sample("public/photos/full/A47152S.jpg", 0, 0)
    b = sample("research/photographs/full/A47153S.jpg", *second)
    if upper:
        b = shift(b, (-0.25, 0))
    band = np.stack([a, b, sample(path, -380, -505)])
    report(band, fields, box[0], box[1])
    if upper:
        controls = [
            (1855, 691),
            (1857, 695),
            (1860, 702),
            (1861, 706),
            (1863, 712),
            (1865, 718),
            (1876, 713),
            (1881, 700),
            (1904, 706),
            (1907, 706),
            (1894, 719),
            (1901, 717),
        ]
        dark = np.array([band[:, y - box[1], x - box[0]] < 0 for x, y in controls])
        print("high dark picks", dark.sum(axis=0), "of", len(controls))


def report(band, fields, left, top):
    for label, (x, y, right, bottom) in fields.items():
        v = band[:, y - top : bottom - top, x - left : right - left].reshape(3, -1)
        r = np.corrcoef(v)
        print(
            f"{label:10} scans {r[0, 1]:.3f} vs {r[0, 2]:.3f} {r[1, 2]:.3f}, SD",
            v.std(1).round(2),
        )


ref = [
    load(Path(f"public/photos/full/A4715{i}S.jpg"), offset)
    for i, offset in [(2, (0, 0)), (3, (-9, 5))]
]
for path in ap.parse_args().raw:
    print(path)
    band = np.stack([*ref, load(path)])
    report(band, areas, 650, 770)
    east(path, upper=False)
    east(path, upper=True)
    for label, points in groups.items():
        w = np.array(
            [
                band[:, y - 771 : y - 768, x - 651 : x - 648].mean(axis=(1, 2))
                for x, y in points
            ]
        )
        print(f"{label:10} signed mean", w.mean(0).round(2))
