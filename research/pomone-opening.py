"""September transfer fit from Pomone corners. Local 270-degree wing, dimensions in metres.

All marks in original unrotated A45587S and A47096S at 2560 x 1900.
These stations must not drive a shader or a view-dependent displacement.
"""

import numpy as np
from scipy.optimize import least_squares

JUNE = [35.5898, 1.54069, 143.3068, 18.8583, -0.09692, 38.03682, 0.24063]
SEED = [12.831, 1.494, 155.577, 29.208, 0.086, 41.163, 0.056]


def world(side, u, y, d):
    a = np.radians(-135 - side)
    return [
        40.08 + u * np.cos(a) + d * np.sin(a),
        y,
        110.92 - u * np.sin(a) + d * np.cos(a),
    ]


def project(p, xyz):
    ox, oy, oz, yaw, pitch, fov, shift = p
    a, b, c = np.radians([yaw, pitch, fov / 2])
    x, y, z = np.subtract(xyz, [ox, oy, oz])
    w = np.sin(a) * x - np.cos(a) * z
    q = np.array([np.cos(a) * x + np.sin(a) * z, np.sin(b) * w - np.cos(b) * y])
    return [1280, 950 * (1 + 2 * shift)] + 950 / np.tan(c) * q / (
        np.cos(b) * w + np.sin(b) * y
    )


# Independent building edges. No opening, title or centre lines in the fit.
anchors = [
    (270, -2.95, 12.20, 5.30, 1145, 499),
    (270, 2.95, 12.20, 5.30, 1470, 484),
    (225, (5.3 - 2.95) / np.sqrt(2), 12.2, (5.3 + 2.95) / np.sqrt(2), 1606, 504),
    (270, -7.135, 9.65, 7.135, 906, 629),
    (270, 7.135, 9.65, 7.135, 1689, 591),
    (270, 4.2, 6, 10, 1490, 787),
    (270, 2.87, 8.4, 8.2, 1436, 671),
    (180, -4.2, 6, 10, 1860, 808),
    (180, -2.87, 8.4, 8.2, 1768, 690),
    (270, -2.87, 8.4, 8.2, 1105, 678),
    (270, -4.2, 6, 10, 1015, 800),
    (270, 2.87, 8.24, 8.2, 1436, 679),
    (270, -2.87, 8.24, 8.2, 1105, 685),
]


def fit(a):
    def residual(p):
        return np.hstack(
            [project(p, world(*row[:4])) - row[4:] for row in a]
            + [[8 * (p[1] - 1.56), 5 * p[4], 200 * (p[6] - 0.055)]]
        )

    p = least_squares(residual, SEED, loss="soft_l1", f_scale=5).x
    e = residual(p)[:-3].reshape(-1, 2)
    return p, float(np.sqrt(np.sum(e**2) / len(a)))


def back(p, mark, d):
    return least_squares(lambda xy: project(p, world(270, *xy, d)) - mark, [0.0, 4.0]).x


# Lower lines, exposed tips. September has a large foreground obstruction.
# All controls below are withheld from the September architecture fit.
checks = [
    # label / pixel in June / pixel in Sept / app. old extent / new
    ("wall cut", (154, 1072), (1342, 897), (2.751, 4.47, 9.92), (1.57, 4.24, 9.92)),
    (
        "last E top",
        (156, 1040),
        (1344, 880),
        (2.317, 5.105, 9.95),
        (1.600, 4.51, 9.928),
    ),
    ("mullion", (89, 1080), (1295, 898), (2.16, 4.45, 9.96), (0.775, 4.24, 9.899)),
    ("upper step", (200, 731), (1296, 721), None, (0.27, 7.55, 8.12)),
]

if __name__ == "__main__":
    np.set_printoptions(precision=2, suppress=True)
    sept, err = fit(anchors)
    print("provisional station", sept, "radial RMS", round(err, 2))
    loo = [fit(anchors[:i] + anchors[i + 1 :])[0] for i in range(len(anchors))]
    for name, a, b, old, new in checks:
        print(
            name,
            "June / September unprojected on face",
            back(JUNE, a, new[2]),
            back(sept, b, new[2]),
        )
        for p, obs in [(JUNE, a), (sept, b)]:
            print(
                "   measured",
                obs,
                "previous",
                project(p, world(270, *old)) if old else "absent",
                "proposed",
                project(p, world(270, *new)),
            )
        uv = np.stack([project(p, world(270, *new)) for p in loo])
        print("   September range removing one anchor", uv.min(axis=0), uv.max(axis=0))
    print("June physical rail heights at column x120")
    for y in [1163, 1226, 1334, 1379]:
        print(y, back(JUNE, (120, y), 9.875))


def measure(paths):
    import sys
    from pathlib import Path

    from PIL import Image
    from scipy.ndimage import map_coordinates

    # Fixed salon crop. Both native exposures inform the fit. See M76
    # for the 14-patch registration of 88 to 87. Right/bottom exclusive.
    y, x = np.mgrid[525:1390, 85:1378]
    bcoords = [
        y - 4.7172 - 0.0026891 * x - 0.0001429 * y,
        x + 10.7916 + 0.0004684 * x + 0.0021078 * y,
    ]
    fields = [
        (202, 1090, 245, 1140),
        (105, 1102, 144, 1146),
        (105, 1270, 145, 1316),
        (101, 1328, 141, 1338),
    ]
    print(
        "native medians • wall / pane / lower pane / rail, then pane:wall and rail:lower pane"
    )
    native = [Path("public/photos/full") / f"A4558{i}S.jpg" for i in (7, 8)]
    for i, path in enumerate(native + [Path(p) for p in paths]):
        with Image.open(path) as im:
            if im.size != ((2560, 1900) if i < 2 else (1293, 865)):
                sys.exit(f"Unexpected dimensions for {path}: {im.size}")
            a = np.asarray(im.convert("L"), dtype=float)
        if i == 0:
            a = a[y, x]
        elif i == 1:
            a = map_coordinates(a, bcoords)
        v = np.array(
            [
                np.median(a[(x >= l) & (y >= t) & (x < r) & (y < b)])
                for l, t, r, b in fields
            ]
        )
        print(path, v, f"{v[1] / v[0]:.3f} {v[3] / v[2]:.3f}")


if __name__ == "__main__":
    import sys

    if len(sys.argv) > 1:
        measure(sys.argv[1:])
