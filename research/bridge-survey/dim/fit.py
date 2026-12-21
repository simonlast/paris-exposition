"""Exploratory lens for Agence Rol 100313, BnF Gallica. See README.md."""

import sys
from pathlib import Path

import numpy as np
from scipy.optimize import least_squares

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from optics import project, rays

S = (8461, 6108)


# SE lower pylon shelf, square in the skew frame.
def corner(u, v):
    a = -np.arctan(0.106)
    return [
        24.18 + u * np.cos(a) + v * np.sin(a),
        4.34,
        65.581 + v * np.cos(a) - u * np.sin(a),
    ]


rt = 0.74 * 1.31 / np.sqrt(2)

# Three pylon corners, big and side lanterns, opposite NE base of
# the gilded figure, and the four avenue crests estimated via Rol 750.
real = np.array(
    [
        corner(-2.69, -2.69),
        corner(-2.69, 2.69),
        corner(2.69, 2.69),
        [22.419, 7.875 * 0.74 + 0.211, 54.344],
        [22.419 - rt, 6.74 * 0.74 + 0.211, 54.344 - rt],
        [22.419 + rt, 6.74 * 0.74 + 0.211, 54.344 + rt],
        [24.211, 18.89, -70.762],
        [8.5, 10.13, 7.75],
        [8.5, 9.22, 18.25],
        [8.5, 8.47, 28.56],
        [8.5, 7.51, 39.0],
    ]
)
im = np.array(
    [
        [6570, 1946],
        [7395, 1896],
        [8274, 1905],
        [5785, 1760],
        [5626, 1913],
        [5948, 1913],
        [2332, 1570],
        [2224, 1650],
        [2407, 1640],
        [2634, 1621],
        [2923, 1624],
    ]
)


def fit(k=1):
    """Vary confidence in the 750 crests. Residuals use approximate picking
    and construction errors, with weak height, roll, pitch and shift priors."""

    def errs(q):
        e = (project(q, real, S) - im) / np.array(
            [
                [30, 35],
                [30, 35],
                [30, 35],
                [16, 20],
                [24, 25],
                [24, 25],
                [30, 32],
                *[[22 / k, 24 / k]] * 4,
            ]
        )
        return np.r_[e.ravel(), (q[1] - 1.56) / 0.31, q[5] / 3, q[4] / 4, q[7] / 0.08]

    p = [-12, 1.6, 108, 24, -3, 1, 35, 0]
    return least_squares(errs, p, x_scale="jac", loss="soft_l1").x


def cross(p, u, z):
    d = rays(p, np.array(u), S)
    return p[:3] + d * ((z - p[2]) / d[:, 2])[:, None]


# Frame, stile, DIM, sweep tips and central low point. None enter the pose.
front_marks = np.array(
    [
        [3981, 2080],
        [4841, 2124],
        [4616, 2112],
        [4224, 2167],
        [4378, 2171],
        [4300, 2136],
        [4300, 2201],
        [3962, 1710],
        [4490, 1832],
        [4920, 1760],
    ]
)
