"""Measure the stair cap profile in native image coordinates.
From the root pass any number of raw A47152S-walls.png captures.
"""

import sys
from pathlib import Path

import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter1d

# Measured top and bottom edges at first exposure for three frontal
# windows on each side. V6 data predict only a local search interval.
bands = [
    (593, 930, 946, 930, 947),
    (632, 815, 831, 815, 832),
    (668, 707, 722, 708, 725),
    (1713, 882, 900, 886, 905),
    (1718, 758, 776, 763, 782),
    (1723, 642, 660, 650, 668),
]


def run(path, second=False, render=False):
    with Image.open(path) as frame:
        if frame.size != ((1860, 1000) if render else (2560, 1900)):
            raise ValueError(f"wrong image extent for {path}")
        image = np.asarray(frame.convert("L"), float)
    print(path)
    print(" x    upper   relief  end  shade   step   falling edge")
    for x, top, foot, a, b in bands:
        if render:
            top, foot = a, b
        dx, dy = (
            (-380, -505)
            if render
            else ((-9, 6) if x < 1000 else (-7, 4))
            if second
            else (0, 0)
        )
        col = image[:, x + dx - 12 : x + dx + 13].mean(axis=1)
        dv = gaussian_filter1d(col, 1.05, order=1)
        edge = foot - 4 + int(dv[foot + dy - 4 : foot + dy + 4].argmin())
        m = np.linspace(top + dy, foot + dy, 101)
        profile = np.interp(m, np.arange(len(col)), col)
        a = np.mean(profile[17:34])
        mid = np.mean(profile[54:73])
        low = np.mean(profile[82:89])
        deep = col[edge + dy + 1 : edge + dy + 7].min()
        print(
            f"{x:4} {a:6.1f} {mid:6.1f} {low:6.1f} {deep:6.1f} {mid - (a + low) * 0.5:+6.1f} {edge:5}"
        )


run(Path("public/photos/full/A47152S.jpg"))
run(Path("research/photographs/full/A47153S.jpg"), True)
for path in sys.argv[1:]:
    run(Path(path), render=True)
