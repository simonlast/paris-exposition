"""Period station checks. Optional IGN subset read via axes/survey.py."""

import argparse
from pathlib import Path

import june
import numpy as np
import pc26
from axes.survey import TILE, bridge
from scipy.optimize import least_squares

# Native plate 1 reads on the east and west edges, south to north.
plan = np.array(
    [
        [1195, 1614, 1650],
        [1290, 1625, 1660],
        [1315, 1628, 1663],
        [1330, 1630, 1665],
        [1360, 1633, 1669],
        [1375, 1635.5, 1670],
        [1405, 1638.5, 1674],
        [1435, 1641.5, 1677.5],
        [1450, 1643.5, 1679],
    ]
)
# Prow-facing waterlines on surviving eastern cutwaters, approx. metres.
tips = np.array([[-214.6, -8, 62.9], [-218.2, -8, 26.8], [-222.4, -8, -9.1]])
mark = np.array([[347, 291], [588, 284]])
# Local axes of the PC26 stair, relative to the registered May hull.
a = np.deg2rad(2.83)
c, s = np.cos(a), np.sin(a)
rotation = np.array([[c, 0, -s], [0, 1, 0], [s, 0, c]])
origin = np.array(june.boat(3, 0, 0))


def local(world):
    return (world - origin) @ rotation.T


def stations(cam, d):
    # Only invert horizontal image coordinates, assuming projected water
    # heights and a signed displacement d from the northern retaining wall.
    def f(xs):
        ps = np.array([[x, -8, -56 - 0.1 * x + d * np.hypot(1, 0.1)] for x in xs])
        return pc26.project(cam, local(ps)) - [
            [795, 281],
            [993, 297],
            [1045, 307],
            [1310, 322],
        ]

    r = least_squares(lambda xs: f(xs)[:, 0], [-190, -150, -136, -110])
    return np.round(r.x, 1), np.round(f(r.x)[:, 1], 1)


def cameras():
    slopes = np.polyfit(plan[:, 0], plan[:, 1:], 1)[0] - 0.009
    print(
        "Plumet slopes",
        slopes.round(4),
        "plan width m",
        np.mean(plan[:, 2] - plan[:, 1]) * 0.47,
    )
    print("June native southern, central, northern pier tips")
    print(june.project(june.fit(), tips, (2560, 1900)).round(1))
    for d in [1.21, 1.256, 1.297]:
        cam = pc26.fit(d)

        def distant(v):
            return pc26.project(v, local(tips[1:])) - mark

        def pots(v, spacing=d):
            return pc26.project(v, pc26.layout(spacing)) - pc26.OBS

        def loss(v):
            return np.r_[
                pots(v).ravel() / 3,
                (distant(v) / [6, 3]).ravel(),
                v[5] / 2,
                (v[6] - 1400) / 600,
            ]

        for tag, v in [("pot-only", cam), ("with piers", least_squares(loss, cam).x)]:
            print(
                tag,
                "pot RMS",
                round(np.sqrt(np.mean(np.sum(pots(v) ** 2, axis=1))), 2),
                "pier delta",
                distant(v).round(1).tolist(),
            )
            print("X m and vertical errors px", *stations(v, 12))


def survey(path):
    if not path.exists():
        import laspy

        lo, hi = [649372, 6862772, 24], [649449, 6862919, 43]
        with laspy.CopcReader.open(TILE, http_num_threads=2) as tile:
            p = tile.query(
                bounds=laspy.copc.Bounds(mins=np.array(lo), maxs=np.array(hi))
            )
            np.save(
                path,
                np.column_stack(
                    (
                        p.x,
                        p.y,
                        p.z,
                        p.classification,
                        p.point_source_id,
                        p.synthetic,
                        p.withheld,
                        p.return_number,
                    )
                ),
            )
    x, y, z, cl, *_ = bridge(np.load(path)).T
    for _, _, station in tips:
        m = (abs(z - station) < 6) & (abs(y + 6) < 1) & (x > -230) & (x < -204)
        print(
            "Pier, eastmost X, median Z",
            m.sum(),
            round(x[m].max(), 2),
            round(np.median(z[m]), 2),
        )
    Z = np.arange(-27, 72, 2)
    edges = np.array(
        [
            np.percentile(
                x[(cl == 17) & (abs(z - j) < 1) & (x < -212) & (x > -255)], [1, 99]
            )
            for j in Z
        ]
    )
    fit = np.polyfit(Z - 27, edges, 1)
    print(
        "Slopes and X at z27",
        fit.round(4),
        "RMS",
        np.std(edges - (Z[:, None] - 27) * fit[0] - fit[1], axis=0).round(3),
    )
    m = (cl == 17) & (abs(z - 38.44) < 1.3)
    print(
        "May eye east edge X and pavement Y",
        np.percentile(x[m], 99),
        np.median(y[m & (abs(x + 225) < 0.8)]),
    )


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--survey", type=Path, help="IGN .npy path, fetch if absent")
    args = parser.parse_args()
    cameras()
    if args.survey:
        survey(args.survey)
