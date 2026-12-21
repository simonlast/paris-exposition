"""Plot 40. Native A45572S and A45532S, measured in the full 2560 × 1900 frames.
Each camera is X, absolute Y, Z, yaw, pitch, field of view in degrees, vertical shift.
Point order X, Y up, Z south. All distances in metres. No scans required.
"""

import numpy as np
from scipy.optimize import least_squares

np.set_printoptions(suppress=True, precision=4)


def xy(c, p):
    ox, oy, oz, yaw, pitch, fov, shift = c
    a, b, t = np.radians([yaw, pitch, fov / 2])
    x, y, z = np.array(p) - [ox, oy, oz]
    d = np.sin(a) * x - np.cos(a) * z
    return np.array([1280, 950 + shift * 1900]) + 950 / np.tan(t) / (
        np.cos(b) * d + np.sin(b) * y
    ) * np.array([np.cos(a) * x + np.sin(a) * z, np.sin(b) * d - np.cos(b) * y])


def marks(p):
    # Plan relative to centre of pavilion, not centroid of its box.
    axis, sill, light, cornice, statue, terrace, wingW, wingE, step, base = p[14:]
    for x, u, v, i, j in [
        (3.45, 1375, 1099, 349, 988),
        (2.55, 1466, 1097, 460, 994),
        (1.48, 1579, 1093, 586, 998),
        (1.05, 1627, 1091, 635, 1001),
        (0.86, 1648, 1088, 659, 1001),
        (-0.86, 1833, 1081, 831, 1008),
        (-1.05, 1854, 1078, 853, 1008),
        (-1.5, 1906, 1076, 894, 1011),
    ]:
        yield "light", [x, light, -10], (u, v), (i, j), 6, 6
    yield "corner", [4.15, terrace, -10], (1307, 922), (261, 735), 7, 10
    yield "sill", [0, sill, -10], (1740, 1352), None, 10, 8
    yield "farthest", [9.17, terrace, -4.98], (1071, 1007), None, 24, 22
    yield "ornament", [-3.4, statue, -9.3], (2125, 599), (1000, 552), 17, 14
    yield "shoulder", [-3.4, base, -9.3], (2125, 802), (1006, 757), 17, 15
    yield "far column", [-9.3, statue, -3.5], None, (1102, 675), 28, 16
    yield "west", [wingW, cornice, step], (2031, 564), (930, 494), 10, 8
    yield "east", [wingE, cornice, step], (1435, 633), (340, 388), 10, 8


def gmarks(axis):
    for i, (u, v, foot) in enumerate(
        [(272, 1067, 1336), (596, 1104, 1329), (842, 1129, 1327), (1045, 1148, 1324)]
    ):
        z = axis + 5.902 * (i - 2)
        yield "eave", [56.33, 7.363, z], (u, 733 + u * 0.226), 25, 12
        yield "crest", [56.22, 4.408, z], (u, v), 11, 13
        yield "edge", [56.38, 1.615, z], (u, foot), 17, 13
    yield "foot", [56.38, 0.634, axis - 5.902], (600, 1426), 18, 12


def tmarks():
    for i, (u, v) in enumerate([(1255, 590), (1478, 540), (1672, 583)]):
        yield (
            "tower",
            [-51.85 + [8, 8, -8][i], 30, 297.98 + [8, -8, -8][i]],
            (u, v),
            28,
            50,
        )
    yield "block", [-51.85, 0, 297.98], (1473, 1282), 28, 40


def residual(p, mode="both", show=False):
    c, d = p[:7], p[7:14]
    err = []

    def add(camera, tag, point, uv, su, sv, include=True):
        if uv is None:
            return
        out = xy(camera, point)
        if show:
            print(
                ("72" if camera is c else "32"),
                tag,
                *(round(x) for x in uv),
                np.round(out - uv, 1),
                "" if include else "held out",
            )
        if include:
            err.extend((out - uv) / [su, sv])

    for tag, q, u, v, s, t in marks(p):
        point = np.array(q) + [40.9, 0, 228.89]
        add(c, tag, point, u, s, t)
        add(d, tag, point, v, s, t)
    for row in gmarks(p[14]):
        add(c, *row, mode != "tower")
    for row in tmarks():
        add(d, *row, mode != "gallery")
    for j in range(len(p)):
        if j not in (0, 2, 3, 6, 7, 9, 10, 13):
            err.append((p[j] - initial[j]) / width[j])
    return err


initial = [
    33.88,
    1.72,
    191.28,
    157.42,
    0,
    35,
    0.185,
    55,
    2.32,
    199,
    228,
    0,
    35,
    0.15,
    229,
    1.6,
    4,
    8.65,
    8.35,
    5.7,
    -2.5,
    3,
    -9.3,
    6.6,
]
width = [
    0,
    0.20,
    0,
    0,
    0.35,
    5,
    0,
    0,
    0.29,
    0,
    0,
    0.35,
    5,
    0,
    5,
    0.25,
    0.25,
    0.45,
    0.3,
    0.3,
    0.21,
    0.21,
    0.18,
    0.3,
]


def solve(mode="both"):
    return least_squares(
        lambda p: residual(p, mode), initial, loss="soft_l1", f_scale=1.5
    ).x


if __name__ == "__main__":
    for mode in ["gallery", "tower", "both"]:
        p = solve(mode)
        print(mode, p)
        residual(p, mode, mode == "both")
        print(
            "tower",
            [(xy(p[7:14], q) - r).round(1).tolist() for _, q, r, a, b in tmarks()],
        )

    for i in (0, 1):
        camera = p[7 * i : 7 * i + 7]
        print(("72", "32")[i], "camera", camera.round(7).tolist())
        for name in ("light", None):
            errors = [
                xy(camera, np.array(xyz) + [40.9, 0, 228.89]) - q[i]
                for tag, xyz, *q in marks(p)
                if q[i] is not None and (name is None or tag == name)
            ]
            print(
                name or "pavilion",
                len(errors),
                "radial RMS",
                np.mean(np.sum(np.square(errors), axis=1)) ** 0.5,
            )
        for z in [204.57, 211.62]:
            print(
                "urn",
                z,
                [xy(camera, [45.03, y, z]).round(1).tolist() for y in [1.075, 2.35]],
            )
