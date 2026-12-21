"""Compare local brightnesses across fixed whole-pavilion pairs."""

import sys

import numpy as np
from PIL import Image
from scipy.ndimage import map_coordinates

paths = sys.argv[1:]


def render(dir):
    q = np.asarray(Image.open(dir + "/A45587S.png").convert("L"), float)
    assert q.shape == (785, 2060)
    return q[25:, 1036:]


a0, b0 = [
    Image.open("public/photos/full/A4558" + n + "S.jpg").convert("L")
    for n in ["7", "8"]
]
a0 = np.asarray(a0.resize((1024, 760)), float)
y, x = np.indices((760, 1024))
x = x * 2.5
y = y * 2.5
b0 = map_coordinates(
    np.asarray(b0, float),
    [
        y - 4.7172 - 0.0026891 * x - 0.0001429 * y,
        x + 10.7916 + 0.0004684 * x + 0.0021078 * y,
    ],
    order=1,
)
im = np.array([a0, b0, *map(render, paths)])


def med(box):
    x, y, r, b = (round(k * 0.4) for k in box)
    return np.median(im[:, y:b, x:r], axis=(1, 2))


p = {
    "front light": (947, 1110, 980, 1280),
    "front shade": (1050, 1160, 1080, 1280),
    "salon shade": (1150, 1100, 1260, 1300),
    "return shade": (275, 960, 386, 1320),
    "central": (708, 1050, 812, 1210),
    "upper lit": (944, 643, 1040, 855),
    "upper shade": (1186, 740, 1237, 817),
    "upper chest": (716, 592, 825, 866),
    "urn1": (1360, 1403, 1403, 1480),
    "urn2": (1571, 1400, 1652, 1480),
    "urnDark": (2154, 1400, 2168, 1480),
    "scrolls": (1870, 980, 2290, 1114),
    "rear": (1800, 1205, 1922, 1380),
    "floor": (850, 1727, 1490, 1810),
    "sky": (1650, 200, 2050, 535),
}
print("87 88", paths)
for name, q0 in p.items():
    print(name, np.rint(med(q0)).astype(int))
