"""Run from project root. Optional --companion, --render or --bank as in the study."""

import runpy
from argparse import ArgumentParser
from pathlib import Path

import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter
from scipy.optimize import least_squares

survey = runpy.run_path("research/bridge-survey/amours-close.py")
import june
from optics import LEON, WALKWAY, project, rays

size = survey["size"]
k = np.hypot(1.0, 0.1)


def bank(points):
    x, y, z = np.atleast_2d(points).T
    return np.column_stack(((x - 0.1 * (z - 56)) / k, y, (z + 0.1 * x - 56) / k))


def world(a, y, d):
    return np.column_stack(
        np.broadcast_arrays((a + 0.1 * d) / k, y, (d - 0.1 * a) / k + 56)
    )


def query(cam, pixels, axis, value):
    vectors = rays(cam, np.array(pixels), size)
    velocity = bank(vectors + [0, 0, 56])[:, axis]
    depth = (value - bank(cam[:3])[0, axis]) / velocity
    return bank(cam[:3] + vectors * depth[:, None])


def fit_edge(file):
    im = Image.open(file).convert("L").resize(size, Image.Resampling.BILINEAR)
    smooth = gaussian_filter(np.asarray(im, float), 1.6)
    y = np.arange(1310, 1780)
    x = np.rint(2500 - 0.55 * (y - 1240)).astype(int)
    region = x[:, None] + np.arange(-60, 61)
    peak = np.argmax(np.diff(smooth[y[:, None], region], axis=1), axis=1)
    x = region[np.arange(len(y)), peak]
    fit = least_squares(
        lambda p: x - p[0] - p[1] * (y - 1500), [2357, -0.55], loss="soft_l1", f_scale=3
    )
    med = np.median(abs(fit.fun))
    print(
        Path(file).name, "x at row 1500, slope", fit.x.round(4), "MAD px", round(med, 2)
    )
    return np.column_stack((fit.x[0] + fit.x[1] * (y - 1500), y))


def main():
    parser = ArgumentParser(description=__doc__)
    for option in ("companion", "render", "bank"):
        parser.add_argument("--" + option, type=Path)
    args = parser.parse_args()
    p = survey["solve"](2)
    print("eye a,y,d", bank(p[:3]).round(3))
    pixels = fit_edge("public/photos/full/A47104S.jpg")
    for omit in range(3):
        cp = survey["solve"](omit)
        print(
            "skip", omit, "coping a,y,d", query(cp, pixels[[0, -1]], 1, -5.73).round(3)
        )
    print("if old d, Y", query(p, pixels[[0, -1]], 2, -3.295)[:, 1].round(2))
    print("if rail, d", query(p, pixels[[0, -1]], 1, -4.95)[:, 2].round(3))
    print("old Y across arch rays", query(p, survey["arcs"], 2, -3.295)[:, 1].round(2))
    if args.companion:
        companion = fit_edge(args.companion)
        print("at same assumed pose", query(p, companion[[0, -1]], 1, -5.73).round(3))
    if args.render:
        capture = fit_edge(args.render)
        print(
            "abs dx, median / max",
            np.median(abs((capture - pixels)[:, 0])).round(2),
            np.max(abs((capture - pixels)[:, 0])).round(2),
        )
    projected = project(WALKWAY, world(-89.7, -6.8, np.array([-9.15, -11.935])), LEON)
    print("May model centre, then boat moved 2.785 m", projected.round(1))
    # June. First 12 nearer posts unaffected. Compare next seven
    # picked head positions, permitting a gap and interpolating the line.
    cam = june.fit(True)
    measured = np.array(
        [
            [1012, 1217],
            [1057, 1202],
            [1100, 1190],
            [1139, 1177],
            [1179, 1164],
            [1212, 1153],
            [1236, 1146],
        ],
        float,
    )
    posts = np.linspace(-63.2, -74.58, 8)
    marks = np.vstack((measured, [[1359, 1119], [1496, 1079], [1632, 1038]]))

    def describe(label, pixels):
        du, dv = np.diff(pixels, axis=0).T
        print(
            label,
            "step min/median, angle from horizontal",
            round(du.min(), 2),
            round(np.median(du), 2),
            round(np.median(np.rad2deg(np.arctan2(-dv, du))), 1),
        )

    describe("picked", measured)
    for name, start, stop in [
        ("M88", -74.58, -63.2),
        ("Q1", -74.58, -63.2),
        ("short", -74.58, posts[4]),
        ("Q2", -83.02, -63.2),
        ("fifth", -84.67, -63.2),
    ]:

        def d(a, start=start, stop=stop, name=name):
            return np.interp(
                a, [start, stop], [0.545 if name != "M88" else -2.24, -2.24]
            )

        points = project(cam, world(posts, -4.95, d(posts)), size)
        describe(name, points)
        print(
            "seven post RMS on provisional sequence",
            np.sqrt(np.mean(np.sum((points[:7] - measured) ** 2, axis=1))).round(2),
        )
        a = np.linspace(-90, -76.4, 200)
        quay = project(p, world(a, -5.73, d(a) - 1.055), size)
        plank = project(p, world(-76.04, -5.73, d(-75.47) - 0.86), size)
        print(
            "Sept edge min x below white plank, end x",
            quay[:, 0].min().round(1),
            plank[0, 0].round(1),
        )
        if np.all(np.diff(points[:, 0]) > 0):
            a = np.linspace(-43.47, -120, 1000)
            u, v = project(cam, world(a, -4.95, d(a)), size).T
            print(
                "June v residual over horizontal marks",
                (np.interp(marks[:, 0], u, v) - marks[:, 1]).round(1),
            )
    if args.bank:
        import sys

        sys.path.insert(0, str(Path("research/bridge-survey/axes").resolve()))
        from survey import bridge

        a, y, d = bank(bridge(np.load(args.bank))[:, :3]).T
        for station in [-110, -105, -100, -95, -90]:
            keep = (abs(a - station) < 1.5) & (y > -6.35) & (y < -5.8)
            print(
                station,
                "count, min/p01 d",
                np.sum(keep),
                np.quantile(d[keep], [0, 0.01]).round(3),
            )


if __name__ == "__main__":
    main()
