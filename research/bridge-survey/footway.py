"""A73764X fixed-only resection. Run next to leon.py, with NumPy and SciPy."""

import numpy as np
from leon import error, fit, project, read, rms, values
from optics import LEON, WALKWAY, rays
from scipy.optimize import least_squares

axis = np.array([-229.69, 0, 27])
D = np.array([1.0, 0, -0.103]) / np.hypot(1, 0.103)
bottom = np.column_stack((np.linspace(0, LEON[0], 129), np.full(129, LEON[1])))
controls = read("controls.csv")
fixed = values([r for r in controls if r["role"] == "fit"], "x y z u v weight_u weight_v")
checks = values([r for r in controls if r["role"] == "check"], "x y z u v")
rows = read("lamps.csv")
i, deck, gu, gv, su, sv = values(rows, "index paving_y globe_u globe_v shell_u shell_v").T
use = np.array([r["role"] == "fit" for r in rows])
b = i * 3.627
globes = np.c_[b * 0 - 20.15, deck + 4.05, b + 2.145, gu, gv, b * 0 + 3, b * 0 + 4]
shells = np.c_[b * 0 - 20.15, deck + 0.85, b + 2.145, su, sv]
# Current 3D positions from bridgeSurvey.ts and lamp matrices in bridgeIron.test.mjs
built = globes.copy()
built[:, 0] = -20.14 - 0.0065 * b
built[:, 2] = b + 0.106 * 20.14
built[:, 1] = (
    np.interp(
        abs(b) / 5,
        np.arange(11),
        [1.155, 1.14, 1.09, 1.015, 0.93, 0.84, 0.755, 0.665, 0.58, 0.465, 0.345],
    )
    + 4.05
)


def station(p):
    return (p[:3] - axis) @ D


def margin(p, top):
    d = rays(p, bottom, LEON)
    return p[1] + np.min((8.30 - station(p)) / (d @ D) * d[:, 1]) - top


def solve(floor, top, lamps=globes, u=None, eye=None, use_prior=True, extra=False):
    data = np.vstack((fixed, lamps[use]))
    if extra:
        data = np.vstack((data, np.c_[checks, np.tile([4, 6], (len(checks), 1))]))

    def unpack(v):
        pu, h, z = v[:3]
        return np.r_[axis[0] + 0.103 * (z - axis[2]) + pu / D[0], floor + h, v[2:]]

    start = np.r_[6.8, 1.61, WALKWAY[2:]]
    lo = np.array([5.3, 1.28, 25, 84, -3, -3, 18, -0.08])
    hi = np.array([7.7, 1.88, 50, 96, 3, 3, 26, 0.08])
    active = np.ones(8, dtype=bool)
    for j, value in enumerate((u, eye)):
        if value is not None:
            start[j], active[j] = value, False

    def pose(v):
        full = start.copy()
        full[active] = v
        return unpack(full)

    def residual(v):
        p = pose(v)
        clearance = min(0, margin(p, top) - 0.05) / 0.001
        ht = (p[1] - floor - 1.60) / 0.25 if use_prior else 0
        return np.r_[(error(p, data) / data[:, 5:]).ravel(), p[4] / 2, p[5] / 2, ht, clearance]

    solution = least_squares(
        residual, start[active], bounds=(lo[active], hi[active]), loss="soft_l1", x_scale="jac"
    )
    if not solution.success:
        raise ValueError(solution.message)
    p = pose(solution.x)
    assert margin(p, top) > 0.0499
    return p


# Held-out geometry frozen at the original Délices paint instance transform, M71.
def world(xs, y, z):
    cs, sn = 0.9950382113, 0.0994934216
    return np.array(
        [[-128.070724 + cs * x + sn * z, -8 + y, 62.540218 - sn * x + cs * z] for x in xs]
    )


foot_xyz = world([13, 11, 9, 7], 0.11, -2.5175)
foot_uv = np.array([[2159, 1361.5], [2184, 1370.5], [2210, 1379.5], [2237, 1388.5]])
port_xyz = world([14, 12, 10, 8, 6], 1.53, -2.493)
port_u = np.array([2147, 2171.5, 2197, 2223.5, 2250.5])
tip_xyz = world([13.9, 8.6, 3.3, 0.04, -3.22, -6.48], 4.9812, -1.61)
tip_uv = np.array(
    [[2145, 1124], [2216, 1151], [2307, 1169], [2371, 1179], [2418, 1194], [2480, 1201]]
)


def report(name, p, floor=0.54, top=1.54):
    print(
        name,
        np.round(p, 5).tolist(),
        "U, h, clearance",
        np.round([station(p), p[1] - floor, margin(p, top)], 3),
    )
    d = np.linalg.norm(error(p, built), axis=1)
    print(
        "  caps, train, hold, shells, check, lamp RMS,max",
        rms(error(p, fixed)),
        rms(error(p, globes[use])),
        rms(error(p, globes[~use])),
        rms(error(p, shells)),
        rms(error(p, checks)),
        np.round([np.mean(d * d) ** 0.5, max(d)], 2),
    )
    feet = project(p, foot_xyz) - foot_uv
    ports = project(p, port_xyz)[:, 0] - port_u
    tips = project(p, tip_xyz) - tip_uv
    print(
        "  ports mean/std, feet max XY, crest RMS XY; foot signed mean XY",
        np.round([ports.mean(), ports.std()], 2),
        np.max(abs(feet), axis=0).round(2),
        rms(tips),
        feet.mean(axis=0).round(2),
    )


if __name__ == "__main__":
    report("published", np.array(WALKWAY))
    report(
        "flat trial",
        np.array([-224.14, 1.94, 38.52506, 90.2544, -0.0241, 0.3092, 22.3716, -0.01031]),
    )
    report("free", fit(np.vstack((fixed, globes[use])), free=True))
    for floor, top in [(0.48, 1.47), (0.54, 1.54), (0.67, 1.73), (0.83, 1.92)]:
        report(f"base {floor}", solve(floor, top), floor, top)
    report("built", solve(0.54, 1.54, built))
    report("extra checks trained", solve(0.54, 1.54, extra=True))
    report("extra checks trained no height prior", solve(0.54, 1.54, extra=True, use_prior=False))
    report("low-deck no height prior", solve(0.48, 1.47, use_prior=False), 0.48, 1.47)
    report("no height prior", solve(0.54, 1.54, use_prior=False))
    report("low camera", solve(0.54, 1.54, eye=1.28))
    for u in [5.3, 6, 6.5, 7, 7.4, 7.7]:
        report(f"U {u}", solve(0.54, 1.54, u=u))

    print("Held crest residuals by station and local differential per metre of water rise")
    for name, p in [
        ("published", WALKWAY),
        ("kerb", solve(0.54, 1.54, u=5.3)),
        ("outer", solve(0.54, 1.54)),
    ]:
        print(name, np.round((project(p, tip_xyz) - tip_uv).T, 1))
        dp = (project(p, foot_xyz + [0, 0.01, 0]) - project(p, foot_xyz)) * 100
        print(
            "  feet dV/dY per m",
            dp[:, 1].round(1),
            "ΔY to centre, keeping lens fixed",
            np.round((foot_uv[:, 1] - project(p, foot_xyz)[:, 1]) / dp[:, 1], 3),
        )
    for floor, top in [(0.48, 1.47), (0.54, 1.54), (0.83, 1.92)]:
        grid = []
        for u in np.linspace(5.3, 7.7, 13):
            p = solve(floor, top, u=u, use_prior=False)
            toes = max(abs(project(p, foot_xyz)[:, 1] - foot_uv[:, 1]))
            port = np.std(project(p, port_xyz)[:, 0] - port_u)
            grid.append([u, p[1], margin(p, top), toes, port])
        print(
            "base",
            floor,
            "fixed U grid, no h prior, min max toe Δv (U, Y, clearance, error, port scatter)",
        )
        print(np.round(min(grid, key=lambda row: row[3]), 3))
