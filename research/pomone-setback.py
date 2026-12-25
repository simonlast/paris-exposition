"""Reproject the October stair openings and fit an alternative lens.

Run with .venv/bin/python research/pomone-setback.py in the checkout.
Uses the registered camera and Three.js conventions of tests/pomoneGlazing.test.mjs.
"""

import argparse
import itertools
import json
import subprocess
from pathlib import Path

import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, gaussian_filter1d, map_coordinates
from scipy.optimize import least_squares
from scipy.spatial.transform import Rotation

CAMERA = """
import * as T from "three"
import {matches} from "./src/archive/matches.ts"
import {places,groundHeight,rad} from "./src/world/model.ts"
const site=places.find(p=>p.kind==="pomone"),hall=new T.Object3D()
hall.position.set(site.x,0,site.z)
hall.rotation.y=-135*rad
hall.updateMatrixWorld()
const m=matches.find(m=>m.id==="A47152S")
const camera=new T.PerspectiveCamera(m.fov,m.aspect,.12,2500)
camera.position.set(m.x,groundHeight(m.x,m.z)+m.eye,m.z)
camera.rotation.set(m.pitch*rad,-m.yaw*rad,0,"YXZ")
camera.projectionMatrix.elements[9]=2*m.shift
camera.updateMatrixWorld()
const transform=hall.matrixWorld.clone().invert().multiply(camera.matrixWorld)
console.log(JSON.stringify([transform.elements,camera.projectionMatrix.elements]))
"""
# Native x between the two stiles of each opening, bottom to top.
EDGES = np.array(
    [[523, 674, 1619, 1800], [564, 713, 1628, 1805], [602, 746, 1636, 1808]]
)
HEIGHTS = [5.0, 6.5, 7.7]
OLD = [(4.673, 10.702, 0.695), (4.8, 9.94, 0.7625), (4.8, 9.15, 0.7625)]
NEW = [(4.645, z, 0.695) for z in (10.162, 9.362, 8.592)]
CORNERS = np.array([[940, 741], [1503, 709], [1498, 1190], [940, 1197]])
GLASS = [[-2.67, 8.55], [2.67, 8.55], [2.67, 4.2], [-2.67, 4.2]]


def projection(lens, pose, pan=0, factor=1):
    ext = pose.copy()
    ext[:3, :3] = Rotation.from_euler("y", pan, degrees=True).as_matrix() @ pose[:3, :3]
    pm = lens.copy()
    pm[:2, :2] *= factor
    return pm @ np.linalg.inv(ext)


def project(matrix, xyz):
    q = np.c_[xyz, np.ones(len(xyz))] @ matrix.T
    return (1 + q[:, :2] / q[:, 3:4] * [1, -1]) * [1280, 950]


def residual(matrix, tier, opening):
    x, z, half = opening
    xs = [-x - half, -x + half, x - half, x + half]
    xyz = [[u, HEIGHTS[tier], z] for u in xs]
    return project(matrix, xyz)[:, 0] - EDGES[tier]


def error(matrix, plan):
    return np.concatenate([residual(matrix, i, p) for i, p in enumerate(plan)])


def report(label, matrix, plan):
    corners = project(matrix, np.c_[GLASS, np.full(4, 7.03)])
    d = np.linalg.norm(corners - CORNERS, axis=1)
    dx = error(matrix, plan)
    print(label, dx.reshape(3, 4).round(1), sep="\n")
    print(
        f"panes x RMS {np.mean(dx**2) ** 0.5:.2f} px, glass RMS {np.mean(d**2) ** 0.5:.2f}"
    )


def stair_lights(image, raw, second):
    """Measure the base edge and glass without resampling either plate."""

    def patch(x, y, w, h):
        if raw:
            x, y = x - 380, y - 505
        elif second:
            x, y = (x - 9, y + (5 if y >= 1440 else 6)) if x < 1000 else (x - 7, y + 4)
        return np.asarray(image.crop((x, y, x + w, y + h)), dtype=float)

    # Stay clear of the jambs. The upper eastern patch includes the glint.
    for x, y, w, h in [
        (528, 960, 95, 190),
        (1627, 910, 112, 210),
        (617, 734, 80, 74),
        (1683, 683, 80, 74),
    ]:
        a = patch(x, y, w, h)
        contrast = (gaussian_filter(a, 0.85) - gaussian_filter(a, 4)).std()
        print(
            f" pane x{x} y{y} mean {a.mean():.1f} p95 {np.percentile(a, 95):.1f} contrast {contrast:.1f}"
        )
    edges = []
    for x in (400, 648, 695, 1524, 1550, 1600, 1790, 1850, 1948, 1980, 2040, 2130):
        g = np.diff(gaussian_filter1d(patch(x, 1440, 16, 58).mean(axis=1), 0.9))
        k = np.argmin(g[5:-2]) + 5
        edges.append(k + 1440.5 if g[k] < -2 else np.nan)
    print(" plinth y", np.asarray(edges))
    return np.asarray(edges)


def survey(path, raw=False, second=False):
    # Each bend has two directed legs, ordered as in pomone-motifs.py.
    # Find the minimum on an averaged normal section across the middle
    # 75% of the leg. Width uses the same 1.1 and 6 px Gaussian filters.
    image = Image.open(path).convert("L")
    size = (1860, 1000) if raw else (2560, 1900)
    if image.size != size:
        raise ValueError(f"{path} must be {size}")
    print(path)
    for side, points, shift in [
        ("west", [(576, 1239), (603, 1283), (625, 1275)], (-9, 6)),
        ("east", [(1741, 1212), (1767, 1263), (1787, 1255)], (-7, 4)),
    ]:
        p = np.asarray(points) + ((-380, -505) if raw else shift if second else (0, 0))
        lo, hi = p.min(axis=0) - 40, p.max(axis=0) + 40
        region = np.asarray(image.crop((*lo, *hi)), dtype=float)
        dark = gaussian_filter(region, 6) - gaussian_filter(region, 1.1)
        p -= lo
        for leg, (a, b) in enumerate(itertools.pairwise(p), 1):
            dx, dy = b - a
            n = np.array([-dy, dx]) / np.hypot(dx, dy)
            line = np.linspace(a, b, 80)[10:-10]
            offset = np.linspace(-8, 8, 321)
            xy = line[:, None] + n * offset[:, None]
            profile = map_coordinates(dark, xy.transpose(2, 0, 1)[::-1]).mean(axis=0)
            peak = profile.argmax()
            run = np.flatnonzero(profile < profile[peak] * 0.5)
            x1 = max(run[run < peak], default=-1) + 1
            x2 = min(run[run > peak], default=len(offset))
            print(
                f" {side} {leg}   offset {offset[peak]:+.2f}px"
                f"   luma dip {profile[peak]:.2f}   width {(x2 - x1) * 0.05:.2f}px"
            )
    return stair_lights(image, raw, second)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "crops", nargs="*", type=Path, help="raw A47152S-walls.png crops"
    )
    args = parser.parse_args()
    root = Path.cwd()
    data = subprocess.check_output(
        ["node", "--input-type=module", "-e", CAMERA], cwd=root, text=True
    )
    pose, lens = [np.array(a).reshape(4, 4).T for a in json.loads(data)]
    registered = projection(lens, pose)
    for i, trial in enumerate(OLD):
        fit = least_squares(lambda p, k=i: residual(registered, k, p), trial)
        print(f"tier {i + 1} fitted x, z, half-width (m)", fit.x.round(3))
    report("M68", registered, OLD)
    trial = least_squares(lambda p: error(projection(lens, pose, *p), OLD), [0, 1])
    print("alternative pan (deg), focal factor", trial.x.round(4))
    report("lens alone", projection(lens, pose, *trial.x), OLD)
    report("revised, unchanged lens", registered, NEW)
    references = [
        survey(root / f"public/photos/full/{plate}.jpg", second=plate == "A47153S")
        for plate in ["A47152S", "A47153S"]
    ]
    for crop in args.crops:
        edges = survey(crop, raw=True)
        for ref in references:
            delta = np.abs(edges - ref)
            print(
                f" plinth median {np.nanmedian(delta):.1f}px, {np.isfinite(delta).sum()}/{len(ref)} stations"
            )


if __name__ == "__main__":
    main()
