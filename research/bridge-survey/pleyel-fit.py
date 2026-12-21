"""Sensitivity of the Maciet camera to focal-length priors.

Use the points at the window, long axis toward image right. These
unrestricted horizontal shifts are a depth sensitivity check. The
shipped partial camera uses a centred horizontal axis. Its reproduction
check is in tests/pleyelDisplay.test.mjs.
"""

from scipy.optimize import least_squares
from scipy.spatial.transform import Rotation
import numpy as np

scale = 5.1 / 5.75
P = np.array(
    [(x * scale, y, 0.01) for x in (-1.802, 0.834, 1.802) for y in (3.41, 2.44, 0.4145)]
)
Q = np.array(
    [
        (193, 1103),
        (190, 1561),
        (177, 2625),
        (1370, 1000),
        (1367, 1524),
        (1344, 2734),
        (1841, 959),
        (1831, 1503),
        (1801, 2778),
    ]
)


def transform(q):
    f, cx, cy, rx, ry, rz, u, v, d = q
    mat = Rotation.from_euler("xyz", [rx, ry, rz]).as_matrix()
    eye = np.array([u, v, d])
    return f, cx, cy, mat, eye


def project(q, p=P):
    f, cx, cy, m, eye = transform(q)
    r = (p - eye) @ m.T
    return -f * r[..., :2] / r[..., 2, None] * [1, -1] + [cx, cy]


def ray(q, x, y):
    f, cx, cy, m, eye = transform(q)
    return eye, np.array([(x - cx) / f, (cy - y) / f, -1]) @ m


def fit(f0):
    def error(q):
        f, cx, cy, _, _, _, _, v, d = q
        return np.r_[
            ((project(q) - Q) / 4).ravel(),
            (cx - 1000) / 100,
            (cy - 1525) / 450,
            (v - 1.75) / 0.25,
            (f - f0) / 125,
        ]

    return least_squares(error, [f0, 1000, 1525, 0, -0.32, 0, 1.5, 1.81, f0 / 500]).x


if __name__ == "__main__":
    for f0 in [2050, 2850, 3700, 4350]:
        q = fit(f0)
        print("camera", np.round(q, 3), np.mean((project(q) - Q) ** 2) ** 0.5)
        for h in [0.405, 0.43]:
            for xy in [
                (797, 2661),
                (289, 2588),
                (1005, 2581),
                (846, 2680),
                (1043, 2688),
            ]:
                eye, r = ray(q, *xy)
                p = eye + (h - eye[1]) * r / r[1]
                print(xy, p.round(2), np.round((p[0] / scale), 3))
