"""October transmission controls. Run from the checkout root, with raw
A47152S-walls.png captures as positional arguments. Uses the existing light
projection helper. All image coordinates are native A47152S columns/rows.
"""

import json
import subprocess
import sys
from pathlib import Path

import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter1d

eye, origin, dx, dy = np.asarray(
    json.loads(
        subprocess.check_output(["node", "research/pomone-passage.mjs"], text=True)
    )
)
y, x = np.mgrid[740:892, 950:1490]
ray = origin + dx * x[..., None] + dy * y[..., None]


def cross(n, w):
    fac = (w - n @ eye) / (ray @ np.array(n))
    return np.moveaxis(eye + fac[..., None] * ray, 2, 0)


def broad(depth, low):
    a, h, _ = cross([0, 0, -1], depth)
    return (abs(a) < 2.209) & (h >= low) & (h < 11.51)


def corner(depth):
    a, h, b = cross([-1, 0, -1], depth)
    return (abs(a - b) < 0.759 * np.sqrt(2)) & (h >= 10.15) & (h < 11.51)


u = cross([0, 0, -1], 5.034)[0]
bar = abs(abs(u) - 0.725) < 0.0225 + 0.0345 * abs(ray[..., 0] / ray[..., 2])
wide = broad(4.98, 10.26) & broad(5.237, 10.15) & ~bar
cut = corner(8.25 * 4.98 / 5.30) & corner(8.25 - 0.063 * np.sqrt(2))
field = wide | cut
broad_inside = (x >= 1290) & (x < 1320) & (y >= 796) & (y < 813)
under = (x >= 1290) & (x < 1320) & (y >= 827) & (y < 842)
upper = (x >= 1420) & (x < 1438) & (y >= 790) & (y < 805)
left = (x >= 1100) & (x < 1140) & (y >= 749) & (y < 795)
wall = (x >= 1176) & (x < 1202) & (y >= 773) & (y < 820)
probes = (broad_inside, under, upper, left, wall)
base = cross([0, 0, -1], 4.98)[1]
step = [1270, 1280, 1290, 1300, 1310, 1320, 1330, 1420, 1430]
print(
    "Native mid-values · wide, under, right, corner, pier. Then aperture r, paired photo r, estimated edge height at Z -4.98 and signed drop."
)
photos = []
paths = [
    (Path("public/photos/full/A47152S.jpg"), 0, 0),
    (Path("research/photographs/full/A47153S.jpg"), -8, 4),
]
for f, u0, v0 in paths + [(Path(f), -380, -505) for f in sys.argv[1:]]:
    with Image.open(f) as pic:
        expected = (1860, 1000) if u0 == -380 else (2560, 1900)
        if pic.size != expected:
            raise ValueError(f"{f}: require {expected}")
        image = np.asarray(pic.convert("L"), float)[y + v0, x + u0]
    if u0 != -380:
        photos.append(image)
    corr = lambda a, image=image: np.corrcoef(image.ravel(), a.ravel())[0, 1]
    readings = np.array([np.median(image[s]) for s in probes])
    edges = []
    for a in step:
        strip = image[:, a - 950 : a - 940].mean(axis=1)
        diff = gaussian_filter1d(strip, 1.65, order=1)
        j = np.argmin(diff[65:98]) + 65
        edges.append(base[j, a + 5 - 950])
    print(
        f.name if u0 != -380 else f.parent.name,
        readings,
        round(corr(field), 3),
        [round(float(corr(s)), 3) for s in photos],
        np.round(edges, 2),
        readings[0] - readings[1],
    )
