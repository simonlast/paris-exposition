"""Left-window reflection in MAD Maciet 309-20-34. No image files or runtime dependencies."""

import numpy as np
from scipy.optimize import least_squares

# Native print pixels on both sides, ordered by ground, transom,
# inset ground, inset transom and main plaque head.
frame = np.array(
    [
        (272, 1598),
        (1734, 1650),
        (277, 527),
        (1734, 500),
        (857, 1571),
        (1192, 1585),
        (850, 608),
        (1187, 599),
        (263, 102),
        (1739, 47),
    ]
)
# X on alternating tile edges along four rows. First and final few
# samples disappear under the sloping glazed returns.
tiles = [
    [917, 983, 1050, 1116, 1183, 1250, 1318, 1386],
    [930, 993, 1059, 1124, 1189, 1255, 1321, 1387],
    [942, 1004, 1068, 1131, 1195, 1259, 1324, 1388],
    [953, 1015, 1077, 1138, 1201],
]
samples = [
    (i, j, u, 1619 - 13 * j + 0.038 * (u - 1000))
    for j, row in enumerate(tiles)
    for i, u in enumerate(row)
]
i, j, U, V = np.array(samples).T


def residual(p, principal_y):
    f, cx, cy, angle, D, ox, oy, H, h, w, d, wd, step, x0, z0 = p
    c, s = np.cos(angle), np.sin(angle)

    def project(x, y, z):
        a = c * (x - ox) + s * (z + D)
        t = c * (z + D) - s * (x - ox)
        return np.array([cx + f * a / t, cy - f * (y - oy) / t])

    predicted = [
        project(k * l, y, z)
        for l, z, y in [(w, 0, 0), (w, 0, h), (wd, d, 0), (wd, d, h), (w, 0, H)]
        for k in (-1, 1)
    ]
    edge = (predicted - frame) / np.repeat(
        [[9, 10], [10, 16], [8, 6], [8, 38], [12, 10]], 2, axis=0
    )
    tile = project(x0 + i * step, 0, z0 + j * step) - [U, V]
    # Wide priors, weak weight on differing rear transom heights.
    return np.r_[
        edge.ravel(),
        tile[0] / 1.8,
        tile[1] / 1.7,
        (cx - 1000) / 140,
        (cy - 868) / 170,
        (H - 3.24) / 0.14,
        (h - 2.31) / 0.14,
        (w - 1.625) / 0.045,
        (wd - 0.408) / 0.04,
        (z0 - 0.08) / 0.045,
        (oy - 1.55) / 0.2,
        [] if principal_y is None else [(cy - principal_y) / 0.01],
    ]


def measure(principal_y=None):
    p0 = [
        2900,
        1000,
        960,
        0.19,
        6,
        1.2,
        1.4,
        3.2,
        2.27,
        1.62,
        0.52,
        0.408,
        0.143,
        0,
        0.08,
    ]
    fit = least_squares(residual, p0, args=(principal_y,))
    f, cx, cy, angle, D, ox, oy, _H, _h, w, d, wd, step, _x0, _z0 = fit.x

    def bearing(u):
        return np.arctan((u - cx) / f) - angle

    def trace(u, change=0):
        slope = (d + change) / (w - wd)
        t = np.tan(bearing(u))
        x = (ox + t * (D + slope * w)) / (1 - t * slope)
        z = (x + w) * slope
        return x + (17 + z) * np.tan(bearing(u) + 2 * np.arctan(slope))

    lamp = ox + (D + 11.5) * np.tan(bearing(1254))
    lamp_z = 7.5 * 3.627 - 0.106 * 20.14
    print(
        "cy, f, eye Y, width, d, tile, turn",
        np.round([cy, f, oy, 2 * w, d, step, np.degrees(np.arctan(d / (w - wd)))], 3),
    )
    print(
        "lamp offset, implied axis, sign bounds and centre, ±60mm sensitivity at centre",
        np.round(
            [
                lamp,
                lamp_z - lamp,
                trace(478),
                trace(618),
                trace(759),
                trace(618, -0.06),
                trace(618, 0.06),
            ],
            2,
        ),
    )
    print(
        "frame U,V raw residual px",
        np.round(
            fit.fun[:20].reshape(10, 2)
            * np.repeat([[9, 10], [10, 16], [8, 6], [8, 38], [12, 10]], 2, axis=0),
            1,
        ).T,
    )


if __name__ == "__main__":
    for y in [None, 930, 1000, 1060, 1120]:
        measure(y)
