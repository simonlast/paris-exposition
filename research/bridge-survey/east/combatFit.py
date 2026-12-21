"""Reconstruct SE feature points and cameras. Optional overlays use local originals."""

import argparse
from pathlib import Path

import numpy as np
from scipy.optimize import least_squares
from scipy.spatial import cKDTree
from PIL import Image, ImageDraw, ImageOps

here = Path(__file__).resolve().parent
# Frozen historical cameras in pixel projection order [x,y,z,1] @ M.
# Rol 750 uses the survey pose, with its original shift, and A73764X the public view.
origin = np.array([24.18, 18.99, 65.581])
camera = {
    "750": {
        "w": 8488,
        "h": 6138,
        "p": [219.56, -2.13, -101.6],
        "mat": [
            -0.9176932258873662,
            -0.16113344208413816,
            -0.8981346892812603,
            -0.8980484724894955,
            -0.09157641763519925,
            2.8852083964767634,
            -0.002181869283734421,
            -0.0021816598343367536,
            -1.8739474042336288,
            -0.06208604390548124,
            0.4399333333465525,
            0.4398911017736668,
            10.900610636130498,
            35.216010367691986,
            241.64702014447587,
            241.863811624551,
        ],
    },
    "A73764X": {
        "w": 2560,
        "h": 1899,
        "p": [-225, 1.72, 38.436247],
        "mat": [
            -0.01827824510255021,
            0.01747599818082975,
            1.0000839516697377,
            0.9999879482185433,
            0.01987325513212497,
            5.078298378588609,
            -0.0007235607302079538,
            -0.0007234912717118618,
            3.767029846781024,
            -0.026706156528744664,
            0.004856388147382053,
            0.004855921956497068,
            -148.93727679414863,
            -3.7760891917262214,
            224.5934607952333,
            224.81188933842694,
        ],
    },
}


def project(x, C):
    t = np.c_[x + origin, np.ones(len(x))] @ np.array(C["mat"]).reshape(4, 4)
    return np.c_[C["w"] * 0.5 * (1 + t[:, 0] / t[:, 3]), C["h"] * 0.5 * (1 - t[:, 1] / t[:, 3])]


# labels: w,e=wing tips, s,h blade and hand, m muzzle, r rein hand, l,k long + bent hoof, a,b knee, t tail, f face, c crown, v rightward seated foot, d drape foot
labels = "weshmrlkabtfcvd"
# Initial approximations, metres from the cap seat looking toward the street.
init = np.array(
    [
        [-2.21, 5.25, -1.33],
        [1.59, 4.31, -2.95],
        [-2.0, 5.38, 0.15],
        [-2.04, 4.20, 1.08],
        [0.85, 4.74, -0.42],
        [-0.20, 4.15, 0.07],
        [0.45, 2.12, 2.1],
        [0.58, 1.27, 0.92],
        [0.27, 2.55, 1.56],
        [0.56, 2.06, 1.29],
        [0.81, 0.87, -1.99],
        [-1.0, 3.05, 0.81],
        [-1.0, 3.38, 0.8],
        [-1.0, 0.26, 1.09],
        [-1.0, 0.23, -0.63],
    ]
)
pts = {
    1: [
        None,
        (737, 159),
        (275, 88),
        (171, 192),
        (488, 50),
        (360, 114),
        (224, 240),
        (410, 335),
        (288, 210),
        (369, 251),
        (588, 501),
        None,
        None,
        (248, 494),
        None,
    ],
    2: [
        (184, 322),
        None,
        (202, 291),
        (190, 313),
        (281, 322),
        (263, 324),
        None,
        (287, 405),
        None,
        (289, 385),
        None,
        (233, 351),
        None,
        (232, 435),
        None,
    ],
    4: [
        (84, 132),
        None,
        (216, 110),
        (243, 178),
        (302, 206),
        (321, 232),
        (434, 354),
        (363, 448),
        (388, 324),
        (384, 382),
        (146, 515),
        (281, 270),
        (277, 258),
        (317, 500),
        None,
    ],
    7: [
        (262, 44),
        (263, 248),
        (386, 36),
        (441, 98),
        (398, 159),
        (448, 176),
        (566, 293),
        (471, 367),
        (521, 261),
        (494, 316),
        (241, 406),
        None,
        None,
        (460, 394),
        (351, 405),
    ],
    8: [
        (340, 75),
        None,
        (419, 34),
        (422, 98),
        (562, 115),
        (548, 133),
        (611, 237),
        (598, 326),
        (584, 209),
        (612, 269),
        None,
        (489, 177),
        (494, 155),
        (514, 384),
        None,
    ],
    9: [
        (81, 98),
        None,
        (195, 72),
        (220, 155),
        (303, 164),
        (312, 195),
        (405, 321),
        (345, 405),
        (363, 286),
        (373, 341),
        (153, 463),
        (258, 244),
        (264, 226),
        (290, 457),
        None,
    ],
    10: [
        (420, 38),
        (162, 74),
        (403, 77),
        (433, 175),
        (251, 101),
        None,
        None,
        None,
        None,
        None,
        (258, 281),
        (350, 209),
        (350, 192),
        None,
        (352, 356),
    ],
    "750": [
        (2011, 1875),
        None,
        None,
        None,
        (1922, 1889),
        (1910, 1918),
        (1865, 1988),
        (1897, 2010),
        (1881, 1968),
        (1886, 1986),
        None,
        None,
        None,
        None,
        None,
    ],
    "A73764X": [
        (1761, 499),
        (1727, 523),
        None,
        None,
        None,
        None,
        (1820, 562),
        None,
        None,
        None,
        (1745, 584),
        None,
        None,
        None,
        None,
    ],
}
obs = {k: np.array([q or [np.nan, np.nan] for q in v]) for k, v in pts.items()}
cams = {
    1: [43, 28, 0, 88, 397, 240, 3622],
    2: [0, 19, 0, 27, 259, 375, 1556],
    4: [-45, 15, 0, 80, 260, 340, 5560],
    7: [-104, 23, 0, 76, 396, 265, 3587],
    8: [-20, 18, 0, 72, 536, 275, 4233],
    9: [-40, 12, 0, 75, 262, 300, 7175],
    10: [180, 20, 0, 64, 290, 220, 3587],
}


def proj(x, q):
    az, el, ro = np.deg2rad(q[:3])
    s, cx, cy, f = q[3:]
    r, u, z = x.T
    r = r * np.cos(az) - z * np.sin(az)
    k = x[:, 0] * np.sin(az) + z * np.cos(az)
    v = (u - 2.1) * np.cos(el) + k * np.sin(el)
    d = 1 + (s / f) * ((u - 2.1) * np.sin(el) - k * np.cos(el))
    return np.c_[
        cx + s * (r * np.cos(ro) + v * np.sin(ro)) / d, cy + s * (r * np.sin(ro) - v * np.cos(ro)) / d
    ]


def unpack(v):
    return v[: init.size].reshape(init.shape), dict(zip(cams, v[init.size :].reshape(len(cams), 7)))


def res(v, show=False, modern=False):
    x, c = unpack(v)
    r = [
        (
            (x - init)
            / np.array(
                [
                    0.065,
                    0.13,
                    0.78,
                    0.11,
                    0.11,
                    0.31,
                    0.105,
                    0.35,
                    0.35,
                    0.35,
                    0.5,
                    0.42,
                    0.48,
                    0.38,
                    0.4,
                ]
            )[:, None]
        ).ravel()
    ]
    for k, o in obs.items():
        if k in c:
            m = c[k]
            f = cams[k][-1]
            a, b, h, s, u, w, e = m
            r += [
                np.array(
                    [(e - f) / (0.01 * f), (h / 2), ((e / s) * np.sin(np.deg2rad(b)) - 19.32) / 2.2]
                )
            ]
            ii = proj(x, m)
        else:
            ii = project(x, camera[k])
        d = ii - o
        if show:
            print(k, "RMS per image coordinate", round(np.sqrt(np.nanmean(d**2)), 2))
        if k not in c and modern:
            continue
        r.append(d[np.isfinite(d)] / ({"750": 7, "A73764X": 4, 2: 1.8}.get(k, 4)))
    return np.concatenate(r)


def fit(modern):
    v = np.r_[init.flatten(), np.array(list(cams.values())).flatten()]
    m = least_squares(lambda v: res(v, modern=modern), v, x_scale="jac", loss="soft_l1", max_nfev=50)
    if not m.success:
        raise RuntimeError(m.message)
    x, c = unpack(m.x)
    res(m.x, show=True)
    for label, point in zip(labels, x):
        print(label, point.round(3))
    return x, c


def compare(path, p):
    with path.open("rb") as source:
        tag, n, a, b = np.fromfile(source, "<u4", count=4)
        if tag != 0x31474553:
            raise ValueError("Expected SEG1")
        points = np.fromfile(source, "<i2", count=n * 3).reshape(-1, 3) * (5.5 / 32767)
        source.seek(n * 3, 1)
        tri = np.fromfile(source, "<u2")
        if len(tri) != a + b:
            raise ValueError("Incomplete face data")
    for level, ix in [("main", tri[:a]), ("mirror", tri[a:])]:
        verts = points[np.unique(ix)]
        q = cKDTree(verts).query(p)[0]
        print(
            level,
            len(verts),
            "referenced vertices. Survey median p90 p95 max",
            np.percentile(q, [50, 90, 95, 100]).round(4),
        )
        for i, marks in [
            ("750", [(2010, 1873), (1921, 1883), (1865, 1989), (1896, 2009), (2009, 2004)]),
            ("A73764X", [(1726, 518), (1760, 497), (1804, 518), (1820, 553)]),
        ]:
            print(
                i,
                "mark to nearest projected vertex in pixels",
                cKDTree(project(verts, camera[i])).query(marks)[0].round(2),
            )


def overlays(path, photos, x, c, p):
    path.mkdir(exist_ok=True, parents=True)
    for k, m in c.items():
        with Image.open(photos / f"se{k}.jpg") as original:
            im = ImageOps.exif_transpose(original).convert("RGB")
            im.thumbnail((800, 800))
        draw = ImageDraw.Draw(im)
        for u, v in proj(p, m):
            draw.ellipse((u - 1.5, v - 1.5, u + 1.5, v + 1.5), fill="#00ffdd")
        for l, (u, v) in zip(labels, proj(x, m)):
            draw.ellipse((u - 3, v - 3, u + 3, v + 3), outline="red", width=2)
            draw.text((u - 10, v - 12), l, "yellow")
        im.save(path / f"se{k}.jpg", quality=94)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--pack", type=Path, help="Optional rebuilt se.bin")
    parser.add_argument(
        "--modern", action="store_true", help="Exclude the two archive views from the adjustment"
    )
    parser.add_argument(
        "--photos", type=Path, help="Optional directory of Commons originals named se1.jpg etc."
    )
    parser.add_argument("--out", type=Path, default=Path("combat-controls"))
    args = parser.parse_args()
    samples = np.loadtxt(here / "se-high.csv", delimiter=",", skiprows=1)[:, 4:]
    x, c = fit(args.modern)
    if args.pack:
        compare(args.pack, samples)
    if args.photos:
        overlays(args.out, args.photos, x, c, samples)
