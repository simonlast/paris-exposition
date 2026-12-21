import numpy as np
from scipy.optimize import least_squares
from fit import xy

# Coordinates of PDF native scans divided by 1.917/1.927 for legibility.
# SW side as seen across avenue in September.
marks = [
    ([-3.28, 6.34, 9.3], [(730, 301), (617, 240), (377, 270)]),
    ([-9.3, 6.34, 3.5], [(519, 280), (301, 242), (89, 302)]),
    ([-9.3, 6.34, -3.5], [(319, 291), (218, 298), None]),
    ([-3.28, 6.34, -9.3], [(281, 322), None, None]),
    ([-3.28, 8.18, 9.3], [(730, 252), (619, 178), (379, 196)]),
    ([-9.3, 8.18, 3.5], [(519, 228), (301, 181), (89, 231)]),
    ([-9.3, 8.18, -3.5], [(319, 243), (218, 252), None]),
    ([-3.28, 8.18, -9.3], [(281, 283), None, None]),
    ([-3.28, 0, 9.3], [(734, 489), (621, 489), (378, 540)]),
    ([-9.3, 0, 3.5], [(519, 488), (301, 489), None]),
    ([-9.3, 0, -3.5], [(319, 476), (218, 472), None]),
    ([-3.28, 0, -9.3], [(281, 466), None, None]),
    ([-2.47, 8.5, 9.24], [(750, 250), (635, 168), (412, 183)]),
    ([3.14, 8.5, 9.24], [None, (718, 211), (622, 202)]),
    ([-0.7, 3.894, 10.0], [None, (695, 341), (498, 374)]),
    ([1.3, 3.894, 10.0], [None, (721, 345), (579, 380)]),
    ([4.15, 5.635, 10.0], [None, (756, 304), (686, 309)]),
    ([9.17, 5.635, 4.98], [None, None, (748, 343)]),
]


def fit(i):
    w = [1000, 1000, 960][i]
    ht = [1419 / 1.917, 1436 / 1.927, 712.5][i]

    def point(c, x):
        q = xy(c, x)
        return [w / 2, ht / 2] + (q - [1280, 950]) * ht / 1900

    def cost(c, show=False):
        residual = []
        for j, (p, t) in enumerate(marks):
            if t[i] is None:
                continue
            q = point(c, p)
            if show:
                print(j, p, t[i], (q - t[i]).round(1))
            residual.extend((q - t[i]) / (4 if j < 8 else 10))
        return np.r_[residual, (c[1] - 1.6) / 0.20, c[4] / 0.55, (c[5] - 31) / 7]

    c = least_squares(
        cost,
        [
            [-35, 1.6, 17, 62, 0, 32, 0.1],
            [-28, 1.6, 27, 42, 0, 32, 0.1],
            [-19, 1.6, 29, 29, 0, 34, 0.12],
        ][i],
        loss="soft_l1",
    ).x
    print("camera", c)
    cost(c, True)
    for p in [
        [-4.3, 13.1, -2.6],
        [-4.3, 13.1, 2.6],
        [-4.3, 2.82, -1.76],
        [-4.3, 2.82, 1.76],
        [-10.25, 0, 0],
        [-4.0, 1.1, 4.0],
        [-4.0, 4.0, 4.0],
    ]:
        print(p, np.round(point(c, p), 1))
    print("global", c + [40.9, 0, 228.89, 0, 0, 0, 0])
    return c


if __name__ == "__main__":
    for i in range(3):
        pose = fit(i)
    print("A47095, near end of stair, top and foot (960 px)")
    for point in [[48.14, 0.8, 235.8], [48.14, 0, 237.3]]:
        print(point, (xy(pose, np.subtract(point, [40.9, 0, 228.89])) * 0.375).round(1))
