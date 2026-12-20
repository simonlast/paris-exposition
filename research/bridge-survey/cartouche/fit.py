"""Offline camera and landmark study for the downstream cartouche. See README.md."""

import argparse
import csv
from pathlib import Path

import numpy as np
from scipy.optimize import least_squares

HERE = Path(__file__).resolve().parent

# Width at measurement, displayed native width and height, focal length in
# measurement pixels and initial XYZ, yaw, pitch and roll. Rotate b3 first.
VIEWS = {
    "c10": (1380, 5184, 3456, 1380 * 300 / 22.3, [-229, 0, 30, 82, 0, -0.5]),
    "b2": (1400, 4288, 2848, 1400 * 105 / 36, [-43, -4, -10, 116, 11, 3]),
    "c17": (1400, 4902, 3268, 1400 * 81 / 22.3, [-32, -5, 24, 32, 13, -1]),
    "b3": (720, 3168, 4752, 1080 * 200 / 22.3, [-31, -1, -62, 170, 3, 0]),
}

# Frozen archive poses and projection convention from bridge-survey/optics.py.
# Archive images do not participate in either calibration or triangulation.
ROL = [-44.878751, 1.345301, 82.690398, 24.658589, -0.444438, -2.441387, 39.746516, -0.030237]
LEON = [-225, 1.72, 38.436247, 90.278225, -0.041453, 0.302262, 22.279545, -0.006836]


def project(p, xyz, size):
    x, y, z, yaw, pitch, roll, fov, shift = p
    a, b, r = np.radians([yaw, pitch, roll])
    w, h = size
    f = h / 2 / np.tan(np.deg2rad(fov / 2))
    dx, dy, dz = (xyz - [x, y, z]).T
    u = dx * np.cos(a) + dz * np.sin(a)
    d = dx * np.sin(a) - dz * np.cos(a)
    depth = d * np.cos(b) + dy * np.sin(b)
    up = dy * np.cos(b) - d * np.sin(b)
    return np.column_stack((
        w / 2 + f * (u * np.cos(r) + up * np.sin(r)) / depth,
        h * (0.5 + shift) + f * (u * np.sin(r) - up * np.cos(r)) / depth,
    ))


def read(name):
    with (HERE / name).open(newline="", encoding="utf-8") as f:
        return list(csv.DictReader(f))


def anchor(row):
    """Nominal lamp, upper and lower ornament positions in the four-cap frame."""
    b = 3.627 * float(row["k"])
    walk = np.interp(abs(b), np.arange(15) * 5,
                     [1.155, 1.14, 1.09, 1.015, .93, .84, .755, .665, .58, .465, .345, .22, .12, .03, 0])
    x, y = {
        "globe": (-20.14, 4.05), "far": (20.14, 4.05), "shoe": (-20.14, 1.165),
        "shell": (-20.34, .825), "low": (-20.34, -.57),
    }[row["part"]]
    return [x - .0065 * b, y + walk, b - .106 * x]


def preview(name):
    width, nw, nh, _, _ = VIEWS[name]
    return width, width * nh / nw


def pose(name, vector):
    f = VIEWS[name][3] * vector[6]
    vfov = np.rad2deg(2 * np.arctan(preview(name)[1] / (2 * f)))
    return np.r_[vector[:6], vfov, 0]


def solve(fun, start, **kwargs):
    result = least_squares(fun, start, **kwargs)
    if not result.success or not np.isfinite(result.x).all():
        raise RuntimeError(result.message)
    return result.x


def triangulate(obs, cams, omit=None):
    def residual(xyz):
        return np.concatenate([
            project(cams[n], xyz[None, :], preview(n))[0] - uv
            for n, uv in obs.items() if n != omit
        ])

    return solve(residual, [-21., 2., 2.])


def calibrate(iron, marks, ties, mode):
    # No check observations are passed to this function.
    def residual(n, camera):
        xyz, uv = iron[n]
        return (project(camera, xyz, preview(n)) - uv).ravel()

    initial = {}
    for n in VIEWS:
        v = solve(lambda p: residual(n, pose(n, np.r_[p, 1.])), VIEWS[n][4], x_scale="jac")
        initial[n] = np.r_[v, 1.]
    base = {n: pose(n, v) for n, v in initial.items()}
    if mode == "survey":
        return base

    vary = mode == "joint"
    count = 7 if vary else 6
    start = np.concatenate([v[:count] for v in initial.values()] +
                           [triangulate(marks[t], base) for t in ties])

    def unpack(params):
        blocks = params[:len(VIEWS) * count].reshape(-1, count)
        cams = {n: pose(n, v if vary else np.r_[v, 1.]) for n, v in zip(VIEWS, blocks)}
        return cams, params[len(VIEWS) * count:].reshape(-1, 3)

    def bundle(params):
        cams, xyz = unpack(params)
        out = []
        for j, n in enumerate(VIEWS):
            out.extend(residual(n, cams[n]) / (2 if n == "c10" else 6))
            uv = project(cams[n], xyz, preview(n))
            for i, key in enumerate(ties):
                if n in marks[key]:
                    out.extend((uv[i] - marks[key][n]) / (2 if n == "c10" else 4))
            if vary:
                out.append((params[count * j + 6] - 1) / .03)
        return np.array(out)

    return unpack(solve(bundle, start, x_scale="jac", loss="soft_l1", ftol=1e-10))[0]


def tables(cams, rows, marks, ties):
    lenses = [["image", "width", "height", "x", "y", "z", "yaw", "pitch", "roll",
               "vfov", "shift", "focal_ratio", "fit_rms_px", "check_rms_px"]]
    iron = [["image", "role", "part", "k", "du_px", "dv_px"]]
    for n, p in cams.items():
        width, nw, nh, prior, _ = VIEWS[n]
        groups = {"fit": [], "check": []}
        for r in rows:
            if r["image"] != n:
                continue
            uv = project(p, np.array([anchor(r)]), preview(n))[0]
            dv = (uv - [float(r["u"]), float(r["v"])]) * (nw / width)
            groups[r["role"]].append(dv @ dv)
            iron.append([n, r["role"], r["part"], r["k"], *dv.round(2)])
        ratio = preview(n)[1] / (2 * np.tan(np.deg2rad(p[6] / 2))) / prior
        rms = [round(np.sqrt(np.mean(g)), 2) for g in groups.values()]
        lenses.append([n, nw, nh, *p.round(7), round(ratio, 5), *rms])
        print(f"{n:4}  iron fit/check RMS in native pixels {rms[0]:6.2f}  {rms[1]:6.2f}")

    points = [["feature", "role", "x", "y", "z", "rol_u", "rol_v", "leon_u", "leon_v",
               *[n + "_px" for n in cams], *[n + "_mm" for n in cams]]]
    for key, obs in marks.items():
        # Re-triangulate even the ties at fixed poses. They are in-sample.
        p = triangulate(obs, cams)
        rol = project(ROL, p[None, :], (8470, 6167))[0]
        leon = project(LEON, p[None, :], (2560, 1899))[0]
        px, mm = [], []
        for n, c in cams.items():
            if n not in obs:
                px.append("")
                mm.append("")
                continue
            q = triangulate(obs, cams, omit=n)
            delta = project(c, q[None, :], preview(n))[0] - obs[n]
            error = np.linalg.norm(delta)
            px.append(round(error * VIEWS[n][1] / preview(n)[0], 2))
            focal = preview(n)[1] / (2 * np.tan(np.deg2rad(c[6] / 2)))
            mm.append(round(1000 * error * np.linalg.norm(q - c[:3]) / focal))
        points.append([key, "fit" if key in ties else "check", *p.round(4),
                       *rol.round(1), *leon.round(1), *px, *mm])
    return {"poses.csv": lenses, "residuals.csv": iron, "points.csv": points}


def check(name, rows):
    with (HERE / name).open(newline="", encoding="utf-8") as f:
        old = list(csv.reader(f))
    if len(rows) != len(old) or rows[0] != old[0]:
        raise ValueError(f"{name} changed row count or headings")
    for expected, actual in zip(old[1:], rows[1:]):
        for column, value, reference in zip(rows[0], actual, expected):
            if str(value) == reference:
                continue
            tolerance = 1.0 if column.endswith("_mm") else .12 if column.endswith(
                ("_px", "_u", "_v")) else .0005
            if not np.isclose(float(value), float(reference), atol=tolerance, rtol=0):
                raise ValueError(f"{name} {actual[0]} {column} {value} vs {reference}")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--mode", choices=["joint", "fixed", "survey"], default="joint")
    parser.add_argument("--out", type=Path, help="Write new tables to this folder instead of checking")
    args = parser.parse_args()
    rows = read("iron.csv")
    iron = {}
    for n in VIEWS:
        sel = [r for r in rows if r["image"] == n and r["role"] == "fit"]
        iron[n] = np.array([anchor(r) for r in sel]), np.array([[float(r["u"]), float(r["v"])] for r in sel])
    marks, ties = {}, []
    for r in read("features.csv"):
        key = r["feature"]
        marks[key] = {n: np.array([float(r[n + "_u"]), float(r[n + "_v"])])
                      for n in VIEWS if r[n + "_u"]}
        if r["role"] == "fit" and args.mode != "survey":
            ties.append(key)
    cams = calibrate(iron, {k: marks[k] for k in ties}, ties, args.mode)
    for name, values in tables(cams, rows, marks, ties).items():
        if args.out:
            args.out.mkdir(parents=True, exist_ok=True)
            with (args.out / name).open("w", newline="", encoding="utf-8") as f:
                csv.writer(f, lineterminator="\n").writerows(values)
        elif args.mode == "joint":
            check(name, values)
    if not args.out and args.mode == "joint":
        print("Camera, control and landmark tables agree.")


if __name__ == "__main__":
    main()
