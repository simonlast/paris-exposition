"""Esther print. Camera from frame only, opposite signature withheld.
The mirrored René-Herbst plate 37 is matched on four strokes then six checks.
The structure opposite was not used to fit the Pleyel view.
"""

from pathlib import Path
import numpy as np
from scipy.optimize import least_squares
import sys

root = next(
    p
    for p in Path(__file__).resolve().parents
    if (p / "research/bridge-survey/optics.py").is_file()
)
sys.path.insert(0, str(root / "research/bridge-survey"))
from optics import project, rays

size = (487, 600)
glass = -8.49
station = 25.929
# Native pixels, print 37 and Esther respectively. T, R, H, N from the
# Siegel survey, followed by held-out S, B, E, H, É, N in that order.
# Overlap + watermarks mean at least a pixel of uncertainty per stroke.
stems = np.array(
    [
        [367, 183.4],
        [286.5, 197],
        [227.5, 206.7],
        [149, 219.2],
        [347, 187.1],
        [312.5, 193],
        [261.5, 201],
        [247, 203.6],
        [184, 213.5],
        [169, 216],
    ]
)


def letter_fit():
    a, b = np.polyfit(*stems[:4].T, 1)
    e = a * stems[:, 0] + b - stems[:, 1]
    print(
        "Herbst in Esther x=",
        a,
        "* x37 +",
        b,
        "RMS fit/check",
        np.sqrt(np.mean(e[:4] ** 2)),
        np.sqrt(np.mean(e[4:] ** 2)),
    )
    print(
        "  project x37 = 330 centre and 45/615 opening",
        a * 330 + b,
        a * np.array([45, 615]) + b,
    )
    return float(a * 330 + b), abs(a * 570)


def fit(width, principal=0, ring=False):
    # Y is local, zero = deck at Pleyel. Horizontal principal offset measured
    # from centre of scan. Permit independent vertical shift and free lens.
    def camera(t):
        d, u, y, theta, pitch, roll, f, shift = t
        return np.array(
            [
                glass + d,
                y,
                station - u,
                -90 + theta,
                pitch,
                roll,
                np.degrees(2 * np.arctan(300 / f)),
                shift,
            ]
        )

    def image(p, xyz):
        return project(camera(p), np.array(xyz), size) + [principal, 0]

    def error(t):
        picks = []
        for side, a, b, c in [
            (-1, (44, 55), (45, 201), (46, 521)),
            (1, (454, 113), (454, 225), (453, 486)),
        ]:
            for y, uv in [(3.41, a), (2.44, b), (0.415, c)]:
                picks.append(([glass, y, station - width * side / 2], uv))
        for y, uv in [(2.44, (373, 221)), (0.415, (374, 490))]:
            picks.append(([glass, y, station - width * 0.916 / 3.61], uv))
        res = (
            image(t, [c for c, u in picks]) - np.array([u for c, u in picks])
        ).ravel()
        if ring:
            points = [
                [
                    glass + 0.066,
                    1.113 + 0.286 * np.sin(a),
                    station - width * 1.358 / 3.61 - 0.286 * np.cos(a),
                ]
                for a in np.linspace(0, 2 * np.pi, 121)
            ]
            hoop = image(t, points)
            res = np.r_[
                res, hoop.min(axis=0) - [383, 354], hoop.max(axis=0) - [444, 426]
            ]
        return res

    solve = least_squares(error, [5, -2.3, 1.45, 21, 0, 0, 750, 0.1], x_scale="jac")
    assert solve.success
    return camera(solve.x), np.sqrt(np.mean(error(solve.x) ** 2))


def sightline(cam, x, y=287, principal=0, recess=0):
    return cam[:3] + rays(cam, np.array([[x - principal, y]]), size)[0] * (
        3 * glass - recess - cam[0]
    )


def trial():
    np.set_printoptions(suppress=True, precision=3)
    u, delta = letter_fit()
    w = 3.61 * 5.1 / 5.75
    for width, c, r in [
        (w, 0, False),
        (w, 0, True),
        (w - 0.04, 0, False),
        (w + 0.04, 0, False),
        (w, -20, False),
        (w, 20, False),
    ]:
        cam, error = fit(width, c, r)
        print(
            "width %.3f shift %3d ring %s -> frame RMS %.2f  z %.3f, h %.3f, sign span %.3f"
            % (
                width,
                c,
                r,
                error,
                *sightline(cam, u, principal=c)[[2, 1]],
                sightline(cam, u - delta / 2, principal=c)[2]
                - sightline(cam, u + delta / 2, principal=c)[2],
            )
        )
    cam, error = fit(w)
    print("local Y lens", cam)
    for d in [0, 0.25, 0.50]:
        print("recess", d, "Herbst", sightline(cam, u, recess=d)[2])
    print(
        "apparent panel x141 to 236",
        sightline(cam, 141)[2] - sightline(cam, 236)[2],
        "visible pier Z from right jamb x247 to next left jamb x313",
        sightline(cam, 247)[2],
        sightline(cam, 313)[2],
    )
    # Point criterion, no occlusion or optics emulation. This is a position
    # check, not an independent test of sign depth or vertical placement.
    print("Observed centre x%.2f. station candidates and pixel residuals:" % u)
    for z in [18.375, 21.25, 23.928, 20.6, 21.10, 21.30, 21.50]:
        px = project(cam, np.array([[3 * glass, 3.2, z]]), size)[0]
        print("  Z %.3f x %.2f delta %+.2f px" % (z, px[0], px[0] - u))


if __name__ == "__main__":
    trial()
