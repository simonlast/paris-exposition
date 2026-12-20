"""Léon A73764X resection and paired 751 rays, in the four-cap frame."""
import csv
from pathlib import Path

import numpy as np
from scipy.optimize import least_squares
from optics import WALKWAY, LEON, ROL, GLOBES, rays, project as plate_project

HERE = Path(__file__).parent / "leon"
SHOES = [-44.830979, 1.313441, 82.550565, 24.683485, -.826493, -2.374733, 39.859897, -.020311]
EARLIER = [-44.92656, 1.31728, 82.79033, 24.58859, -.53033, -2.36474, 39.55289, -.0272977]
CURRENT = [-225., 1.72, 31.385607, 91.380714, -.1731, 0., 21.914076, -.005528]


def read(name):
    with (HERE / name).open(encoding="utf-8") as f:
        return list(csv.DictReader(f))


def values(rows, fields):
    return np.array([[float(r[k]) for k in fields.split()] for r in rows])


def project(p, xyz):
    return plate_project(p, xyz, LEON)


def intersect(p, pixels, other=GLOBES):
    """Intersect XZ projections, retaining both independent heights."""
    a = rays(p, pixels[:, :2], LEON)
    b = rays(other, pixels[:, 2:], ROL)
    c = p[:3] - p[0] * a
    d = other[:3] - other[0] * b
    x = (d[:, 2] - c[:, 2]) / (a[:, 2] - b[:, 2])
    left = c + x[:, None] * a
    right = d + x[:, None] * b
    return np.c_[left[:, 0], left[:, 2], left[:, 1], right[:, 1], left[:, 1] - right[:, 1]]


def error(p, data):
    return project(p, data[:, :3]) - data[:, 3:5]


def fit(data, free=False, roll=True):
    start = np.array(CURRENT)
    active = np.array([free, free, True, True, True, roll, True, True])

    def residual(v):
        p = start.copy()
        p[active] = v
        return np.r_[(error(p, data) / data[:, 5:7]).ravel(),
                     (p[1] - 1.57) / .32, p[4] / 2, p[5] / 2]

    solution = least_squares(residual, start[active], loss="soft_l1", ftol=1e-12)
    if not solution.success:
        raise RuntimeError(solution.message)
    start[active] = solution.x
    return start


def rms(delta):
    return np.sqrt(np.mean(delta**2, axis=0)).round(2)


def main():
    controls = read("controls.csv")
    fixed = values([r for r in controls if r["role"] == "fit"], "x y z u v weight_u weight_v")
    checks = [r for r in controls if r["role"] == "check"]
    test = values(checks, "x y z u v")
    lamps = read("lamps.csv")
    i, deck, gu, gv, su, sv, ru, rv = values(
        lamps, "index paving_y globe_u globe_v shell_u shell_v rol_u rol_v"
    ).T
    use = np.array([r["role"] == "fit" for r in lamps])
    x, z = np.full(len(i), -20.15), 2.145 + 3.627 * i
    globes = np.c_[x, deck + 4.05, z, gu, gv, np.full(len(i), 3), np.full(len(i), 4)]
    shells = np.c_[x, deck + .85, z, su, sv]
    data = np.vstack((fixed, globes[use]))
    p = fit(data)
    np.testing.assert_allclose(p, WALKWAY, rtol=0, atol=2e-4)
    np.set_printoptions(precision=6, suppress=True)
    print("XYZ yaw pitch roll vfov shift. RMS u,v in scan pixels.")
    for title, q in [("M16 lens on survey frame", CURRENT), ("Free", fit(data, free=True)),
                     ("Zero roll", fit(data, roll=False)), ("Eastern walkway", p)]:
        print(title, q)
        print(" Caps", rms(error(q, fixed)), "Globes", rms(error(q, globes[use])),
              "Held globes", rms(error(q, globes[~use])), "Held shells", rms(error(q, shells)))
    for record, delta in zip(checks, error(p, test)):
        print(record["feature"], "projected minus observed", delta.round(2))
    for j in (0, 1):
        train = use & (np.arange(len(use)) % 2 == j)
        q = fit(np.vstack((fixed, globes[train])))
        print("Alternating", j, "held RMS", rms(error(q, globes[use & ~train])))
    for j in (0, 1):
        q = fit(np.vstack((fixed[1-j], globes[use])))
        print("Leave out cap", controls[j]["feature"], error(q, fixed)[j].round(2))

    rows = read("gallery.csv")
    uv = values(rows, "leon_u leon_v rol_u rol_v")
    paired = intersect(p, uv)
    print("Paired metres X Z LeonY RolY dY")
    for record, sample in zip(rows, paired):
        print(record["feature"], sample.round(3))
    print("South pier spacings", np.diff(paired[4:8, 1]).round(3))
    pairs = paired[8:, 1].reshape(-1, 2)
    print("South opening centres", pairs.mean(1).round(3), "widths", np.diff(pairs).ravel().round(3))

    # The paired globes are a consistency check on the two fits, not holdout evidence.
    lamp_uv = np.c_[gu, gv, ru, rv]
    print("West lamp row X, height discrepancies")
    for title, other in [("Globes", GLOBES), ("Shoes", SHOES), ("Earlier", EARLIER)]:
        g = intersect(p, uv, other)
        l = intersect(p, lamp_uv, other)
        print(title, "lamp X range", l[:, 0].min().round(2), l[:, 0].max().round(2),
              "lamp dY", l[:, 4].round(2), "gallery dY", g[:, 4].round(2))
    for delta in (-.25, .25):
        varied = GLOBES.copy()
        varied[5] += delta
        g = intersect(p, uv, varied)
        print("Rol roll-only change", delta, "gallery dY", g[:, 4].round(2),
              "Rol south pier drop", round(g[4, 3] - g[7, 3], 2))
    # Hold out the silhouette of the southwest passage. Fit the arch in a
    # vertical plane. Threshold and section depth affect the fitted radius.
    edge = values(read("passage.csv"), "u v")
    for x_face in (-24.1, -23.85, -23.65):
        wall = p[:3] + (x_face - p[0]) * rays(p, edge, LEON)

        def residual(circle):
            centre, spring, radius = circle
            return np.hypot(wall[:, 2] - centre, wall[:, 1] - spring) - radius

        result = least_squares(residual, [63., -4., 2.75])
        print("Passage at X", x_face, "centre Z, spring Y, radius", result.x.round(3),
              "crown Y", result.x[1:].sum().round(3))
    # Common offsets simulate uncertain 1925 lamp height, skew or launch point.
    def summary(q, marks):
        g = intersect(q, marks)
        return [q[5], g[2, 1], g[8:10, 1].mean(), g[4, 2] - g[7, 2],
                g[4, 3] - g[7, 3], np.max(np.abs(g[8:, 4]))]

    print("Sensitivity: Leon roll, central Z, south lip Z, pier drops Leon/Rol, max south dY")
    for desc, index, change in [
        ("lamp height", 1, .20), ("lamp X", 0, .30), ("lamp pitch", 2, .02),
    ]:
        for sign in (-1, 1):
            variant = globes.copy()
            variant[:, index] += sign * change * (i if index == 2 else 1)
            q = fit(np.vstack((fixed, variant[use])))
            print(desc, sign * change, np.round(summary(q, uv), 3))
    rng = np.random.default_rng(1925)
    samples = []
    for _ in range(200):
        variant = data.copy()
        variant[:, 3:5] += rng.uniform(-1, 1, (len(variant), 2)) * variant[:, 5:7]
        marks = uv + rng.uniform(-1, 1, uv.shape) * [4, 4, 16, 16]
        samples.append(summary(fit(variant), marks))
    print("5th and 95th percentiles, pick noise only", np.percentile(samples, [5, 95], axis=0).round(3))
    # Projection/inverse self-check on both visible caps and ordinary lamp controls.
    back = rays(p, project(p, data[:, :3]), LEON)
    np.testing.assert_allclose(p[:3] + back * (data[:, :1] - p[0]), data[:, :3], atol=1e-8)


if __name__ == "__main__":
    main()
