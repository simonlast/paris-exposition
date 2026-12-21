"""Compare photographic extent of repeated fields. Run in repository root.

Given nominal bands through four repetitions in native photographs,
allow small horizontal shifts at both edges, a vertical shift and a
slope correction. Sample fixed public image points. The penalized
objective discourages sampling beyond the original A47195 panel.
This is a registration check, not a test of exact historic dimensions.
"""

from pathlib import Path
import numpy as np
from PIL import Image
from scipy.ndimage import map_coordinates, gaussian_filter as blur
from scipy.optimize import differential_evolution

DIR = Path("public/photos/full")
with Image.open(DIR / "A47195.jpg") as plate:
    template = np.asarray(plate.crop((0, 0, 1520, 700)).convert("L"), float)


def test(file, l, r, y0, y1, rows, nominal):
    yy, xx = np.mgrid[0:rows:3, 0 : r - l : 3]
    yy = (yy + y0 + (y1 - y0) * xx / (r - l)).round().astype(int)
    xx = xx + l
    X, Y = xx.min() - 30, yy.min() - 30
    with Image.open(DIR / f"{file}.jpg") as image:
        local = np.asarray(
            image.crop((X, Y, xx.max() + 31, yy.max() + 31)).convert("L"), float
        )
    filtered = blur(local, 1.1) - blur(local, 3.5)
    data = filtered[yy - Y, xx - X]
    data = (data - data.mean()) / data.std()
    ratio = 770 / (r - l)
    ref = blur(template, ratio * 0.9) - blur(template, ratio * 3.5)
    print(
        file,
        l,
        "full template height, similarity, raw correlation, first/last chart fraction",
    )
    for factor in [0.59, 0.72, 0.85, 0.93, 1, 1.08]:
        height = factor * nominal

        def cost(params, summary=False):
            dx, x1, y, slope = params
            u = (xx - l - dx) / ((r - l) + x1 - dx)
            v = (yy - y0 - u * slope - y) / height
            b = map_coordinates(ref, [94 - 17 * u + 483 * v, 373 + 769 * u], order=1)
            corr = np.mean(data * b) / b.std()
            outside = np.mean((u < 0) | (u > 1) | (v < 0) | (v > 1))
            if summary:
                return corr, v[0].mean(), v[-1].mean()
            return -corr + outside * 0.6

        result = differential_evolution(
            cost,
            [(-8, 8), (-8, 8), (-height * 0.43, 7), (y1 - y0 - 12, y1 - y0 + 12)],
            tol=0.001,
            popsize=6,
            maxiter=28,
            seed=5,
        )
        print(round(height), *np.round([-result.fun, *cost(result.x, True)], 3))


test("A45530", 253, 381, 1233, 1238, 63, 122)
test("A47154", 1250, 1413, 837, 807, 165, 224)
test("A47154", 1038, 1164, 891, 866, 139, 196)
test("751", 4880, 5050, 2255, 2239, 113, 235)
