"""Compare native Pomone eastern stair marks in one or more raw wall crops."""

import argparse
from PIL import Image
import numpy as np
from scipy.ndimage import gaussian_filter, map_coordinates


def sample(path, dx, dy):
    with Image.open(path) as im:
        if im.size != ((1860, 1000) if dx == -380 else (2560, 1900)):
            raise ValueError(f"Unexpected size for {path}")
        a = np.array(
            im.crop((1820 + dx, 889 + dy, 1950 + dx, 1473 + dy)).convert("L"), float
        )
    bp = gaussian_filter(a, 0.86) - gaussian_filter(a, 6)
    # Sample a single profile through all fourteen marks at half-pitch.
    t = np.arange(27) / 26
    v = map_coordinates(bp, [1108 + 117 * t - 889, 1882 + 32 * t - 1820], order=1)
    tooth = []
    for top in (998, 1392):
        k = top - 889
        tooth.append(int(top + bp[k : k + 35, 1887 - 1820].argmin()))
    return bp.clip(-18, 18), tooth, v


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("raw", nargs="+")
    args = ap.parse_args()
    data = [
        sample("public/photos/full/A47152S.jpg", 0, 0),
        sample("research/photographs/full/A47153S.jpg", -7, 4),
    ]
    for f in args.raw:
        data.append(sample(f, -380, -505))
    for name, (bp, teeth, v) in zip(["52", "53", *args.raw], data):
        troughs = v[::2]
        peaks = v[1::2]
        print(
            name,
            "teeth",
            teeth,
            "14 marks",
            round(troughs.mean(), 2),
            "13 intervals",
            round(peaks.mean(), 2),
            "separated",
            np.count_nonzero(peaks > np.maximum(troughs[:-1], troughs[1:])),
        )
    regions = {
        "interior": (1844, 965, 1914, 1440),
        "rise": (1843, 959, 1930, 1044),
        "shell": (1844, 1045, 1933, 1118),
        "chain": (1844, 1118, 1933, 1228),
        "fall": (1844, 1228, 1933, 1330),
        "foot": (1844, 1330, 1933, 1445),
        "old fan": (1847, 1088, 1871, 1126),
    }
    for key, (x, y, X, Y) in regions.items():
        p = np.stack(
            [b[y - 889 : Y - 889, x - 1820 : X - 1820].ravel() for b, _, _ in data]
        )
        print(
            key,
            "r to 52 and 53",
            np.corrcoef(p)[2:, :2].round(3).tolist(),
            "SD",
            p.std(1).round(2),
        )
