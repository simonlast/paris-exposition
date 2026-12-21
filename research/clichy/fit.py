"""Initial 960 × 712 stations from the bridge cap and Pomone. All Clichy points held out."""

from runpy import run_path
from pathlib import Path
import numpy as np
from scipy.optimize import least_squares

source = Path(__file__).resolve().parents[2] / "research" / "pomone-opening.py"
cs = run_path(str(source))


def p(c, x):
    return cs["project"](c, x) * [0.375, 712 / 1900]


def a(sign):
    return [
        cs["world"](270, sign * 2.95, 12.2, 5.3),
        cs["world"](270, sign * 7.135, 9.65, 7.135),
        cs["world"](270, sign * 4.2, 6, 10),
        cs["world"](270, sign * 2.87, 8.4, 8.2),
        cs["world"](270, sign * 1.57, 3.45, 9.92),
        cs["world"](270, sign * 1.57, 1.42, 9.92),
        cs["world"](225, sign * 1.6617, 12.2, 5.8336),
    ]


A = a(-1)
B = a(1)
marks = [
    ("pylon", [24.18, 18.99, 65.581], [54, 314], 4.5),
    ("sword", [22.53, 24.31, 65.801], [35, 270], 6),
    ("drumW", A[0], [154, 293], 4),
    ("drumR", B[0], [220, 284], 3),
    ("lipL", A[1], [84, 340], 3),
    ("lipR", B[1], [249, 324], 3),
    ("sillW", A[2], [81, 388], 6),
    ("insetW", A[3], [120, 354], 4),
    ("glazingL", A[4], [112, 414], 4),
    ("glazingR", B[4], [150, 413], 4),
    ("glazingFoot", B[5], [150, 454], 5),
]


def fit(rows=marks):
    def f(c):
        return np.hstack(
            [(p(c, x) - q) / s for _, x, q, s in rows]
            + [[(c[1] - 1.55) / 0.2, c[4] / 0.8, (c[5] - 36) / 6]]
        )

    return least_squares(f, [27, 1.55, 185, 24, 0, 36, 0.14], loss="soft_l1").x


stereo = [
    ("pylon", [24.18, 18.99, 65.581], [240, 327], 3),
    ("sword", [22.53, 24.31, 65.801], [222, 283], 5),
    ("drumW", A[0], [325, 324], 4),
    ("drumR", B[0], [380, 315], 4),
    ("drumS", B[6], [418, 317], 4),
    ("lipL", A[1], [268, 365], 3),
    ("lipR", B[1], [391, 354], 3),
    ("sillW", A[2], [262, 410], 5),
    ("sillE", B[2], [344, 404], 3),
    ("glazingL", A[4], [290, 431], 4),
    ("glazingR", B[4], [320, 430], 4),
    ("glazingFoot", B[5], [320, 462], 4),
]


def plane(c, u, v, h=0):
    a, b, t = np.radians([c[3], c[4], c[5] / 2])
    x = (u - 480) / (950 * 0.375) * np.tan(t)
    y = (v - 712 * (0.5 + c[6])) / 356 * np.tan(t)
    dx = np.sin(a) * (np.cos(b) + y * np.sin(b)) + x * np.cos(a)
    dy = np.sin(b) - np.cos(b) * y
    dz = -np.cos(a) * (np.cos(b) + y * np.sin(b)) + x * np.sin(a)
    return np.array([c[0] + (h - c[1]) * dx / dy, c[2] + (h - c[1]) * dz / dy])


def intersect(c, uv, d, vw):
    def ray(cc, mm):
        o = cc[:3]
        x, z = plane(cc, *mm)
        return np.array([x, 0, z]) - o

    a = ray(c, uv)
    b = ray(d, vw)
    k, l = np.linalg.lstsq(np.array([a, -b]).T, d[:3] - c[:3], rcond=None)[0]
    x = c[:3] + k * a
    y = d[:3] + l * b
    return 0.5 * (x + y), np.linalg.norm(x - y)


checks = [
    ("Bow lip", (309, 330), (405, 387)),
    ("Bow head", (310, 387), (406, 424)),
    ("Bow sill", (312, 476), (406, 483)),
    ("Spear group base", (181, 527), (310, 501)),
]
if __name__ == "__main__":
    stations = []
    for identifier, rows in [("A45590", marks), ("A45499S", stereo)]:
        c = fit(rows)
        loo = np.array([fit(rows[:i] + rows[i + 1 :]) for i in range(len(rows))])
        stations.append((c, loo))
        errors = np.array([p(c, x) - q for tag, x, q, s in rows])
        print(
            identifier,
            "camera",
            c.round(5),
            "radial RMS",
            np.sqrt(np.mean(np.sum(errors**2, axis=1))).round(2),
        )
        print("omit one, min/max", np.array([loo.min(0), loo.max(0)]).round(2))
        print("omit pylon", fit(rows[2:]).round(3))
    (c, loo), (d, loo2) = stations
    for name, uv, vw in checks:
        mid, err = intersect(c, uv, d, vw)
        points = np.array(
            [intersect(a, uv, d, vw)[0] for a in loo]
            + [intersect(c, uv, b, vw)[0] for b in loo2]
        )
        print(
            name,
            "XYZ",
            mid.round(2),
            "ray gap",
            round(err, 2),
            "omitted-one Z range",
            np.round([points[:, 2].min(), points[:, 2].max()], 2),
        )
    print(
        "spear, assuming Y=0 separately",
        plane(c, 181, 527).round(2),
        plane(d, 310, 501).round(2),
    )
    # Top corners on the left string, then the first right end. The
    # right high corners are screened by the inclined cheek.
    stairs = np.array(
        [
            (1426, 1407),
            (1473, 1386),
            (1521, 1366),
            (1570, 1345),
            (1619, 1325),
            (1665, 1308),
            (1535, 1419),
        ]
    ) * [960 / 2560, 712 / 1900]

    def error(q):
        x, z, run, rise, w = q
        noses = [[x + run * i, rise * (i + 1), z] for i in range(6)] + [
            [x, rise, z + w]
        ]
        return np.array([p(c, h) - mark for h, mark in zip(noses, stairs)])

    q = least_squares(lambda q: error(q).ravel(), [40, 158.5, 0.32, 0.15, 1.8]).x
    print("Stair X Z run rise width", q.round(4))
    print(
        "Fixed stair errors (pixels)",
        error([39.77, 158.77, 0.385, 0.125, 1.36]).round(2),
    )
    # Sill, head and cornice for each end at its three joint lines.
    for name, cam, x, z in [("A45590", c, 37.8, 149.45), ("A45499S", d, 36.9, 176.5)]:
        print(name, "projected seams")
        for u, v in [(0, 0), (2.13, 2.13), (5.13, 2.13)]:
            print(
                np.array(
                    [p(cam, [x + u, h, z + v]) for h in [0.816, 3.27, 4.918]]
                ).round(1)
            )
