"""Paul Kiss's pheasant grille, traced as rods.

Thin iron against a light wall leaves a clear dark line. Each line is thinned
to its middle and keeps its own width, so kiss.mjs can forge it as a round rod.
The upper left quarter comes from the museum's photograph of the surviving
grille, the pheasants from two 1925 plates laid over each other.

Usage: python3 tools/storefront/kiss_trace.py <folder with the scans> [<overlay folder>]
The scans are measured only. They are not in the repository.
"""

import json
import sys
from pathlib import Path

import cv2
import numpy as np
from skimage.feature import hessian_matrix, hessian_matrix_eigvals
from skimage.filters import apply_hysteresis_threshold
from skimage.morphology import remove_small_objects, skeletonize

scans = Path(sys.argv[1])
proof = Path(sys.argv[2]) if len(sys.argv) > 2 else None
out = Path(__file__).parent / "kiss-iron.json"

# The shared frame: plate III-53 enlarged three times from (230, 110).
SCALE = 3


def blur(a, s):
    return cv2.GaussianBlur(a, (0, 0), s)


def plates():
    a = cv2.VideoCapture(str(scans / "cnam-III-53.gif")).read()[1]
    a = blur(cv2.cvtColor(a, cv2.COLOR_BGR2GRAY).astype(np.float32), 0.9)
    a = cv2.resize(a[110:760, 230:1120], None, fx=SCALE, fy=SCALE, interpolation=cv2.INTER_CUBIC)
    b = cv2.rotate(cv2.imread(str(scans / "clouzot-32.jpg"), 0), cv2.ROTATE_90_CLOCKWISE)
    b = b.astype(np.float32)
    sx, sy = (1103 - 245) / (551 - 66), (742 - 245) / (748 - 471)
    h = np.float32(
        [
            [1 / (SCALE * sx), 0, 66 - 15 / sx],
            [0, 1 / (SCALE * sy), 471 - 135 / sy],
            [0, 0, 1],
        ]
    )

    def edges(v, s):
        return (blur(v, s) - blur(v, 6 * s)).astype(np.float32)

    for s in (3, 1.5):
        stop = (3, 150, 1e-6)
        score, h = cv2.findTransformECC(
            edges(a, 1.5 * s), edges(b, max(0.4, 0.35 * s)), h, cv2.MOTION_HOMOGRAPHY, stop, None, 5
        )
    print("plates agree to", round(score, 3))
    b = cv2.warpPerspective(b, h, a.shape[::-1], flags=cv2.INTER_CUBIC | cv2.WARP_INVERSE_MAP)

    def level(v):
        low = blur(v, 30)
        return (v - low) / blur((v - low) ** 2, 30) ** 0.5

    return 0.4 * level(blur(a, 1.5)) + 0.6 * level(b)


def ridge(m, s):
    e = hessian_matrix_eigvals(
        hessian_matrix(m, sigma=s, order="rc", use_gaussian_derivatives=False)
    )
    return np.maximum(0, -e[1]) * s * s


def lines(skeleton, width, short):
    """Walk a one-pixel skeleton into polylines with a width at every point."""
    on = {(int(x), int(y)) for y, x in np.argwhere(skeleton)}
    around = [(1, 0), (0, 1), (-1, 0), (0, -1), (1, 1), (-1, 1), (-1, -1), (1, -1)]

    def near(p):
        n = [(p[0] + i, p[1] + j) for i, j in around if (p[0] + i, p[1] + j) in on]
        # A diagonal step beside a straight one is the same join.
        return [
            q
            for q in n
            if abs(q[0] - p[0]) + abs(q[1] - p[1]) == 1
            or not ((q[0], p[1]) in on or (p[0], q[1]) in on)
        ]

    ends = [p for p in on if len(near(p)) != 2]
    used, found = set(), []

    def walk(p, q):
        path = [p, q]
        used.add(frozenset((p, q)))
        while len(near(path[-1])) == 2:
            nxt = [n for n in near(path[-1]) if n != path[-2]]
            if not nxt or frozenset((path[-1], nxt[0])) in used:
                break
            used.add(frozenset((path[-1], nxt[0])))
            path.append(nxt[0])
        return path

    for p in ends:
        for q in near(p):
            if frozenset((p, q)) not in used:
                path = walk(p, q)
                loose = len(near(path[0])) == 1 or len(near(path[-1])) == 1
                if len(path) > (short if loose else 2):
                    found.append(path)
    for p in on:
        for q in near(p):
            if len(near(p)) == 2 and frozenset((p, q)) not in used:
                path = walk(p, q)
                if len(path) > short:
                    found.append(path)
    result = []
    for path in found:
        a = np.float32(path)
        w = np.float32([width[y, x] for x, y in path])
        for _ in range(3):
            if len(a) > 4:
                a[1:-1] = (a[:-2] + 2 * a[1:-1] + a[2:]) / 4
        keep = cv2.approxPolyDP(a.reshape(-1, 1, 2), 0.55, False).reshape(-1, 2)
        # Long bends need points often enough to look round.
        index = [int(np.argmin(((a - k) ** 2).sum(1))) for k in keep]
        index = sorted(set(index) | {0, len(a) - 1})
        dense = []
        for i, j in zip(index, index[1:]):
            n = max(1, round((j - i) / 9))
            dense += [i + (j - i) * k // n for k in range(n)]
        dense = sorted(set(dense) | {len(a) - 1})
        result.append((a[dense], float(np.median(w))))
    return result


# The museum's photograph, doubled. A straight fit takes it to the shared frame.
def museum(p):
    return np.stack([700 + (p[:, 0] - 831) * 0.8368, 393 + (p[:, 1] - 150) * 0.841], 1)


def outline(points, closed=True):
    return np.int32(np.float32(points).round()).reshape(-1, 1, 2)


cartouche = [
    (922, 540), (930, 500), (960, 478), (1000, 460), (1022, 425), (1066, 400), (1122, 386), (1180, 383),
    (1240, 388), (1294, 408), (1330, 440), (1358, 474), (1392, 494), (1406, 518), (1410, 545),
    (1402, 578), (1380, 600), (1342, 614), (1315, 648), (1274, 676), (1218, 694), (1150, 698),
    (1084, 692), (1028, 668), (996, 636), (972, 608), (936, 590), (922, 566),
]  # fmt: skip
# Zones of the museum photograph: name, polygon and the smallest loose end kept.
zones = {
    "crest": [(172, 8), (618, 8), (618, 134), (172, 134)],
    "band": [(890, 206), (1430, 206), (1430, 336), (890, 336)],
    "figures": cartouche,
    "fleur": [(398, 396), (450, 440), (470, 480), (532, 500), (534, 565), (478, 584), (456, 640),
              (398, 672), (340, 640), (318, 584), (264, 565), (264, 500), (326, 480), (346, 440)],
    "rosette": [(340, 780), (458, 780), (458, 900), (340, 900)],
    "corner": [(890, 742), (1430, 742), (1430, 985), (1340, 985), (1322, 900), (1270, 820), (1180, 768),
               (1090, 766), (1010, 800), (960, 860), (936, 940), (932, 985), (890, 985)],
    "arch": [(1040, 60), (1100, 78), (1180, 40), (1228, 0), (1436, 0), (1436, 134), (1010, 134)],
}  # fmt: skip


def from_museum():
    a = cv2.imread(str(scans / "mad-994-21-1-detail.jpg"), 0)
    a = cv2.resize(a, None, fx=2, fy=2, interpolation=cv2.INTER_CUBIC).astype(np.float32)
    light = blur(cv2.dilate(a, cv2.getStructuringElement(2, (41, 41))), 25)
    dark = (blur(a, 1.3) < blur(a, 9) * 0.9) & (a / light < 0.62)
    dark = remove_small_objects(dark, max_size=40)
    width = cv2.distanceTransform(dark.astype(np.uint8), cv2.DIST_L2, 5)
    rods = {}
    for name, zone in zones.items():
        mask = np.zeros(a.shape, np.uint8)
        cv2.fillPoly(mask, [outline(zone)], 1)
        found = lines(skeletonize(dark & (mask > 0)), width, 9)
        rods[name] = [(museum(p), w * 0.8368) for p, w in found]
    if proof:
        v = cv2.cvtColor(a.clip(0, 255).astype(np.uint8), cv2.COLOR_GRAY2BGR)
        for name, zone in zones.items():
            mask = np.zeros(a.shape, np.uint8)
            cv2.fillPoly(mask, [outline(zone)], 1)
            for p, w in lines(skeletonize(dark & (mask > 0)), width, 9):
                cv2.polylines(v, [outline(p)], False, (0, 0, 255), 1, cv2.LINE_AA)
        cv2.imwrite(str(proof / "museum.png"), v)
    return rods


birds = {
    "left": [(1005, 1080), (1085, 1085), (1082, 1190), (1045, 1252), (985, 1290), (905, 1300), (860, 1345),
             (826, 1410), (806, 1420), (792, 1560), (770, 1682), (742, 1682), (742, 1470), (770, 1360),
             (830, 1262), (920, 1185), (1005, 1150)],
    "right": [(1494, 893), (1600, 893), (1622, 965), (1655, 1000), (1712, 1140), (1716, 1170), (1812, 1190),
              (1822, 1165), (1885, 1180), (1893, 1250), (1870, 1300), (1760, 1310), (1700, 1290), (1655, 1210),
              (1600, 1140), (1555, 1105), (1552, 1030), (1494, 960)],
}  # fmt: skip


def from_plates():
    m = plates()
    r = np.maximum(ridge(m, 2.2), 0.9 * ridge(m, 3.2))
    line = skeletonize(apply_hysteresis_threshold(r, 0.2, 0.42))
    rods = {}
    v = cv2.cvtColor((45 * m + 110).clip(0, 255).astype(np.uint8), cv2.COLOR_GRAY2BGR)
    for name, zone in birds.items():
        mask = np.zeros(m.shape, np.uint8)
        cv2.fillPoly(mask, [outline(zone)], 1)
        found = lines(line & (mask > 0), np.full(m.shape, 2.1), 7)
        rods[name] = found
        for p, _ in found:
            cv2.polylines(v, [outline(p)], False, (0, 0, 255), 1, cv2.LINE_AA)
    if proof:
        cv2.imwrite(str(proof / "plates.png"), v)
    return rods


rods = {**from_museum(), **from_plates()}
out.write_text(
    json.dumps(
        {
            name: [[round(w, 1), *np.round(p, 1).reshape(-1).tolist()] for p, w in found]
            for name, found in rods.items()
        },
        separators=(",", ":"),
    )
    + "\n"
)
for name, found in rods.items():
    print(name, len(found), "rods", sum(len(p) for p, _ in found), "points")
print(out.stat().st_size, "bytes")
