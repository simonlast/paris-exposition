"""Joint pinhole estimate for the Pavillon du Gant. Run beside pomone-opening.py.

X east, Y up, Z south. Yaw, pitch and vertical field in degrees, shift as
a fraction of the 1900 pixel plate height. The first two mark sets were
read on 950 pixel wide derivatives, the last two on native 2560 x 1900.
Building parameters in order:
X, south wall Z, width, depth, eave, rise, landing, porch projection,
porch width and height, door head, case projection, case centre spacing
from the middle, opening half-width, sill, lintel and top step above eave.
Priors are loose stabilizers in metres or camera units. The 13 reused
Pomone controls transfer scale. The September crest is disputed and its
sensitivity is reported with and without it, never silently dropped.
"""

import numpy as np
from scipy.optimize import least_squares
from pathlib import Path
from runpy import run_path
from types import SimpleNamespace

marks = SimpleNamespace(**run_path(str(Path(__file__).with_name("pomone-opening.py"))))
pp, _ = marks.fit(marks.anchors)
cam = [
    [15, 1.5, 157, -10, 0, 38, 0.028],
    [14, 1.55, 177, -7, 0, 40, 0.197],
    list(pp),
    [1, 1.55, 145, 59, 0, 36, 0.23],
]
init = np.array(
    [
        16.7,
        137,
        8.1,
        13.7,
        6.3,
        0.62,
        0.74,
        1.44,
        3.3,
        4.04,
        3.2,
        0.88,
        1.33,
        1.43,
        0.89,
        1.83,
        0.18,
    ]
    + sum(cam, [])
)


def controls(p):
    x, z, w, d, h, r, s, t, a, u, b, v, l, m, n, q, j = p[:17]
    rows = []

    def add(i, key, X, Y, Z, U, V, eps=8):
        rows.append(
            (
                i,
                key,
                [X, Y, Z],
                np.array([U, V]) * 2560 / 950 if i < 2 else np.array([U, V]),
                eps * 2560 / 950 if i < 2 else eps,
            )
        )

    for sg in [-1, 1]:
        X = x + sg * w / 2
        add(0, "near", X, h, z, 440 if sg < 0 else 818, 134 if sg < 0 else 123, 5)
        add(0, "far", X, h, z - d, 512 if sg < 0 else 755, 213 if sg < 0 else 212, 7)
        add(0, "floor", X, s, z, 440 if sg < 0 else 815, 413 if sg < 0 else 406, 8)
        add(1, "gable", X, h, z, 319 if sg < 0 else 524, 374, 4)
        add(1, "foot", X, 0, z, 319 if sg < 0 else 524, 526, 6)
        add(1, "frame", x + sg * a / 2, u - 0.56, z + t, 375 if sg < 0 else 466, 446, 4)
        add(
            2,
            "arch",
            x + sg * a / 2,
            u - 0.56,
            z + t,
            313 if sg < 0 else 648,
            831 if sg < 0 else 837,
            10,
        )
        add(
            2,
            "rise",
            x + sg * (a / 2 - 0.56),
            u,
            z + t,
            382 if sg < 0 else 573,
            757 if sg < 0 else 768,
            11,
        )
        add(2, "door", x + sg * 0.46, s, z + 0.078, 397 if sg < 0 else 494, 1156, 8)
        add(
            2,
            "door",
            x + sg * 0.46,
            b,
            z + 0.078,
            397 if sg < 0 else 494,
            838 if sg < 0 else 844,
            8,
        )
        add(1, "door", x + sg * 0.46, b, z + 0.078, 408 if sg < 0 else 432, 450, 4)
    add(0, "ridge", x, h + r, z, 630, 106, 6)
    add(1, "ridge", x, h + r, z, 421, 354, 4)
    add(2, "ridge", x, h + r, z, 325, 449, 10)
    add(2, "gable", x + w / 2, h, z, 878, 537, 12)
    add(2, "return", x + w / 2, 0, z, 878, 1220, 18)
    add(1, "door sill", x, s, z + 0.078, 420, 512, 4)
    add(1, "SW", -24.196, 18.99, 70.743, 52, 327, 5)
    add(1, "SE", 24.18, 18.99, 65.581, 521, 327, 4)
    add(0, "SW", -24.196, 18.99, 70.743, 169, 152, 4)
    add(0, "SE", 24.18, 18.99, 65.581, 752, 148, 4)
    add(0, "NE", 24.211, 18.99, -70.762, 690, 275, 7)
    for point in marks.anchors:
        add(2, "Pomone", *marks.world(*point[:4]), *point[4:], 8)
    for sg in [-1, 1]:
        for i in [-1, 1]:
            X = x - w / 2 - v
            Z = z - d / 2 + sg * l
            add(
                3,
                "case lintel",
                X,
                q,
                Z + i * m,
                ((232 if i < 0 else 460) if sg < 0 else (720 if i < 0 else 1030)) + 96,
                1232,
                9,
            )
            add(
                3,
                "case sill",
                X,
                n,
                Z + i * m,
                ((232 if i < 0 else 460) if sg < 0 else (720 if i < 0 else 1030)) + 96,
                1368,
                10,
            )
            add(
                3,
                "step",
                X,
                h + j,
                Z + i * 0.85,
                ((244 if i < 0 else 380) if sg < 0 else (754 if i < 0 else 932)) + 96,
                ((193 if i < 0 else 174) if sg < 0 else (111 if i < 0 else 84)) + 510,
                13,
            )
    add(3, "street corner", x - w / 2, h, z, 1465, 553, 12)
    add(3, "street corner", x - w / 2, 0, z, 1465, 1502, 14)
    add(3, "front corner", x - w / 2, h, z - d, 191, 754, 22)
    add(3, "front corner", x - w / 2, 0, z - d, 191, 1448, 24)
    add(3, "far corner", x + w / 2, h, z, 1935, 729, 25)
    add(3, "entry top", x - a / 2 + 0.56, u, z + t, 1781, 936, 14)
    add(3, "entry top", x + a / 2 - 0.56, u, z + t, 1883, 951, 14)
    return rows


def resid(p, omit=False):
    c = p[17:].reshape(4, 7)
    es = []
    for i, key, xyz, mark, eps in controls(p):
        proj = marks.project(c[i], xyz)
        if omit and i == 2 and key == "ridge":
            continue
        es.extend((proj - mark) / eps)
    for i in range(4):
        es.extend(
            [
                (c[i, 1] - 1.57) / 0.18,
                c[i, 4] / 0.8,
                (c[i, 5] - 39) / 4,
                (c[i, 6] - 0.09) / 0.22,
            ]
        )
    es.extend(
        (p[:17] - init[:17])
        / [
            2.5,
            6,
            1.7,
            3,
            0.92,
            0.22,
            0.13,
            0.61,
            0.44,
            0.44,
            0.36,
            0.4,
            2,
            0.34,
            0.15,
            0.28,
            0.25,
        ]
    )
    return np.array(es)


def solve(omit):
    return least_squares(
        resid, init, args=(omit,), loss="soft_l1", f_scale=2, x_scale="jac"
    ).x


def report(p):
    cameras = p[17:].reshape(4, 7)
    print("x, rear Z, width, length, eave, roof rise", np.round(p[:6], 3))
    for i, name in enumerate(("A73791X", "A45593S", "A47096S", "A47967S")):
        camera = cameras[i]
        print(name, "camera", np.round(camera, 5))
        out = []
        for q, key, point, target, _ in controls(p):
            if i != q:
                continue
            delta = marks.project(camera, point) - target
            if i == 2 and key == "ridge":
                disputed = np.sum(delta**2)
                print("  disputed ridge delta", np.round(delta, 1))
            else:
                out.append(np.sum(delta**2))
        print("  radial RMS", len(out), round(float(np.sqrt(np.mean(out))), 2))
        if i == 2:
            print("  full RMS", round(np.sqrt(np.mean(out + [disputed])), 2))


if __name__ == "__main__":
    print("Joint solution including disputed ridge")
    report(solve(False))
    print("Sensitivity to removing disputed ridge")
    report(solve(True))
