"""Resect the native 751 plate. This offline study uses the four-cap survey frame."""

import csv
from pathlib import Path

import numpy as np
from scipy.optimize import least_squares

from optics import ROL, GLOBES, project as plate_project

HERE = Path(__file__).parent / "rol"
W, H = ROL


def project(p, xyz):
    return plate_project(p, xyz, ROL)


def fit(fixed, lamps, roll=True):
    data = np.vstack((fixed, lamps))
    start = np.array([-48., 1.6, 79., 29., 0., 0., 47., -0.04])
    active = np.arange(8) if roll else np.delete(np.arange(8), 5)

    def residual(variables):
        p = start.copy()
        p[active] = variables
        error = project(p, data[:, :3]) - data[:, 3:5]
        # Weak regularization on height, pitch and roll.
        return np.r_[(error / data[:, 5:]).ravel(), (p[1] - 1.57) / 0.32, p[4] / 2, p[5] / 2]

    result = least_squares(residual, start[active], loss="soft_l1")
    if not result.success:
        raise RuntimeError(result.message)
    start[active] = result.x
    return start


def rms(errors):
    return np.sqrt(np.mean(errors**2, axis=0))


def main():
    with (HERE / "controls.csv").open() as f:
        rows = list(csv.DictReader(f))
    points = np.array([[float(r[k]) for k in ("x", "y", "z", "u", "v")] for r in rows])
    training = np.array([r["role"] == "fit" for r in rows])
    scales = [float(r["weight_px"]) for r in rows if r["role"] == "fit"]
    fixed = np.column_stack((points[training], scales))
    checks = points[~training]

    index, deck, u, v, su, sv = np.genfromtxt(
        HERE / "lamps.csv", delimiter=",", skip_header=1, unpack=True
    )
    x, z = np.full_like(deck, -20.15), 2.145 + index * 3.627
    both = np.isfinite(su) & np.isfinite(sv)
    weight = np.full_like(deck, 27)
    globes = np.column_stack((x, deck + 4.05, z, u, v, weight))
    shoes = np.column_stack((x, deck + 1.17, z, su, sv, weight))[both]
    mixed = globes[both].copy()
    mixed[:, 3] = su[both]  # Deliberately invalid hybrid for the sensitivity test.

    def errors(p, data):
        return project(p, data[:, :3]) - data[:, 3:5]

    print("Pose = x y z yaw pitch roll vfov shift. Errors in native pixels.")
    for name, data, use_roll in [
        ("Globes", globes, True),
        ("Zero roll", globes, False),
        ("Paired globes", globes[both], True),
        ("Paired shoes", shoes, True),
        ("Mixed error", mixed, True),
    ]:
        pose = fit(fixed, data, use_roll)
        print(name, np.round(pose, 6))
        print("  RMS u,v   globes", rms(errors(pose, globes)),
              " shoes", rms(errors(pose, shoes)), " checks", rms(errors(pose, checks)))

    p = fit(fixed, globes)
    np.testing.assert_allclose(p, GLOBES, atol=2e-4, rtol=0)
    for row, error in zip([r for r in rows if r["role"] == "check"], errors(p, checks)):
        print(row["feature"], "du,dv", error)

    # Alternate the *stations* withheld. Neither feature from a withheld lamp is used.
    for parity in (0, 1):
        train = np.arange(len(index)) % 2 == parity
        pose = fit(fixed, globes[train])
        print("Alternate", parity, "held globe RMS u,v", rms(errors(pose, globes[~train])))

    def vertical(u, v, delta_v):
        # Image direction towards the vertical vanishing point, without dividing
        # by sin(pitch). Also works with a horizontal optical axis.
        b, r, fov = np.radians(p[4:7])
        f = (H / 2) / np.tan(fov / 2)
        du = f * np.cos(b) * np.sin(r) - (u - W / 2) * np.sin(b)
        dv = -f * np.cos(b) * np.cos(r) - (v - H * (0.5 + p[7])) * np.sin(b)
        return delta_v * du / dv

    observed = shoes[:, 3:5] - globes[both, 3:5]
    dx = vertical(u[both], v[both], observed[:, 1])
    print("Stations", index[both])
    print("Shoe minus globe u, observed", observed[:, 0])
    print("Shoe minus globe u, predicted at observed v", dx)
    print("Vertical drift RMS px", rms(dx - observed[:, 0]))
    with (HERE / "verticals.csv").open() as f:
        for row in csv.DictReader(f):
            u1, v1, u2, v2 = [float(row[k]) for k in ("u1", "v1", "u2", "v2")]
            prediction = vertical(u1, v1, v2 - v1)
            print(row["feature"], "observed", u2 - u1, "predicted", round(prediction, 2))


if __name__ == "__main__":
    np.set_printoptions(precision=6, suppress=True, linewidth=120)
    main()
