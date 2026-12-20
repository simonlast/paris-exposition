"""Candidate plaque correspondence, in the shared bank axes."""

import numpy as np
from june import fit
from optics import WALKWAY, LEON, project, rays

p = fit()
size = (2560, 1900)


def bank(xyz):
    x, y, z = xyz.T
    return np.column_stack(((x - 0.1 * (z - 56)) / np.sqrt(1.01), y, z + 0.1 * x))


june = np.array([[762, 993], [954, 967], [1106, 950], [798, 1015], [984, 987]], float)
may = np.array(
    [[2285, 1060], [2388, 1063], [2504, 1076], [2302, 1077], [2411, 1088]], float
)


def cast(view):
    r1 = rays(view, june, size)
    r2 = rays(WALKWAY, may, LEON)
    t = (WALKWAY[2] - view[2] + (view[0] - WALKWAY[0]) * r2[:, 2]) / (
        r1[:, 2] - r2[:, 2]
    )
    a = view[:3] + r1 * t[:, None]
    b = WALKWAY[:3] + r2 * (a[:, 0, None] - WALKWAY[0])
    return np.c_[bank(a), b[:, 1]]


def final():
    x = np.array([-73.4, -82.8, -92.2, -75.35, -84.75])
    y = np.array([-2.08] * 3 + [-2.644] * 2)
    d = 7.96
    pos = np.column_stack(
        ((x + 0.1 * d) / np.sqrt(1.01), y, 56 + (d - 0.1 * x) / np.sqrt(1.01))
    )
    return project(p, pos, size), project(WALKWAY, pos, LEON)


print("a, height June, s, height May")
baseline = cast(p)
print(baseline.round(2))
print("one-at-a-time camera perturbations and median resultant a, s, pitch")
for i, offset in [(0, 1), (0, -1), (2, 1), (2, -1), (3, -1), (3, 1), (6, 1), (6, -1)]:
    view = p.copy()
    view[i] += offset
    c = cast(view)
    print(
        i,
        offset,
        np.round(
            [
                np.median(c[:, 0] - baseline[:, 0]),
                np.median(c[:, 2] - baseline[:, 2]),
                (c[0, 0] - c[2, 0]) / 2,
            ],
            2,
        ),
    )
ju, ma = final()
print("projected June and May, then residuals")
print(np.c_[ju, ma, ju - june, ma - may].round(1))
