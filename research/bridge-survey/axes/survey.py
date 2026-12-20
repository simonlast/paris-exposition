"""Sample the modern Pont Alexandre III and compare with the 0f2f522 model."""

import argparse
import csv
import io
from pathlib import Path

import numpy as np

TILE = ("https://open-lidar-data.s3.eu-central-1.amazonaws.com/data/FR/IGN/Lidar_2021/"
        "copc/LHD_FXX_0649_6863_PTS_O_LAMB93_IGN69.copc.laz")
ORIGIN = (649639.580, 6862845.079, 35.02)
ANGLE = np.radians(4.62)
CORNERS = {
    # Approximate Lambert 93 window centre and former model coordinates.
    "NW": (649620.7, 6862912.4, -24.455, -63.840),
    "NE": (649669.5, 6862913.6, 24.460, -68.885),
    "SW": (649609.7, 6862776.4, -24.410, 67.490),
    "SE": (649658.46, 6862777.6, 24.435, 63.115),
}


def fetch():
    import laspy

    bounds = laspy.copc.Bounds(
        mins=np.array([649594, 6862743, 24]), maxs=np.array([649686, 6862942, 70])
    )
    with laspy.CopcReader.open(TILE, http_num_threads=4) as tile:
        p = tile.query(bounds=bounds)
        return np.column_stack((p.x, p.y, p.z, p.classification, p.point_source_id,
                                p.synthetic, p.withheld, p.return_number))


def local(east, north):
    e, n = east - ORIGIN[0], north - ORIGIN[1]
    c, s = np.cos(ANGLE), np.sin(ANGLE)
    return e * c - n * s, -e * s - n * c


def bridge(raw):
    east, north, h, cls, strip, synthetic, withheld, number = raw.T
    remove = (synthetic != 0) | (withheld != 0) | (cls == 66) | (number < 1)
    print(len(raw), "returns,", remove.sum(), "synthetic, virtual, withheld or invalid")
    x, z = local(east, north)
    return np.column_stack((x, h - ORIGIN[2], z, cls, strip, east, north))[~remove]


def old_deck(z):
    return max(0, 1.38 * (1 - (z / 70) ** 2))


def old_ground(x, z):
    edge = max(0, min(1, (21 - abs(x)) / 1.75, 70 - abs(z)))
    return edge * (old_deck(z) + 0.044 + 0.13 * np.clip((abs(x) - 6.28) / 0.2, 0, 1))


def strips(p):
    return len(np.unique(p[:, 4]))


def axes(p):
    rows = []
    high = p[(p[:, 1] > 51 - ORIGIN[2]) & (p[:, 1] < 53 - ORIGIN[2])]
    for corner, (east, north, old_x, old_z) in CORNERS.items():
        cap = high[np.hypot(high[:, 5] - east, high[:, 6] - north) < 6.8]
        x, z = local(*np.quantile(cap[:, 5:7], [0.005, 0.995], axis=0).mean(axis=0))
        rows.append([f"P-{corner}", None, len(cap), strips(cap), "cap", x, z,
                     np.median(cap[:, 1]), None, None, None, old_x, old_z, 16.04])

    # Separate the principal clusters, which stand outboard of the ordinary rows.
    high = p[p[:, 1] > 3.08]
    for side, sign in [("W", -1), ("E", 1)]:
        lamps = []
        for bank, direction in [("N", -1), ("S", 1)]:
            for i in range(1, 9):
                k = direction * (2 * i - 0.5)
                if i == 8:
                    code = f"C-{bank}{side}"
                    old_z = direction * 55.9
                    target = 22.75 * sign
                    top = old_deck(old_z) + 8.93944
                else:
                    code = f"L-{bank}{side}{i}"
                    old_z = k * 107 / 31
                    target = 20.15 * sign
                    top = old_deck(old_z) + 1.42 + 4.27094
                in_box = high[(abs(high[:, 0] - target) < 1.55)
                              & (abs(high[:, 2] + 0.106 * high[:, 0] - 3.64 * k) < 1.8)]
                sample = in_box[in_box[:, 3] == 1]
                other = in_box[in_box[:, 3] == 65]
                reliable = len(sample) >= 5 and strips(sample) >= 2
                status = "cluster" if reliable else "sparse" if len(sample) else "missing"
                x, z = np.median(sample[:, [0, 2]], axis=0) if len(sample) else (None, None)
                y = np.max(sample[:, 1]) if len(sample) else None
                extra = np.max(other[:, 1]) if len(other) else None
                row = [code, k, len(sample), strips(sample), status, x, z, y, extra,
                       None, None, 19.78 * sign, old_z, top]
                rows.append(row)
                if i != 8:
                    lamps.append(row)
        # Keep an explicit prediction for every ordinary station, including gaps.
        good = np.array([[row[1], row[5], row[6]] for row in lamps if row[4] == "cluster"])
        slope, intercept = np.polyfit(good[:, 0], good[:, 1:], 1)
        for row in lamps:
            row[9:11] = intercept + row[1] * slope
        print(side, len(good), "clusters, x,z intercept and pitch", intercept, slope)
    return rows


def deck(p):
    road = p[p[:, 3] == 17]
    b = road[:, 2] + 0.106 * road[:, 0]
    for station in range(-70, 71, 5):
        section = road[abs(b - station) < 1]
        for x in (-18, -12, -8, 0, 8, 12, 18):
            z = station - 0.106 * x
            sample = section[abs(section[:, 0] - x) < 0.8]
            y = sample[:, 1]
            h = np.median(y) if len(y) >= 5 and strips(sample) >= 2 else None
            mad = np.median(abs(y - h)) if h is not None else None
            yield station, x, z, len(y), strips(sample), h, mad, old_ground(x, z)


def iron(p, rows):
    for side, sign in [("W", -1), ("E", 1)]:
        lamps = [r for r in rows if r[0].startswith(("L-N" + side, "L-S" + side))]
        line = np.polyfit([r[10] for r in lamps], [r[9] for r in lamps], 1)
        flank = p[(sign * p[:, 0] > 18) & (sign * p[:, 0] < 22)]
        b = flank[:, 2] + 0.106 * flank[:, 0]
        for k in range(-52, 53, 4):
            z = (k - 0.106 * line[1]) / (1 + 0.106 * line[0])
            x = np.polyval(line, z)
            q = flank[abs(b - k) < 2]
            out = (q[:, 0] - x) * sign
            walk = q[(out > -1.65) & (out < -0.9) & (q[:, 3] == 17)]
            if len(walk) < 5:
                raise ValueError(f"Missing deck control {side} {k}")
            h = np.median(walk[:, 1])
            base = q[(out > 0.4) & (out < 0.8) & (abs(q[:, 1] - h) < 0.35)
                     & np.isin(q[:, 3], [1, 17])]
            rail = q[(abs(out) < 0.42) & (q[:, 1] > h + 0.65) & (q[:, 1] < h + 1.5)
                     & (q[:, 3] == 1)]
            low = q[(abs(out) < 0.87) & (q[:, 1] < -2.2) & (q[:, 1] > -6.5)
                    & np.isin(q[:, 3], [1, 2])]
            top = 0.48 - (107 / 17 - 0.42) * (k / 53.5) ** 2
            row = [side, k, x, z, h]
            for band in (base, rail, low):
                measured = len(band) >= 5 and strips(band) >= 2
                row.extend([len(band), strips(band), np.median(band[:, 1]) if measured else None])
            # Low returns can cluster away from the section centre.
            if len(low) >= 5 and strips(low) >= 2:
                row.extend(np.median(low[:, [0, 2]], axis=0))
            else:
                row.extend([None, None])
            yield row + [old_deck(k), old_deck(k) + 1.27, top]


def record(name, columns, rows, check):
    out = io.StringIO()
    w = csv.writer(out, lineterminator="\n")
    w.writerow(columns.split())
    for row in rows:
        w.writerow([f"{v:.3f}" if isinstance(v, float) else v for v in row])
    path = Path(__file__).with_name(name + ".csv")
    if check:
        if path.read_text() != out.getvalue():
            raise ValueError(f"Changed record {path.name}")
    else:
        path.write_text(out.getvalue())


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--cache", type=Path, help="Reuse or create an external NumPy window")
    parser.add_argument("--check", action="store_true", help="Compare against the recorded tables")
    args = parser.parse_args()
    if args.cache and args.cache.exists():
        raw = np.load(args.cache)
    else:
        raw = fetch()
        if args.cache:
            with args.cache.open("wb") as file:
                np.save(file, raw)
    p = bridge(raw)
    rows = axes(p)
    record("axes", "code k n strips status x z y class65_y fit_x fit_z old_x old_z old_y",
           rows, args.check)
    record("deck", "b x z n strips y mad old_y", deck(p), args.check)
    record("iron", "side b x z walk_y base_n base_strips base_y rail_n rail_strips rail_y "
           "low_n low_strips low_y low_x low_z old_base_y old_rail_y old_rib_top_y", iron(p, rows), args.check)


if __name__ == "__main__":
    main()
