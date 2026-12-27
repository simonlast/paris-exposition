"""Maciet 309-19-15, 2000 x 1275 original. Positive image y down.
World coordinate convention of src/app/world.ts. All numbers in metres or degrees.
Run with NumPy and SciPy, no image dependency or renderer needed.
"""

from math import sin, cos, tan, radians
import numpy as np
from scipy.optimize import least_squares

np.set_printoptions(suppress=True, precision=4)
W, H = 2000, 1275
X, Z = 8.5, -38.5
SILL = 0.4315 + 0.20
# Four stones bounding the two openings, including allowance for shadows.
jamb = np.array(
    [
        [(44, 528), (63, 1243)],
        [(871, 489), (875, 1243)],
        [(965, 484), (973, 1237)],
        [(1933, 439), (1923, 1254)],
    ]
)
# The top and underside of the shared cornice and the relief panels.
cornice = [
    (24, 109),
    (200, 153),
    (424, 181),
    (589, 158),
    (771, 109),
    (912, 43),
    (1100, 91),
    (1324, 114),
    (1534, 95),
    (1780, 32),
]
underside = [
    (43, 226),
    (180, 304),
    (380, 351),
    (526, 346),
    (730, 286),
    (915, 182),
    (1106, 273),
    (1310, 301),
    (1509, 280),
    (1705, 221),
    (1916, 97),
]
lights = np.array(
    [
        [
            (44, 197),
            (79, 217),
            (116, 233),
            (155, 248),
            (195, 260),
            (240, 272),
            (278, 281),
            (319, 288),
            (366, 293),
            (410, 294),
            (454, 292),
            (501, 286),
            (545, 277),
            (589, 265),
            (635, 250),
            (680, 235),
            (724, 218),
            (770, 197),
            (813, 176),
            (856, 155),
            (898, 146),
        ],
        [
            (928, 149),
            (970, 167),
            (1013, 182),
            (1056, 195),
            (1100, 205),
            (1145, 213),
            (1193, 220),
            (1240, 227),
            (1288, 232),
            (1338, 236),
            (1392, 237),
            (1445, 234),
            (1498, 228),
            (1549, 212),
            (1602, 199),
            (1655, 185),
            (1707, 169),
            (1758, 150),
            (1809, 127),
            (1857, 102),
            (1910, 72),
        ],
    ]
)


def frame(c):
    x, y, z, yaw, pitch, fov, shift, roll = c[:8]
    a, b, r = map(radians, [yaw, pitch, roll])
    look = np.array([sin(a) * cos(b), sin(b), -cos(a) * cos(b)])
    right = np.array([cos(a), 0, sin(a)])
    up = np.cross(right, look)
    return (
        np.array([x, y, z]),
        np.array([right * cos(r) + up * sin(r), right * sin(r) - up * cos(r), look]),
        np.array([1000, 637.5 + shift * H]),
        637.5 / tan(radians(fov) / 2),
    )


def project(c, P):
    o, R, p, f = frame(c)
    v = (np.array(P) - o) @ R.T
    return p + f * v[..., :2] / v[..., 2, None]


def hit(c, p, x=X):
    o, R, ctr, f = frame(c)
    v = (np.array(p) - ctr) / f @ R[:2] + R[2]
    return o + (x - o[0]) * v / v[..., 0, None]


def chart(c, p, x=X):
    return (hit(c, p, x) - [X, 0.4315, Z])[..., [2, 1]]


def rail(c):
    # A ray to the balustrade crosses the skewed row at x approximately 20.4.
    o = hit(c, [690, 997], 20.4)
    b = (o[2] + 0.106 * 20.4) / (1 - 0.0065 * 0.106)
    h = np.interp(-b, [30, 35, 40, 45, 50], [0.755, 0.665, 0.58, 0.465, 0.345])
    a = project(c, [[20.4, h + dy, o[2]] for dy in [1.015, 0.84, 0.11, -0.15]])
    q = project(
        c, [[20.4, h + 0.32, o[2] + dz] for dz in [0, (3.627 - 0.255 - 0.49) / 9]]
    )
    return np.r_[a[:, 1], q[1, 0] - q[0, 0]]


def err(c, mode="baseline"):
    x, y, z, yaw, pitch, fov, shift, roll, span, half, head, belt, center = c
    u = Z + center + np.array([-span, -half, half, span])
    p = project(c, [[X, head, a] for a in u])
    # datum for each sill reflects ~10 cm of deck rise between stalls
    s = project(c, [[X, SILL + 0.018 * (a - Z), a] for a in u])
    j = np.array(
        [
            p[:, 0]
            + (jamb[:, 1, 1] - p[:, 1]) * (s[:, 0] - p[:, 0]) / (s[:, 1] - p[:, 1]),
            jamb[:, 1, 1],
        ]
    ).T
    l = project(c, [[X, head + belt, a] for a in u])
    e = [
        *((p - jamb[:, 0]) / [6, 5]).ravel(),
        *((j - jamb[:, 1]) / [6, 5]).ravel(),
        *((l[:, 1] - [459, 418, 412, 366]) / 6),
        *((s[:, 1] - [1257, 1260, 1256, 1263]) / 10),
    ]
    e += [
        (center / 0.055),
        ((span - 4.90) / 0.17),
        ((head - 4.10) / 0.19),
        (roll / 0.80),
        (pitch / 1.40),
        ((y - 2.01) / 0.17),
        (project(c, [X, head + belt + 0.02, Z + center])[0] - 918) / 5,
    ]
    e += list((rail(c) - [997, 1005, 1048, 1069, 17.5]) / [7, 7, 7, 7, 2])
    if mode == "pier edges":
        e += [(span - 5.01) / 0.002]
    if mode == "retain head":
        e += [(head - 4.13) / 0.002]
    if mode == "retain generic":
        e += [(head - 4.13) / 0.002, (span - 4.8335) / 0.002, (half - 0.9165) / 0.002]
    return e


def solve(mode="baseline"):
    return least_squares(
        lambda c: err(c, mode),
        [3, 2.01, -37, 84, -0.5, 62, 0.213, -0.33, 4.93, 0.24, 4.2, 0.37, 0],
    ).x


if __name__ == "__main__":
    for m in ("retain generic", "pier edges", "baseline", "retain head"):
        c = solve(m)
        print(
            m,
            c.round(4),
            "width",
            round(c[8] - c[9], 3),
            "rail",
            rail(c),
            "jamb rms",
            np.sqrt(np.mean((np.array(err(c))[:8] * np.tile([6, 5], 4)) ** 2)),
        )
    for depth in [0, 0.1, 0.3, 0.5, 0.7, 1.82, 3.64, 5.5, 11.9]:
        print(
            "depth",
            depth,
            chart(c, [[619, 780], [659, 997], [730, 997], [765, 1170]], X + depth),
        )
    print("sill", chart(c, [[65, 1258], [873, 1260], [978, 1259], [1923, 1265]]))
    print("head", chart(c, jamb[:, 0]))
    print("coping", chart(c, cornice, X - 0.05))
    print("undertie", chart(c, underside, X - 0.05))
