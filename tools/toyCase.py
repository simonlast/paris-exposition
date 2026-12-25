"""Plan of the show case in the toy village from A47186S and A47224S together.

Each plate gets one camera. Both must agree on the case, its piers and the letters of JUMEAU,
which stand on both plates. Columns are taken as fixed along the pavilion and free across it.
Points are pixels of the museum's 2000 x 1484 copies. Prints both cameras and the plan in metres
of the village frame (src/places/jouet/plan.ts): x east, z south, platform 0.29, canopy 3.44.

    python3 tools/toyCase.py
"""
import numpy as np
from scipy.optimize import least_squares

FLOOR, CANOPY = 0.29, 3.44
COLUMNS = [(5.42, -1.41), (18.28, -1.41), (5.45, 3.01), (18.28, 3.01)]
PLAN = "middle deep pier_z pier_x front back end head sill joint post radius half spread".split()
# Points per plate. Second value: +1 for the south side, -1 for the north side.
PLATES = {
    "A47186S": (-1, 0, 1, dict(
        front_top=(391, 559.6), front_low=(380.7, 1235.1), back_top=(815.8, 688.9), back_low=(815.8, 1141.4),
        head_front=(400.1, 708.9), head_back=(812.6, 787.1), sill_front=(394.3, 1049.6), sill_back=(810.6, 1023.7),
        post=(638.7, 756.7), in_top=(227.5, 562.8), in_low=(215.8, 1225.4), out_top=(308.3, 553.1),
        out_low=(296.7, 1240.3), rear_top=(338.7, 559.6), rear_low=(326.4, 1233.9), name_top=(227.5, 564.1),
        name_low=(224.3, 693.4), far_left=(979.4, 924.8), far_right=(1110, 924.8), far_foot=(1044, 1117.5),
        near=(70.4, 827.9)), (94.5, 102.6, 118.4, 137.3, 153.5)),
    "A47224S": (1, 2, 3, dict(
        front_top=(1317.2, 524.8), front_low=(1330.7, 1247.6), back_top=(847.8, 663.1), back_low=(849.3, 1151.2),
        head_front=(1308.2, 681.8), head_back=(862.7, 767.7), sill_front=(1312, 1036.8), sill_back=(862.7, 1020.4),
        post=(1042.1, 734.1), in_top=(1483.9, 528.5), in_low=(1498.8, 1244.6), out_top=(1403.2, 513.6),
        out_low=(1416.6, 1249.9), rear_top=(1373.3, 521.1), rear_low=(1384.5, 1244.6), name_top=(1485.4, 530.8),
        name_low=(1489.1, 665.3), far_left=(530.1, 857.4), far_right=(672.1, 857.4), far_foot=(599.6, 1121.3),
        near=(1702.2, 857.4)), (1621.7, 1629.9, 1645.3, 1663.2, 1679.2)),
}


def camera(c):
    x, z, eye, yaw, pitch, roll, focal, drop = c
    y, p, r = np.radians([yaw, pitch, roll])
    ahead = np.array([np.sin(y) * np.cos(p), np.sin(p), -np.cos(y) * np.cos(p)])
    right = np.array([np.cos(y), 0, np.sin(y)])
    up = np.cross(right, ahead)
    turned = right * np.cos(r) + up * np.sin(r), up * np.cos(r) - right * np.sin(r)
    return np.array([x, eye, z]), ahead, *turned, focal * 1000, drop * 100


def project(cam, point):
    at, ahead, right, up, focal, drop = cam
    d = np.asarray(point) - at
    return np.array([1000 + focal * (d @ right) / (d @ ahead), 742 + drop - focal * (d @ up) / (d @ ahead)])


def errors(v):
    p = dict(zip(PLAN, v[16:30]))
    shared, out = v[30:35], []
    for n, (side, far, near, seen, letters) in enumerate(PLATES.values()):
        cam = camera(v[8 * n : 8 * n + 8])
        z, pier = p["middle"] + side * p["deep"], p["middle"] + side * p["pier_z"]
        inner, outer = pier - side * p["half"], pier + side * p["half"]
        x, h = p["pier_x"], p["half"]
        columns = [(a, b + side * p["spread"]) for a, b in COLUMNS]

        def meet(name, point, axes=(0, 1), weight=1.0):
            out.extend((project(cam, point) - seen[name])[list(axes)] * weight)

        def flank(name, column, turn):
            dx, dz = column[0] - cam[0][0], column[1] - cam[0][2]
            far_off = np.hypot(dx, dz)
            a = np.arctan2(dz, dx) + turn * np.arcsin(p["radius"] / far_off)
            reach = np.sqrt(far_off**2 - p["radius"] ** 2)
            meet(name, (cam[0][0] + np.cos(a) * reach, 1.8, cam[0][2] + np.sin(a) * reach), (0,))

        meet("front_top", (p["front"], CANOPY, z))
        meet("front_low", (p["front"], FLOOR, z))
        meet("back_top", (p["back"], CANOPY, z))
        meet("back_low", (p["back"], FLOOR, z))
        for name, high in ("head", p["head"]), ("sill", p["sill"]):
            meet(name + "_front", (p["front"] - 0.1, high, z), (1,))
            meet(name + "_back", (p["back"] + 0.05, high, z), (1,))
        meet("post", (p["post"], p["head"], z), (0,))
        meet("in_top", (x + h, CANOPY, inner), (0,))
        meet("in_low", (x + h, FLOOR, inner))
        meet("out_top", (x + h, CANOPY, outer))
        meet("out_low", (x + h, FLOOR, outer))
        meet("rear_top", (x - h, CANOPY, outer), (0,), 0.5)
        meet("rear_low", (x - h, FLOOR, outer), (0,), 0.5)
        meet("name_top", (p["end"], CANOPY, inner), (1,))
        meet("name_low", (p["end"], p["joint"], inner), (1,))
        flank("far_left", columns[far], -1)
        flank("far_right", columns[far], 1)
        flank("near", columns[near], -side)
        cx, cz = columns[far]
        d = np.array([cx - cam[0][0], cz - cam[0][2]])
        d *= p["radius"] / np.hypot(*d)
        meet("far_foot", (cx - d[0], FLOOR, cz - d[1]), (1,))
        for offset, px in zip(shared, letters):
            out.append((project(cam, (p["end"], 3.29, p["middle"] + offset))[0] - px) * 2)
        # Other plates of this camera give a focal length near 1.88.
        out.extend([v[8 * n + 5] * 2, v[8 * n + 4] * 0.5, (v[8 * n + 6] - 1.88) * 5])
    # The middle cannot be told from a shift of everything.
    return np.array(out + [(p["middle"] - 0.8) * 100])


start = [24.2, -6.8, 1.6, 253.2, 1.9, 0, 2.36, 1.3, 23.15, 8.05, 1.6, 295.4, 3.6, 0, 2.36, 0.5]
start += [0.8, 1.6, 1.1, 14.5, 14.4, 9, 14.5, 2.75, 1.14, 2.82, 11.7, 0.5, 0.2, 0]
start += [-0.03, -0.07, -0.16, -0.27, -0.36]
low = np.full(len(start), -np.inf)
low[16 + PLAN.index("radius")] = 0.3
found = least_squares(errors, start, bounds=(low, np.inf), loss="soft_l1", f_scale=6, max_nfev=3000, x_scale="jac")
for n, name in enumerate(PLATES):
    print(name, dict(zip("x z eye yaw pitch roll focal drop".split(), found.x[8 * n : 8 * n + 8].round(3).tolist())))
print(dict(zip(PLAN, found.x[16:30].round(3).tolist())))
print("largest error in pixels", np.abs(errors(found.x)).max().round(1))
