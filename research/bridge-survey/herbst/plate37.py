"""René Herbst 37. Partial lens from framing, baluster scale and phase.

All measurements are in the embedded 665 x 814 print, x right, y down.
Only the table of coordinates is needed. Use a positive reproduction of
Napolitano fig. 8 for visual comparison. The print is not distributed.
"""

import json
import sys
from pathlib import Path

import numpy as np
from scipy.optimize import least_squares

root = next(
    p
    for p in Path(__file__).resolve().parents
    if (p / "research/bridge-survey/optics.py").exists()
)
sys.path[:0] = [
    str(root / "research/bridge-survey"),
    str(root / "research/bridge-survey/herbst"),
]
import reflection
from optics import project, rays

size = (665, 814)
H = 0.93 - 0.60 * 0.018 - 0.174  # deck(0,20.60)
station = 21.06
neck_u = np.array([225.5, 298, 334.5, 401, 419])
indices = [2, 6, 8, 10, 11]


def sequence():
    # src/places/bridge/bridgeIron.ts and bridgeSurvey.ts. Iron seats, not shop dimensions.
    for k in (5.5, 6.5):
        start = 3.627 * k + (0.49 if k == 5.5 else 0.255)
        for j in range(9):
            b = start + (0.5 + j) * (3.627 - 0.49 - 0.255) / 9
            h = np.interp(b, [15, 20, 25, 30], [1.015, 0.93, 0.84, 0.755]) - 0.255 - H
            yield [20.14 - 0.0065 * b, h + 1.10, b - 0.106 * 20.14]


rail = np.array(list(sequence()))


def solve(width=3.265, principal=0, sign=0.22, recess=0.76, absolute=True, subset=None):
    # Freeze the proposed shell dimensions at first fit. The shop was
    # subsequently modelled to the print. Do not refit a revised mesh.
    pairs = [
        (width, 0.214, 0, 44, 615, 744.5, 1),
        (width, 3.554, 0, 45, 615, 178, 1),
        (3.265, 2.86, sign, 48, 614, 301, 0.4),
        (3.265, 3.265, sign, 46, 614, 233, 0.4),
        (2.59, 2.765, recess, 125, 531, 330, 0.45),
        (2.59, 0.285, recess, 124, 531, 708, 0.45),
    ]
    frame = [
        ([8.5 + d, h, station + s * w], [x, y], weight)
        for w, h, d, l, r, y, weight in pairs
        for s, x in [(-0.5, l), (0.5, r)]
    ]
    xyz, uv, wt = [np.array(a) for a in zip(*frame)]

    def camera(t):
        d, z, y, a, r, f, v, pitch = t
        return np.array(
            [
                8.5 - d,
                y,
                station + z,
                90 + a,
                pitch,
                r,
                np.degrees(2 * np.arctan(407 / f)),
                v / 814 - 0.5,
            ]
        )

    def residual(t):
        def image(p):
            return project(camera(t), p, size) + [principal, 0]

        dx = image(rail)[indices, 0] - neck_u
        if subset is not None:
            dx = dx[subset]
        # Subtracting the mean allows a free baluster phase.
        if not absolute:
            dx -= dx.mean()
        dy = image(rail + [0, 0.17, 0])[[2, 6, 11], 1] - [527, 530, 533]
        base = image(rail - [0, 0.735, 0])[[2, 6], 1] - [580, 582]
        # Near-vertical lines, visible iron and softer uncertain reveals.
        return np.r_[
            ((image(xyz) - uv) * wt[:, None]).ravel(),
            2 * dx,
            2 * dy,
            base,
            8 * t[4],
            20 * t[7],
        ]

    result = least_squares(residual, [5.75, 0, 1.6, 0, 0, 965, 510, 0], x_scale="jac")
    assert result.success
    p = camera(result.x)
    return p, project(p, xyz, size) + [principal, 0] - uv


def to_lens(c):
    x, y, z, yaw, pitch, roll, fov, shift = c
    ground = 0.93 - 0.018 * (z - 20) - 0.174 + 0.044
    return {
        "id": "Herbst-37",
        "x": x,
        "z": z,
        "y": 1.62,
        "eye": H + y - ground,
        "yaw": yaw,
        "pitch": pitch,
        "roll": roll,
        "fov": fov,
        "shift": shift,
        "aspect": size[0] / size[1],
    }


def cut(cam, x, y, d, principal=0):
    # Coordinates in metres from avenue mouth, horizontal to the south.
    p = cam[:3] + rays(cam, np.array([[x - principal, y]]), size)[0] * (
        8.5 + d - cam[0]
    )
    return np.array([p[2] - station, p[1]])


def image(cam, x, y, d):
    return project(cam, np.array([[8.5 + d, y, station + x]]), size)[0]


def rms(e):
    return np.sqrt(np.mean(e * e))


def report():
    c, resid = solve()
    np.set_printoptions(suppress=True, precision=3)
    print(json.dumps(to_lens(c)))
    print(
        "mouth, board, inner frame unweighted RMS per coordinate (px)",
        [round(float(rms(e)), 2) for e in np.split(resid, 3)],
    )
    print("calibration x differences", project(c, rail, size)[indices, 0] - neck_u)
    s = solve(subset=[0, 1, 3])[0]
    print(
        "omit x334.5 and 419 in fit, resulting dx",
        (project(s, rail, size)[indices, 0] - neck_u)[[2, 4]],
    )
    print("Z widths and planes inferred at nominal shell")
    for d in [0.047, 0.22]:
        print("title ends", d, cut(c, 94, 256, d), cut(c, 567, 290, d))
    for d in [0.76, 5.51]:
        print(
            "baluster cuts at",
            d,
            "for 225.5,298,334.5,401,419,437",
            [round(float(cut(c, u, 546, d)[0]), 3) for u in [*neck_u, 437]],
        )
    print(
        "stile checks (calibrated afterwards)",
        image(c, -0.79, 2.765, 0.76),
        image(c, 0.748, 0.285, 0.76),
    )
    print("Sensitivity. Delta camera X,Z,deck-relative Y,FOV. Title width at d.047")
    for args in [
        {},
        {"width": 3.225},
        {"width": 3.305},
        {"sign": 0.06},
        {"recess": 0.61},
        {"recess": 0.91},
        {"principal": -20},
        {"principal": 20},
        {"absolute": False},
    ]:
        s, _ = solve(**args)
        q = args.get("principal", 0)
        print(
            args,
            (s - c)[[0, 2, 1, 6]],
            round(
                float(cut(s, 567, 290, 0.047, q)[0] - cut(s, 94, 256, 0.047, q)[0]), 4
            ),
        )
    # Ten visible strokes in plate 37 and in the Pleyel print. The latter
    # is excluded from the direct lens fit. It informed the original shop
    # station and is therefore a consistency check, not a blind test.
    a, b = reflection.stems.T
    nominal = 3.61 * 5.10 / 5.75
    print(
        "Pleyel lens, title plane, scale, predicted stroke x errors and centre shift (px)"
    )
    for w, r in [
        (nominal, False),
        (nominal, True),
        (nominal - 0.04, False),
        (nominal + 0.04, False),
    ]:
        p, _ = reflection.fit(w, ring=r)
        for d, k in [(0.047, 1), (0.22, 1), (0.047, 0.97), (0.047, 1.03)]:
            # Hold physical lettering from the near-face hypothesis fixed.
            # Reflect an east wall at 8.5+d through the actual Pleyel glass.
            z = np.array([cut(c, u, 273, 0.047)[0] for u in a])
            xyz = np.column_stack(
                [
                    np.full_like(z, 2 * reflection.glass - 8.5 - d),
                    np.full_like(z, 3.035 + (25.16 - 20.6) * 0.018),
                    station + k * z,
                ]
            )
            err = project(p, xyz, reflection.size)[:, 0] - b
            print(
                f"{w:5.3f} ring {int(r)} d {d:5.3f} k {k:.2f} RMS {rms(err):4.2f} "
                f"signed {err.mean():+5.2f} centred RMS {err.std():4.2f}"
            )


if __name__ == "__main__":
    if "--lens" in sys.argv:
        print(json.dumps(to_lens(solve()[0])))
    else:
        report()
