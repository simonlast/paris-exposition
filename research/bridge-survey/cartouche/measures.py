"""Check the additional cartouche marks and traces. Run fit.py first to verify poses."""

import argparse
import csv
from pathlib import Path

import numpy as np
from scipy.spatial.transform import Rotation

import fit

HERE = Path(__file__).resolve().parent
POSE_FIELDS = "x y z yaw pitch roll vfov shift".split()
CAMERAS = {r["image"]: np.array([float(r[k]) for k in POSE_FIELDS])
           for r in fit.read("poses.csv")}


def rows(name):
    with (HERE / name).open(newline="", encoding="utf-8") as f:
        return list(csv.DictReader(f))


def uv(r, name):
    return np.array([float(r[name + "_u"]), float(r[name + "_v"])])


def station(p):
    # Inverse of bridgePoint in src/archive/surveys/bridgeSurvey.ts.
    return (p[2] + .106 * p[0]) / (1 - .106 * .0065)


def archive(p):
    rol = fit.project(fit.ROL, p[None, :], (8470, 6167))[0]
    leon = fit.project(fit.LEON, p[None, :], (2560, 1899))[0]
    return [*rol.round(1), *leon.round(1)]


def miss_mm(name, p, observed):
    camera = CAMERAS[name]
    size = fit.preview(name)
    delta = fit.project(camera, p[None, :], size)[0] - observed
    focal = size[1] / (2 * np.tan(np.deg2rad(camera[6] / 2)))
    return round(1000 * np.linalg.norm(delta) * np.linalg.norm(p - camera[:3]) / focal)


def pairs():
    result = [["feature", "x", "y", "z", "b", "fit_max_mm", "c17_mm", "b3_mm",
               "rol_u", "rol_v", "leon_u", "leon_v"]]
    for r in rows("pairs.csv"):
        observed = {n: uv(r, n) for n in ("c10", "b2")}
        p = fit.triangulate(observed, CAMERAS)
        fit_error = max(miss_mm(n, p, q) for n, q in observed.items())
        checks = [miss_mm(n, p, uv(r, n)) if r[n + "_u"] else "" for n in ("c17", "b3")]
        result.append([r["feature"], *p.round(4), round(station(p), 4),
                       fit_error, *checks, *archive(p)])
    return result


def contours():
    # Each trace lies on a chosen plane x=constant. Back-projecting checks
    # the projection convention but gives no extra evidence for that depth.
    camera = CAMERAS["c10"]
    width, height = fit.preview("c10")
    origin = camera[:3]
    yaw, pitch, roll, vfov, shift = camera[3:]
    f = height / (2 * np.tan(np.deg2rad(vfov / 2)))
    rotation = Rotation.from_euler("YXZ", [-yaw, pitch, roll], degrees=True)
    result = [["feature", "assumed_x", "y", "z", "b", "rol_u", "rol_v", "leon_u", "leon_v"]]
    for r in rows("traces.csv"):
        u, v = uv(r, "c10")
        ray = rotation.apply([u - width / 2, height * (.5 + shift) - v, -f])
        x = float(r["assumed_x"])
        p = origin + ray * ((x - origin[0]) / ray[0])
        projected = fit.project(camera, p[None, :], (width, height))[0]
        np.testing.assert_allclose(projected, [u, v], atol=1e-7, rtol=0)
        result.append([r["feature"], x, *p[1:].round(4), round(station(p), 4), *archive(p)])
    return result


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--out", type=Path, help="Write tables here instead of comparing")
    out = parser.parse_args().out
    for name, actual in (("measures.csv", pairs()), ("contours.csv", contours())):
        if out:
            out.mkdir(parents=True, exist_ok=True)
            with (out / name).open("w", newline="", encoding="utf-8") as f:
                csv.writer(f, lineterminator="\n").writerows(actual)
        else:
            # Use the same tolerances as the calibration study.
            fit.check(name, actual)
        print(f"{name}  {len(actual) - 1} rows {'written' if out else 'verified'}")


if __name__ == "__main__":
    main()
