"""Joint A47136S fit in 900 px coordinates. See atlas/belgium.md.
+x points right along the facade. -z runs from the doors to the tower.
Residuals in each image axis are divided by the landmark uncertainty.
"""

import numpy as np
from scipy.optimize import least_squares


def project(p, x, y, z):
    a, d, b, h, f, cx, cy = p[:7]
    v = d - x * np.sin(a) - z * np.cos(a)
    return np.array(
        [cx + f * (x * np.cos(a) - z * np.sin(a) - b) / v, cy - f * (y - h) / v]
    )


def errors(p):
    a, d, b, h, f, cx, cy, D, T, w, TH, main, entry, E, EW, F, side, sw, S, H = p
    r = [
        (cx - 450) / 12,
        (cy - 335) / 48,
        (f - 895) / 210,
        (h - 1.65) / 0.26,
        (w - 11) / 3,
        (T - 9) / 2,
        (D - 40) / 1,
    ]

    def pair(x, y, z, X, Y, err=3):
        r.extend((project(p, x, y, z) - [X, Y]) / err)

    for t, X, Y in [(-1, 529, 179), (1, 724, 147)]:
        pair(w / 2 * t, TH, -D + T, X, Y)
        if t < 0:
            pair(w / 2 * t, 0, -D + T, 532, 501, 8)
    pair(w / 2, TH, -D, 765, 166)
    pair(w / 2, 0, -D, 758, 498, 6)
    for t, X, Y, U, V in [(-1, 183, 234, 183, 514), (1, 358, 200, 358, 520)]:
        pair(t * main / 2, H, -F, X, Y)
        pair(t * main / 2, 0.7, -F, U, V, 10)
    pair(main / 2, H, -F - S, 563, 260, 6)
    for t, X, Y, U, V in [(-1, 166, 319, 166, 513), (1, 325, 296, 325, 521)]:
        pair(t * EW / 2, E, 0, X, Y)
        pair(t * EW / 2, 0.7, 0, U, V)
    for z, X, Y, U, V in [
        (-side, 456, 280, 456, 513),
        (-side - 10, 575, 315, 575, 504),
    ]:
        pair(sw / 2, entry, z, X, Y, 5)
        pair(sw / 2, 0.7, z, U, V, 6)
    r.extend(
        [(F - 2) / 1, (S - 15) / 2, (sw - 16) / 2, (main - 12) / 1.5, (side - 4) / 2]
    )
    return r


x = least_squares(
    errors,
    [0.8, 40, 7, 1.65, 900, 450, 490, 40, 9, 14, 25, 12, 12, 11, 10, 2, 4, 16, 15, 16],
)
print("Azimuth, distance, offset, eye, focal, centre", x.x[:7].round(4))
print(
    "Length, tower depth, width, height, hall width, wing height, entry height and width, hall setback, wing setback and width, hall depth, cornice",
    x.x[7:].round(4),
)
p = x.x
a, d, b, h, f, cx, cy = p[:7]
rot = np.radians(-5.71)
v = d * np.sin(a) + b * np.cos(a)
u = -19.975 - (d * np.cos(a) - b * np.sin(a))
print(
    "World x, z, yaw, eye, vertical FOV, shift",
    41.83 + u * np.cos(rot) - v * np.sin(rot),
    -135.36 + u * np.sin(rot) + v * np.cos(rot),
    90 - np.degrees(a) - 5.71,
    h,
    np.degrees(2 * np.arctan(1900 * 900 / 2560 / 2 / f)),
    cy / (1900 * 900 / 2560) - 0.5,
)
