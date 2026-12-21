"""Compare signed paint and adjacent stone at the native June garden scale.

Run at repo root on A45587S-salons.png crops from tools/compare.mjs --raw.
Both exposures contributed to the chart. This tests registration at fixed
coordinates. It cannot determine the finish, colour or historical lighting.
"""

import argparse
from pathlib import Path

import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, map_coordinates

X0, Y0 = 85, 525
WIDTH, HEIGHT = 1293, 865

# Native A45587S coordinates with right and bottom exclusive. The left
# field includes part of the simulated jamb so also check the inset.
FIELDS = {
    "central": (688, 535, 904, 1372),
    "short side": (1160, 724, 1251, 813),
    "recess": (141, 663, 399, 726),
    "left": (193, 901, 382, 1280),
    "left inset": (274, 915, 382, 1280),
    "return": (1100, 968, 1360, 1325),
    "bright turn": (429, 996, 616, 1336),
    "turn edge": (430, 968, 625, 1348),
    "tall high": (936, 562, 1062, 856),
    "tall low": (936, 856, 1062, 1340),
}
PROBES = {
    "turn shells": [(538, 986), (535, 1102), (437, 1168), (435, 1290)],
    "turn dots": [
        (551, 1031), (561, 1041), (572, 1052), (583, 1061),
        (451, 1213), (463, 1223), (475, 1233), (487, 1241),
    ],
    "tall shells": [(961, 1000), (959, 1113), (1031, 946)],
    "tall dots": [
        (971, 1043), (980, 1053), (988, 1063), (996, 1072),
        (1042, 881), (1049, 891), (1057, 901), (1065, 910),
    ],
    "high dots": [(971, 672), (979, 683), (988, 695), (996, 706)],
    "turn gaps": [
        (419, 1234), (512, 1059), (508, 1089), (606, 1260),
        (941, 1070), (938, 1100), (1012, 1050),
    ],
    "dots": [
        (759, 667),
        (772, 673),
        (787, 679),
        (800, 685),
        (759, 1040),
        (772, 1047),
        (787, 1055),
        (800, 1061),
        (1247, 1237),
        (1261, 1245),
        (1276, 1252),
        (1290, 1259),
        (337, 1008),
        (350, 1015),
        (365, 1023),
        (379, 1030),
        (327, 678),
        (340, 685),
        (354, 691),
        (366, 696),
    ],
    "shells": [
        (741, 628),
        (740, 742),
        (742, 1000),
        (740, 1114),
        (1229, 1199),
        (1227, 1307),
        (319, 965),
        (317, 1088),
    ],
    "gaps": [
        (719, 691),
        (769, 710),
        (700, 734),
        (719, 1062),
        (1205, 1256),
        (1258, 1280),
        (296, 1031),
        (290, 703),
    ],
}


# Projected ends in A45587S, number of visible centres, sign. Intermediate
# positions use a straight screen pitch (at most 0.35 px off projection).
# The near chain is cropped below item 10. Include the uncertain high
# ledge on the tall turn, avoid the scratched central area at y785.
CHAINS = {
    "turn long": ((576.19, 1080.93), (600.56, 1192.45), 14, -1),
    "turn low": ((479.51, 1263.18), (498.07, 1342.70), 10, -1),
    "tall": ((991.19, 1091.65), (1010.11, 1200.17), 14, -1),
    "central": ((791.58, 1082.81), (824.00, 1190.05), 14, 1),
    "turn ledge": ((444.71, 1121.11), (485.93, 1122.19), 5, -1),
    "tall ledge": ((966.56, 957.07), (995.77, 960.95), 5, -1),
    "main ledge": ((751.08, 955.45), (799.32, 947.17), 5, 1),
    "far ledge": ((1238.75, 1156.14), (1289.24, 1150.06), 5, 1),
}


def load(path, expected):
    with Image.open(path) as im:
        if im.size != expected:
            raise ValueError(f"{path} expected {expected}, got {im.size}")
        return np.asarray(im.convert("L"), dtype=float)


def band(a):
    return gaussian_filter(a, 1.25) - gaussian_filter(a, 8.5)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("renders", nargs="+", type=Path)
    args = parser.parse_args()
    photos = Path("public/photos/full")
    a, b = [load(photos / f"A4558{i}S.jpg", (2560, 1900)) for i in (7, 8)]
    y, x = np.indices((HEIGHT, WIDTH))
    x += X0
    y += Y0
    # Fit on 14 independent scene patches, residual 0.32 px RMS.
    dx = 10.7916 + 0.0004684 * x + 0.0021078 * y
    dy = -4.7172 - 0.0026891 * x - 0.0001429 * y
    ab = [band(a[y, x]), band(map_coordinates(b, [y + dy, x + dx]))]
    for path in args.renders:
        rows = np.stack([*ab, band(load(path, (WIDTH, HEIGHT)))])
        print(path)
        print("field        scans   vs87   vs88  detail SD 87 / 88 / render")
        for name, (left, top, right, bottom) in FIELDS.items():
            sel = (x >= left) & (x < right) & (y >= top) & (y < bottom)
            if name == "central":
                # Diagonal scratches in 87 and emulsion defects in 88.
                sel &= ~(
                    ((x > 703) & (x < 847) & (y > 742) & (y < 846))
                    | ((x - 833) ** 2 + (y - 1144) ** 2 < 450)
                    | ((x - 854) ** 2 + (y - 998) ** 2 < 55)
                )
            if name == "short side":
                # Large emulsion spots on 87, absent from 88.
                for u, v, radius in [(1192, 740, 9), (1209, 801, 15), (1209, 741, 5), (1204, 768, 5)]:
                    sel &= (x-u)**2 + (y-v)**2 > radius**2
            v = rows[:, sel]
            r = np.corrcoef(v)
            print(
                f"{name:11} {r[0, 1]:.3f} {r[0, 2]:+.3f} {r[1, 2]:+.3f}  "
                + " / ".join(f"{s:.2f}" for s in v.std(axis=1))
            )
        print("signed detail at fixed centres 87 / 88 / render")
        for name, pts in PROBES.items():
            u, v = np.array(pts).T
            print(
                f"{name:11} "
                + " / ".join(f"{s:.2f}" for s in rows[:, v - Y0, u - X0].mean(axis=1))
            )
        # Fixed pairs across the descending saw. Six native pixels
        # separate the stripe from its untreated right margin.
        for name, pts, sign in [
            ("pale saw", [(1173, 772), (1186, 784), (221, 722), (233, 737), (775, 1270)], 1),
            ("dark saw", [(454, 1044), (465, 1063), (973, 1257), (981, 1274)], -1),
        ]:
            u, v = np.array(pts).T - np.array([[X0], [Y0]])
            diff = sign * (rows[:, v, u] - rows[:, v, u + 6]).mean(axis=1)
            print(f"{name:11} " + " / ".join(f"{s:.2f}" for s in diff))
        print("mark minus interstice, positive in expected polarity, 87 / 88 / render")
        for name, (start, end, n, sign) in CHAINS.items():
            u, v = np.linspace(start, end, 2 * n - 1).T
            vals = np.array([map_coordinates(z, [v - Y0, u - X0]) for z in rows])
            diff = sign * (vals[:, ::2].mean(axis=1) - vals[:, 1::2].mean(axis=1))
            print(f"{name:11} " + " / ".join(f"{s:.2f}" for s in diff))


if __name__ == "__main__":
    main()
