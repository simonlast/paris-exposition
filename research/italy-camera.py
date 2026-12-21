"""Restricted east portico fit, see atlas/italy.md. Run from the repository root."""
import sys
from pathlib import Path

import numpy as np
from scipy.optimize import least_squares

sys.path.insert(0, str(Path(__file__).parent / "bridge-survey"))
from optics import project

observed = np.array([[518, 194], [1035, 112], [513, 798], [1037, 808]])
a = np.radians(-5.71)
points = np.array([
    [-48.88 + 22.24 * np.cos(a) - v * np.sin(a), h, -124.55 + 22.24 * np.sin(a) + v * np.cos(a)]
    for h in [18.9, 0] for v in [13, -3.52]
])


def residuals(p):
    pixels = project(p, points, (1280, 950))
    return np.r_[(pixels - observed).flatten(), (p[1] - 1.62) * 24, p[4] * 4, p[5] * 4]


# One elevation is insufficient to fix distance. Limit the search to
# the opposite avenue, with a loose eye-height and near-level prior.
pose = least_squares(residuals, [-5, 1.62, -106, -55, 0, 0, 45, .25], bounds=(
    [-25, 1., -139, -149, -6, -4, 20, -.4],
    [13, 2.45, -75, -15, 6, 4, 65, .5],
)).x
print("XYZ, yaw pitch roll, vertical field, shift", pose)
print("Projected minus observed, half-size pixels", residuals(pose)[:8].reshape(-1, 2))
