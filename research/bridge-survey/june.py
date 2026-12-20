"""Approximate June sightlines. This camera does not enter the public grid."""

import numpy as np
from scipy.optimize import least_squares

from optics import project, rays

SIZE = (1280, 950)


def boat(x, y, z):
    """Local point on the blue barge in the May reconstruction."""
    a, b = np.radians([5.71, 2.83])
    return [
        -49 - 4.63 * np.cos(a) - 2.35 * np.sin(a) + x * np.cos(b) + z * np.sin(b),
        y - 8,
        56 + 4.63 * np.sin(a) - 2.35 * np.cos(a) + z * np.cos(b) - x * np.sin(b),
    ]


# Approximate endpoints of lettering, cornice, rail, feet, mast and stairhead.
WORLD = np.array(
    [
        [-62.905, 4.95, 69.2],
        [-52.755, 4.95, 69.2],
        [-64.065, 6.45, 68.9],
        [-63.59, 1.2, 65.28],
        [-52.07, 1.2, 65.28],
        [-63.44, -5.97, 66.18],
        [-52.22, -5.97, 66.18],
        boat(-11, 7.92, 0),
        boat(-11, 2.57, 0),
        boat(7.115, 2.57, 2.35),
        boat(7.115, 2.57, -2.35),
        [-1351, 300, 683],
    ]
)
PIXELS = np.array(
    [
        [264, 300],
        [79, 282],
        [304, 246],
        [329, 397],
        [82, 396],
        [287, 633],
        [77, 698],
        [711, 417],
        [711, 613],
        [390, 752],
        [531, 772],
        [575, 70],
    ]
)
PRIOR = np.array([-19, 1.72, 49, -109, -4, 0, 34, 0])
SCALES = np.array([6, 0.7, 9, 15, 1, 1, 9, 0.05])


def fit(tower=True):
    def residual(p):
        error = project(p, WORLD, SIZE) - PIXELS
        if not tower:
            error = error[:-1]
        return np.r_[error.ravel() / 6, (p - PRIOR) / SCALES]

    return least_squares(residual, PRIOR, loss="soft_l1").x


def barrier(p, height=-4.95):
    # Local coordinates on the native scan from the crop origin.
    marks = np.array(
        [
            [11, 374],
            [133, 333],
            [246, 299],
            [350, 263],
            [436, 234],
            [520, 208],
            [595, 183],
            [666, 159],
            [731, 138],
            [789, 118],
            [843, 103],
            [872, 94],
            [916, 77],
            [961, 62],
            [1004, 50],
            [1043, 37],
            [1083, 24],
            [1116, 13],
            [1140, 6],
        ]
    )
    directions = rays(p, (marks + [96, 1140]) / 2, SIZE)
    points = p[:3] + directions * ((height - p[1]) / directions[:, 1, None])
    a = (points[:, 0] - 0.1 * (points[:, 2] - 56)) / np.sqrt(1.01)
    return np.column_stack([a, points[:, 2] + 0.1 * points[:, 0]])


if __name__ == "__main__":
    withheld = fit(False)
    print("Tower tips at retained mesh height, prior and revised")
    print(
        project(withheld, np.array([[-1395, 305, 476], [-1351, 305, 683]]), SIZE).round(
            2
        )
    )
    p = fit()
    print("Pose with tower", p.round(5))
    print("Mark, projected minus observed, half size")
    print(np.c_[PIXELS, project(p, WORLD, SIZE) - PIXELS].round(2))
    print("Rail top meets, a and s")
    print(barrier(p).round(2))
    for y in [-5.1, -4.95, -4.8]:
        pitch = -np.diff(barrier(p, y)[:10, 0])
        print("Top", y, "median spacing", round(np.median(pitch), 3))
