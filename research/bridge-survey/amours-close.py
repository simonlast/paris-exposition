"""A47104S, close Amours view. From root: python research/bridge-survey/amours-close.py."""

import sys
from pathlib import Path

import numpy as np
from scipy.optimize import least_squares

sys.path.insert(0, str(Path("research/bridge-survey").resolve()))
from optics import project

size = (2560, 1900)
# Upper lamp centres counting from the left mask. The first lies under
# the margin. The centre cartouche interrupts the regular sequence.
observed = np.array(
    [
        [179, 512],
        [294, 500],
        [414, 486],
        [549, 474],
        [688, 463],
        [833, 451],
        [1085, 432],
        [1266, 421],
        [1466, 410],
        [1676, 400],
        [1910, 389],
        [2168, 378],
        [2448, 366],
    ],
    float,
)
# Highest visible point of each opening, not the projection of its
# physical apex. The first is broad and the rightmost lies beside a hose.
arcs = np.array(
    [
        [810, 1657],
        [1215, 1456],
        [1490, 1321],
        [1675, 1220],
        [1818, 1160],
        [1920, 1110],
        [2005, 1068],
        [2069, 1038],
    ]
)


def boat(x, y, z):
    a = np.deg2rad(5.71)
    dx = x - 8.36
    dz = z - 1.79
    return [
        -85 + dx * np.cos(a) + dz * np.sin(a),
        -8 + y,
        59.6 - dx * np.sin(a) + dz * np.cos(a),
    ]


def lamp(b):
    y = np.interp(
        abs(b),
        np.arange(0, 56, 5),
        [1.155, 1.14, 1.09, 1.015, 0.93, 0.84, 0.755, 0.665, 0.58, 0.465, 0.345, 0.22],
    )
    return [-20.14 - 0.0065 * b, y + 4.05, b + 0.106 * 20.14]


globes = np.array(
    [
        lamp(j * 3.627)
        for j in [
            -11.5,
            -9.5,
            -7.5,
            -5.5,
            -3.5,
            -1.5,
            1.5,
            3.5,
            5.5,
            7.5,
            9.5,
            11.5,
            13.5,
        ]
    ]
)
port = np.array([boat(16.1, 1.22, 2.472), boat(11.5, 3.61, 2.34)])
# Sample a continuous circle, then estimate its projected extremum with
# a three-sample parabola. Mesh facets, depth of reveal and trellis vary.
r = 2.26 * 0.77 / 2.04
angles = np.linspace(0, np.pi, 65)
curves = np.array(
    [
        [
            boat(2.26 * (j - 4.5) + r * np.cos(a), 0.82 + r * np.sin(a), 2.48)
            for a in angles
        ]
        for j in range(10)
    ]
)


def tangent(p):
    pts = project(p, curves.reshape((-1, 3)), size).reshape((10, -1, 2))
    j = np.argmin(pts[:, :, 1], axis=1).clip(1, len(angles) - 2)
    a, b, c = (pts[np.arange(10), j + d] for d in [-1, 0, 1])
    s = (c - a) * 0.5
    q = (c + a) * 0.5 - b
    u = -s[:, 1:] / (2 * q[:, 1:])
    return b + (s + q * u) * u


def errors(p, k):
    return project(p, globes, size) - observed, tangent(p)[k : k + 8] - arcs


# The stone edge of the quay at the lower right: its horizontal place at three
# heights. The coping ends 0.51 m on the river side of the abutment line, see
# westEdge in src/places/quays/quayBoat.ts and the cap in src/ground/landscape.ts.
edge = np.array([[2450, 1300], [2350, 1500], [2240, 1720]], float)
along = np.linspace(-104, -90, 57)
root = np.sqrt(1.01)
coping = np.stack(
    [
        (along - 0.1 * 0.51) / root,
        np.full_like(along, -5.73),
        56 - (0.51 + 0.1 * along) / root,
    ],
    1,
)


def bank(p):
    q = project(p, coping, size)
    q = q[np.isfinite(q).all(1) & (q[:, 1] > 600) & (q[:, 1] < 6000)]
    q = q[np.argsort(q[:, 1])]
    return np.interp(edge[:, 1], q[:, 1], q[:, 0]) - edge[:, 0]


train_lamps = [1, 2, 3, 4, 5, 7, 8, 9, 10, 11]
train_arches = [0, 1, 3, 4, 6, 7]


def score(p, k):
    g, a = errors(p, k)
    return np.r_[
        g[train_lamps].ravel() / 4,
        a[train_arches].ravel() / 13,
        bank(p) / 20,
        p[7] / 0.18,
        p[4] / 5,
        p[5] / 3,
    ]


def solve(k):
    return least_squares(
        score, [-104.5 - (2 - k) * 2.26, -4, 66.4, 58, 0, -0.5, 35, -0.12], args=(k,)
    ).x


def rms(x):
    return np.sqrt(np.mean(x * x))


if __name__ == "__main__":
    for k in range(3):
        p = solve(k)
        g, a = errors(p, k)
        print("Start at opening", k + 1, "camera", p.round(7))
        print(
            "RMS u,v over lamps, curves and withheld subsets",
            *[round(rms(e), 2) for e in (g, a, g[[0, 6, 12]], a[[2, 5]])],
        )
        print("Predicted port centre, boarding post", project(p, port, size).round(2))
        if k == 2:
            print("Errors, model minus photo (px)", g.round(1), a.round(1))
            print("Quay edge, model minus photo (px)", bank(p).round(1))
