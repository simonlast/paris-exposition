"""Trace the glass over Pomone's door from A47152S and A47153S.

python3 tools/pomone_glass.py PLATES [--look OUT]    needs numpy and opencv

PLATES holds the two 2560 px scans, A47152S.jpg and A47153S.jpg. Both are laid
flat, 1 cm to a unit, and added together, which halves the grain: every tooth
and dart then stands clear. The leads were read off that picture by eye and are
nudged here onto the brightest line. The small raised cuts are outlined where
they stand out from the glass round them. What the shop's name hides stays bare.
Writes src/places/pomone/pomoneGlass.json.
"""
import json
import sys
from pathlib import Path

import cv2
import numpy as np

root = Path(__file__).resolve().parent.parent
k = 4
W, H = 534 * k, 435 * k

# Centre lines of the broad bars, in centimetres from the upper left corner.
heavy = [
    [67, 0, 50, 11, 37.5, 26, 28, 42, 20.5, 59, 16.5, 80, 15, 102, 16, 125, 19.5, 152],
    [109, 0, 91, 11, 73.5, 31.5],
    [73.5, 31.5, 150, 107],
    [113.6, 74, 100, 84, 86, 98, 74, 114, 63.6, 134, 57, 152, 53, 177, 52, 199, 53.4, 217.5, 59, 238, 69, 265],
    [0, 162.5, 23, 153.5, 50, 149.5, 58, 149],
    [142, 214, 140, 193, 138.6, 159, 146.6, 120, 155.7, 97, 170.5, 77, 189, 61, 206, 48, 226, 36.5, 248, 27.5, 274.6, 23, 303, 23, 326, 28, 348.5, 37.5, 373, 51, 397, 69],
    [331, 0, 356, 6, 384.4, 19.5, 407, 37.5, 428.7, 59, 447, 82, 460.5, 102, 470.8, 125, 475.3, 148, 477.6, 177, 475.5, 218, 469.6, 240, 457, 268],
    [272, 0, 305, 21],
    [21, 425, 23.3, 395, 24.4, 377, 29.5, 354, 35.2, 334, 44.3, 313, 56.8, 290, 72.7, 268.6, 94.3, 247, 113.6, 231.5, 141, 214, 178, 197.5, 206.4, 191, 234.8, 188, 263, 188.5, 291.6, 192.5, 314.4, 199, 336, 207.5],
    [400, 66, 246, 423],
    [356, 177, 378.7, 188.6, 401.5, 203, 415, 214.8, 426.5, 226.6, 442.4, 244.8, 458.3, 266.4, 469.6, 288, 480, 313, 487.8, 340, 491, 365, 492.4, 388, 493.5, 425],
    [470, 113.5, 484, 113, 505, 115.5, 534, 123.5],
    [474, 239, 521, 260],
    [471, 291, 534, 256.5],
    [498, 283, 534, 306],
    [283.7, 184.5, 354, 162],
    [0, 317, 57, 284.5],
    [0, 340, 27, 344],
    [378.7, 134, 400.5, 199],
    [490, 0, 507, 22, 518, 45, 526, 70, 530, 97],
]
# The thin leads.
thin = [
    [30.7, 0, 45.5, 12.5], [2, 57, 16, 73], [65, 10, 68, 32], [34, 56, 70.5, 37.5],
    [33, 58, 46.6, 96, 21.6, 121.6, 42.6, 146], [42, 79.5, 94, 59], [66, 71.6, 74, 105.7],
    [38.6, 138.6, 74, 105.7], [82, 63.6, 99, 80.7], [107, 8.5, 146.6, 9.7, 107, 59.7],
    [152, 6, 163, 28, 167, 38, 216.6, 33], [127, 77, 174, 67], [165, 95, 178, 92.6, 204, 88.6, 223.5, 45.5],
    [96.6, 97.7, 100.6, 135.8, 66, 152], [96.6, 104, 133, 96], [128.4, 99, 133, 122.7, 136.4, 144],
    [133, 122, 149, 120.5], [101, 168, 136.4, 151], [101, 168, 107, 207], [104.5, 186.4, 138, 198],
    [62.5, 234.5, 87, 219, 107, 206], [0, 188.6, 20, 188.6, 37.5, 158], [34, 166, 50, 169],
    [4.5, 216, 32, 216, 47.7, 192], [39, 204, 49, 210], [11.4, 217.5, 17.6, 244], [84, 221.5, 93, 242.5],
    [97.7, 254.4, 149, 254.4, 160, 215], [152, 213.6, 178, 217.8, 219, 225, 232.5, 217.5, 262, 194],
    [97, 251.6, 88, 298.8, 53.4, 306.7], [89.8, 292.5, 174, 299], [122, 296.5, 117, 330.6, 37.5, 346.5],
    [105.7, 332.8, 129.5, 390], [78.4, 339, 70.5, 371, 28.4, 388.5], [58, 377.7, 61.4, 392.5, 65.3, 420],
    [117.6, 391, 118, 422], [4, 369, 24, 358], [14, 364, 21.6, 373], [199, 222, 188, 256, 174.5, 299],
    [189.4, 256, 244, 260.7, 289, 217.5, 304, 199.8], [234, 260.7, 281, 322],
    [270.6, 236.8, 302.4, 247.6, 321, 236], [310, 243.6, 314, 252.7], [310.4, 288.5, 356, 278, 386, 272.6],
    [170.5, 300.5, 185, 326.6, 200.7, 365, 211, 390], [336.5, 229, 350.7, 227.7],
    [345, 208, 348.5, 217.5, 356, 242.5, 386, 250.5], [308.7, 358.4, 341.6, 339, 367, 324.3, 408, 301],
    [206.4, 82.4, 283.7, 84.7, 331.4, 37.5], [223.5, 52.3, 271, 55, 292.8, 29.5],
    [240.5, 84, 223, 119.3, 178, 129, 149, 135], [212, 121.6, 224, 184.7], [260.4, 84, 296, 178.4],
    [303.6, 64.8, 324.6, 91, 356, 130.7, 363.4, 141], [312, 57.4, 356, 69, 383, 62.5],
    [190.5, 14.8, 242.8, 2.8, 252, 24.4], [208.7, 10, 217, 34], [187, 1, 190.5, 14.8], [305, 17, 336, 6.8, 346, 21.6],
    [144.3, 181.8, 172.7, 167, 182.5, 128.4], [166.5, 170.5, 162.5, 197.7], [356, 35.2, 393.5, 33.5],
    [394.6, 33, 399, 67], [391, 18.7, 423, 2], [400, 67, 436.7, 72], [456, 3.4, 455, 36.4, 465, 42, 439, 62],
    [465, 42, 482, 46.6], [478, 0, 476.5, 22, 506, 34, 505, 66], [486.7, 27.3, 478.7, 77.3], [511.7, 3.4, 506, 17],
    [468, 108, 482, 85, 513, 112, 523.6, 87.5], [427, 72.7, 420, 146.6], [397, 96.6, 423, 103],
    [449, 95.5, 445.8, 128.4], [383, 139, 420, 121.6], [419.6, 146.6, 473, 186.4], [442.4, 127.3, 469.6, 147.7],
    [437.8, 162.5, 411.7, 209], [453, 175, 445, 204.5, 449, 217.5, 465, 241.4],
    [487.8, 121.6, 507, 167, 534, 156], [478.7, 142, 495.8, 137], [482, 164.8, 499.8, 149],
    [520.8, 127.3, 522, 139.8, 534, 134.5], [522, 161.4, 512, 216, 506, 248], [372, 192, 379, 218.6, 413, 232.3],
    [386, 224.3, 386, 289.7, 417.4, 303.3], [414, 224.3, 414, 261.3, 455, 276.6],
    [424.8, 265.2, 415.7, 340, 468.5, 388], [453.7, 274.3, 450.3, 323, 486.7, 364], [455, 223, 448, 246],
    [423, 348, 387.8, 386.8], [438.4, 364, 428.7, 404, 441, 417.5], [477.6, 357.3, 471.3, 388],
    [485, 317.5, 534, 307], [490.7, 288.5, 495.8, 314], [510.5, 313, 519.6, 359.5, 534, 358.4],
    [492.4, 341.4, 516, 338], [527, 360, 517.5, 425],
]
# Panes with no raised cuts: fine cracks, a wedge's sunk bands, or bare sky.
dark = [
    [(240.7, 84.7), (260.3, 84.7), (295.8, 178.8), (224.5, 185.5), (213.8, 122.3), (223.2, 118.3)],
    [(285.0, 185.5), (353.6, 161.3), (333.4, 207.1)],
    [(377.8, 135.8), (357.6, 176.1), (399.3, 199.0)],
    [(474.6, 240.7), (520.3, 260.8), (471.9, 291.8)],
    [(0.0, 317.3), (56.5, 285.0), (28.2, 344.2), (0.0, 340.2)],
    [(236.6, 263.5), (268.9, 238.0), (301.2, 247.4), (320.0, 238.0), (289.1, 321.3), (279.7, 320.0)],
    [(311.9, 289.1), (385.9, 272.9), (385.9, 289.1), (406.6, 300.6), (309.2, 357.6), (290.4, 322.7)],
    [(107.6, 333.4), (117.0, 330.7), (121.0, 297.1), (170.8, 299.8), (204.4, 376.5), (129.1, 387.2)],
    [(125.0, 78.0), (173.4, 65.9), (150.6, 106.2)],
    [(73.9, 33.6), (110.2, 8.1), (145.2, 8.1), (107.6, 60.5)],
    [(306.5, 63.2), (356.3, 72.6), (385.9, 65.3), (398.0, 68.6), (363.0, 139.8)],
    [(435.6, 164.0), (473.3, 188.2), (454.4, 177.5), (445.0, 207.1), (454.4, 223.2), (446.4, 244.7), (412.8, 208.4)],
    [(506.9, 247.4), (523.0, 161.3), (534.0, 172.1), (534.0, 255.5)],
    [(103.5, 186.9), (139.8, 199.5), (107.6, 208.4)],
    [(381.8, 138.5), (398.0, 98.1), (423.5, 102.2), (420.0, 121.0)],
    [(437.0, 63.2), (462.5, 40.3), (483.2, 44.4), (476.0, 90.1), (462.5, 90.1)],
    [(510.9, 5.4), (534.0, 5.4), (534.0, 48.4), (505.5, 29.6)],
    [(177.5, 37.6), (207.1, 36.3), (188.2, 59.2), (177.5, 60.5)],
    [(387.2, 387.2), (422.2, 348.2), (437.8, 363.0), (430.2, 387.2)],
]
# Those with cracks to be seen, by their place in the list.
crazed = (0, 5, 6, 7, 11, 12, 13, 14)
# Round discs, centre and radius. Later ones lie over earlier ones.
rounds = [
    (57.8, 53.8, 16.7), (76.6, 78.0, 14.8), (40.3, 122.3, 16.7), (146.6, 24.2, 15.6), (129.1, 57.8, 19.4), (204.4, 21.5, 12.1),
    (236.6, 21.5, 16.1), (299.8, 40.3, 16.7), (235.3, 57.8, 18.8), (182.9, 103.5, 21.0), (115.6, 115.6, 16.7), (79.3, 154.6, 21.0),
    (122.3, 177.5, 18.8), (71.3, 209.7, 16.1), (156.0, 146.6, 16.1), (180.2, 174.8, 13.4), (208.4, 172.1, 18.8), (208.4, 142.5, 19.4),
    (285.0, 94.1, 13.4), (320.0, 107.6, 16.1), (313.3, 142.5, 13.4), (340.2, 122.3, 20.2), (290.4, 145.2, 19.4), (325.4, 168.1, 13.4),
    (334.8, 153.3, 14.8), (37.6, 177.5, 12.9), (51.1, 277.0, 13.4), (39.0, 271.6, 16.1), (29.6, 228.6, 16.7), (260.8, 205.7, 17.5),
    (309.2, 216.5, 18.8), (169.4, 228.6, 18.8), (114.3, 268.9, 18.8), (228.6, 317.3, 13.4), (255.5, 318.6, 16.1), (225.9, 279.7, 20.2),
    (203.0, 291.8, 19.4), (63.2, 318.6, 21.5), (43.0, 363.0, 20.2), (110.2, 352.3, 12.1), (92.8, 376.5, 22.9), (363.0, 199.0, 16.1),
    (337.5, 238.0, 13.4), (336.1, 264.9, 17.5), (367.0, 267.6, 20.2), (406.0, 247.4, 17.5), (441.0, 290.4, 19.4), (466.5, 349.6, 20.2),
    (410.1, 311.9, 13.4), (380.5, 373.8, 12.1), (393.9, 340.2, 20.2), (418.1, 180.2, 13.4), (420.8, 161.3, 13.4), (400.7, 145.2, 19.4),
    (462.5, 196.3, 17.5), (455.8, 153.3, 21.5), (441.0, 96.8, 13.4), (500.2, 199.0, 16.1), (500.2, 170.8, 17.5), (490.7, 233.9, 14.8),
    (505.5, 328.1, 16.1), (505.5, 352.3, 16.1), (527.0, 328.1, 16.1), (510.9, 376.5, 20.2), (443.7, 20.2, 16.1), (506.9, 91.4, 14.8),
    (500.2, 51.1, 13.4), (352.3, 55.1, 17.5), (383.2, 44.4, 13.4), (415.5, 83.4, 12.1), (332.1, 20.2, 13.4),
]
# Cuts to be seen through the openings of the letters: each row runs between
# two middles, with its number of teeth, their slope in degrees, length and width.
between = [
    ((217, 335), (227, 352), 7, 12, 10, 1.7),
    ((314, 362), (327, 354), 6, 58, 10, 1.6),
    ((241, 347), (247, 351), 3, 62, 6, 1.5),
]
lone = [[357, 356, 364, 352, 363, 359]]
# Boxes of the two names, which stand before the glass.
names = [(165, 322, 369, 387), (13, 387, 519, 435)]


def flat(plate, corners):
    M = cv2.getPerspectiveTransform(np.float32(corners), np.float32([[0, 0], [W, 0], [W, H], [0, H]]))
    return cv2.warpPerspective(plate.astype('f4'), M, (W, H), flags=cv2.INTER_CUBIC)


def even(x, sigma):
    g = cv2.GaussianBlur(x.mean(2), (0, 0), sigma)
    g = g - cv2.blur(g, (241, 241))
    return g / np.sqrt(cv2.blur(g * g, (361, 361)) + 4)


def both(plates):
    a = flat(cv2.imread(str(plates / 'A47152S.jpg')), [[940, 741], [1503, 709], [1498, 1190], [940, 1197]])
    s = 2560 / 1300
    b = flat(cv2.imread(str(plates / 'A47153S.jpg')), np.multiply([[475, 378], [760, 362], [758, 603], [476, 606]], s))
    small = lambda g: cv2.resize(g, None, fx=.25, fy=.25, interpolation=cv2.INTER_AREA).astype('f4')
    warp = np.eye(3, dtype='f4')
    for blur in (9, 5):
        _, warp = cv2.findTransformECC(small(even(a, 5)), small(even(b, 5)), warp, cv2.MOTION_HOMOGRAPHY, (3, 60, 1e-5), None, blur)
    S = np.diag([4, 4, 1.])
    b = cv2.warpPerspective(b, S @ warp @ np.linalg.inv(S), (W, H), flags=cv2.INTER_CUBIC | cv2.WARP_INVERSE_MAP)
    return even(a, 1.6) + even(b, 1.6)


def settle(m, lines, reach, width=.5):
    """Move each point up to `reach` cm to where its two bars lie brightest."""
    soft = cv2.GaussianBlur(m, (0, 0), width * k)

    def score(p, q):
        n = max(8, int(np.hypot(*(q - p)) * 2))
        t = np.linspace(.08, .92, n)[:, None]
        at = ((p + (q - p) * t) * k).astype('f4')
        return cv2.remap(soft, at[None, :, 0], at[None, :, 1], cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE).mean()

    out = []
    steps = np.arange(-reach, reach + .01, .5)
    for line in lines:
        p = np.float64(line).reshape(-1, 2)
        for _ in range(2):
            for i in range(len(p)):
                best = None
                for dx in steps:
                    for dy in steps:
                        q = p[i] + (dx, dy)
                        s = sum(score(q, p[j]) for j in (i - 1, i + 1) if 0 <= j < len(p)) - .012 * (dx * dx + dy * dy)
                        if best is None or s > best[0]:
                            best = s, q
                p[i] = best[1]
        # An end on the frame stays there.
        for i in (0, -1):
            for axis, far in ((0, 534), (1, 435)):
                v = line[2 * i + axis] if i == 0 else line[len(line) - 2 + axis]
                if v in (0, far):
                    p[i][axis] = v
        out.append(p)
    return out


def away(q, line):
    a, d = line[:-1], np.diff(line, axis=0)
    t = np.clip(((q - a) * d).sum(1) / (d * d).sum(1), 0, 1)
    return np.hypot(*(a + d * t[:, None] - q).T).min()


def thinned(on):
    """Wear a mask down to lines one pixel wide (Zhang and Suen)."""
    on = on.copy()
    while True:
        before = on.sum()
        for step in (0, 1):
            n = [np.roll(on, s, (0, 1)) for s in ((1, 0), (1, -1), (0, -1), (-1, -1), (-1, 0), (-1, 1), (0, 1), (1, 1))]
            ring = sum(n)
            rises = sum((n[i] == 0) & (n[(i + 1) % 8] == 1) for i in range(8))
            a, b = ((0, 2, 4), (2, 4, 6)) if step == 0 else ((0, 2, 6), (0, 4, 6))
            gone = (on == 1) & (ring > 1) & (ring < 7) & (rises == 1)
            for t in (a, b):
                gone &= n[t[0]] * n[t[1]] * n[t[2]] == 0
            on[gone] = 0
        if on.sum() == before:
            return on


def walks(on):
    """The lines of a thinned mask, each from one end or fork to the next."""
    left = set(zip(*np.nonzero(on)[::-1]))
    touch = lambda p: [(p[0] + x, p[1] + y) for x, y in ((1, 0), (-1, 0), (0, 1), (0, -1), (1, 1), (-1, 1), (1, -1), (-1, -1)) if (p[0] + x, p[1] + y) in left]
    ends = sorted(left, key=lambda p: len(touch(p)) != 1)
    for start in ends:
        if start not in left:
            continue
        line = [start]
        left.discard(start)
        while near := touch(line[-1]):
            line.append(near[0])
            left.discard(near[0])
        yield np.array(line)


def middle(q):
    m = cv2.moments(q[:, None].astype('f4'))
    return np.array([m['m10'], m['m01']]) / m['m00'] if m['m00'] else q.mean(0)


def turns(q):
    p = np.roll(q, -1, 0)
    return -(q[:, 0] * p[:, 1] - q[:, 1] * p[:, 0])


def main():
    m = both(Path(sys.argv[1]))
    fine = settle(m, thin, 1.5)
    broad = settle(np.minimum(m, 1.6), heavy, 1.5, 1.2)
    # Each end runs to the next bar, and no further.
    for i, p in enumerate(fine):
        others = [q for j, q in enumerate(fine) if j != i] + broad
        for a, b in ((0, 1), (-1, -2)):
            u = (p[a] - p[b]) / np.hypot(*(p[a] - p[b]))
            back = min(4., .45 * np.hypot(*(p[a] - p[b])))
            # The plates lose a lead in the shadow of a broad bar, a hand short of it.
            reach = 5 if min(away(p[a], line) for line in broad) > 9 else 16
            at = [p[a] + u * t for t in np.arange(-back, reach, .2)]
            far = [min(away(q, line) for line in others) for q in at]
            if min(far) < .8:
                p[a] = at[int(np.argmax(np.array(far) < .8))] + u * .5
    leads = np.zeros((H, W), 'u1')
    for lines, width in ((fine, 2.6), (broad, 8.4)):
        for p in lines:
            cv2.polylines(leads, [np.round(p * k * 16).astype(int)], False, 255, int(width * k), cv2.LINE_AA, 4)
    bare = np.zeros_like(leads)
    for l, t, r, b in names:
        bare[t * k:b * k, l * k:r * k] = 255
    named = bare.copy()
    for p in dark:
        cv2.fillPoly(bare, [np.round(np.float64(p) * k).astype(int)], 255)
    edge = np.ones_like(leads) * 255
    edge[4 * k:-1, 4 * k:-4 * k] = 0
    cover = np.maximum(np.maximum(leads, bare), edge)

    # Raised cuts stand out from what lies within 3 cm of them. A line drawn
    # through the sky's reflection does not, nor does a whole pale pane.
    body = m.copy()
    body[cover > 128] = np.median(m)
    ring = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (6 * k + 1, 6 * k + 1))
    top = body - cv2.GaussianBlur(cv2.morphologyEx(body, cv2.MORPH_OPEN, ring), (0, 0), 3)
    # Each is cut off at half the height of its own peak, so neighbours part.
    fine_top = cv2.resize(top, None, fx=2, fy=2, interpolation=cv2.INTER_CUBIC)
    near = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5 * k + 1, 5 * k + 1))
    peak = cv2.GaussianBlur(cv2.dilate(fine_top, near), (0, 0), 3)
    free = cv2.resize(cover, None, fx=2, fy=2, interpolation=cv2.INTER_LINEAR) < 128
    cuts = []

    def blobs(inside, level, x0, y0):
        h, w = inside.shape
        t, p = fine_top[y0:y0 + h, x0:x0 + w], peak[y0:y0 + h, x0:x0 + w]
        on = ((t > np.maximum(1.1, level * p)) & inside).astype('u1')
        found, _ = cv2.findContours(on, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
        return [(c + (x0, y0)).astype('i4') for c in found if cv2.contourArea(c) > .8 * (2 * k) ** 2]

    # Cuts that hang together are parted at the first level that yields two or
    # more. A blob that never divides is one cut, such as an arrow.
    def part(c, level):
        area = cv2.contourArea(c)
        hull = cv2.convexHull(c)
        solid = area / cv2.contourArea(hull)
        area /= (2 * k) ** 2
        x, y, w, h = cv2.boundingRect(c)
        if solid < .86 or area > 14:
            own = np.zeros((h, w), 'u1')
            cv2.drawContours(own, [c], -1, 1, -1, offset=(-x, -y))
            for higher in np.arange(level + .04, .95, .04):
                parts = [q for q in blobs(own > 0, higher, x, y) if cv2.contourArea(q) > (.1 * area if area < 25 else 1.5) * (2 * k) ** 2]
                # Grain on a broad bright cut also breaks it up; that is no parting.
                kept = sum(cv2.contourArea(q) for q in parts) / (2 * k) ** 2
                clean = min((cv2.contourArea(q) / cv2.contourArea(cv2.convexHull(q)) for q in parts), default=0)
                if parts and (area > 25 or (len(parts) > 1 and kept > .5 * area and clean > solid + .03)):
                    for q in parts:
                        part(q, higher)
                    return
        # A cut has a bright heart. Grain in the dark panes has none.
        if solid < .6 or area > 40 or fine_top[y:y + h, x:x + w].max() < 2.1:
            return
        _, sides, _ = cv2.minAreaRect(c)
        # A long hair beside a lead is the lead's own bright edge.
        if min(sides) < .16 * max(sides) and max(sides) > 10 * k:
            return
        q = cv2.approxPolyDP(hull if solid > .82 else c, .28 * 2 * k, True).reshape(-1, 2)
        if len(q) < 3:
            return
        cuts.append(np.round(q / (2 * k), 1))

    for c in blobs(free, .52, 0, 0):
        part(c, .52)

    for a, b, n, slope, length, width in between:
        u = np.array([np.cos(np.radians(slope)), np.sin(np.radians(slope))])
        w = np.array([-u[1], u[0]]) * width / 2
        for t in np.linspace(0, 1, n):
            c = np.add(a, np.subtract(b, a) * t)
            cuts.append(np.round([c - u * length / 2 - w * .7, c - u * length / 2 + w * .7, c + u * length / 2 + w, c + u * length / 2 - w], 1))
    cuts += [np.float64(p).reshape(-1, 2) for p in lone]

    # The panes themselves, each run on under the leads round it.
    grow = lambda on, by: cv2.dilate(on.astype('u1'), np.ones((by * k, by * k), 'u1'))
    outline = lambda on: max(cv2.findContours(on, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)[0], key=cv2.contourArea)
    trace = lambda on, by: cv2.approxPolyDP(outline(on), by * k, True).reshape(-1, 2) / k
    dim, light = [], (leads < 128).astype('u1')
    for p in dark:
        on = np.zeros((H, W), 'u1')
        cv2.fillPoly(on, [np.round(np.float64(p) * k).astype(int)], 1)
        on = grow(on, 5)
        on[leads > 128] = 0
        most = np.zeros((H, W), 'u1')
        cv2.drawContours(most, [outline(on)], -1, 1, -1)
        light[most > 0] = 0
        dim.append(trace(grow(most, 3), .4))
    count, own, stats, _ = cv2.connectedComponentsWithStats(light, connectivity=4)
    panes = [trace(grow(own == i, 3), .4) for i in range(1, count) if stats[i, cv2.CC_STAT_AREA] > 5 * k * k]

    # Each disc ends at the leads round its own pane.
    rims, discs = [], []
    over = np.zeros((H, W), 'u1')
    for x, y, r in reversed(rounds):
        own = np.zeros((H, W), 'u1')
        cv2.circle(own, (round(x * k * 16), round(y * k * 16)), round(r * k * 16), 1, -1, cv2.LINE_8, 4)
        whole = own.copy()
        own[(leads > 128) | (over > 0)] = 0
        over |= whole
        most = np.zeros((H, W), 'u1')
        cv2.drawContours(most, [outline(own)], -1, 1, -1)
        rims.append(trace(most, .18))
        discs.append(trace(cv2.erode(most, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * k + 1, 2 * k + 1))), .18))

    # The dark panes are crazed with fine pale lines.
    line = cv2.GaussianBlur(m, (0, 0), 2) - cv2.GaussianBlur(m, (0, 0), 6)
    on = np.zeros((H, W), 'u1')
    for i in crazed:
        cv2.fillPoly(on, [np.round(np.float64(dark[i]) * k).astype(int)], 1)
    on[(cv2.dilate(np.maximum(leads, named), np.ones((9, 9))) > 0) | (line < .17)] = 0
    on[:, -4 * k:] = 0
    cracks = [cv2.approxPolyDP(c[:, None].astype('i4'), .25 * k, False).reshape(-1, 2) / k
              for c in walks(thinned(on)) if len(c) > 5 * k]

    # Between the bright cuts lie shallower ones, seen as paler strokes.
    taken = np.zeros((H, W), 'u1')
    for q in cuts:
        cv2.fillPoly(taken, [np.round(q * k).astype(int)], 1)
    taken = cv2.dilate(taken, np.ones((k + 1, k + 1), 'u1'))
    pale = cv2.GaussianBlur(m, (0, 0), 1.6) - cv2.GaussianBlur(m, (0, 0), 9)
    soft = ((pale > .25) & (taken == 0) & (cover < 128)).astype('u1')
    found, _ = cv2.findContours(soft, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
    shallow = []
    for c in found:
        if 1.6 < cv2.contourArea(c) / k ** 2 < 30:
            q = cv2.approxPolyDP(c, .35 * k, True).reshape(-1, 2) / k
            _, sides, _ = cv2.minAreaRect(c)
            x, y = q.mean(0)
            # The discs are plain inside their teeth: what shows there is grain.
            plain = any(np.hypot(x - X, y - Y) < .66 * r for X, Y, r in rounds)
            if len(q) > 2 and not plain and (max(sides) < 9 * k or min(sides) > .2 * max(sides)):
                shallow.append(q)

    # The model raises each cut to its middle, which every side must face.
    shallow = [np.round(q, 1) for q in shallow]
    for part in (cuts, shallow):
        for i, q in enumerate(part):
            if turns(q - middle(q)).min() <= .02:
                q = cv2.convexHull(q[:, None].astype('f4')).reshape(-1, 2)
                part[i] = q if turns(q - middle(q)).min() > 0 else q[::-1]
    shallow = [q for q in shallow if cv2.contourArea(q.astype('f4')) > 1.2 and turns(q - middle(q)).min() > 0]

    flatten = lambda ps: [[round(float(v), 1) for v in p.ravel()] for p in ps]
    data = {'heavy': flatten(broad), 'thin': flatten(fine), 'panes': flatten(panes), 'dim': flatten(dim), 'rims': flatten(rims), 'discs': flatten(discs), 'cuts': flatten(cuts), 'shallow': flatten(shallow), 'cracks': flatten(cracks)}
    (root / 'src/places/pomone/pomoneGlass.json').write_text(json.dumps(data, separators=(',', ':')) + '\n')
    print(len(shallow), 'shallow,', len(panes), 'panes,', len(cuts), 'cuts,', sum(len(c) for c in cuts), 'corners,', len(cracks), 'cracks,', sum(len(c) for c in cracks), 'corners')
    if '--look' in sys.argv:
        v = cv2.cvtColor(np.clip((m + 3) / 8 * 255, 0, 255).astype('u1'), cv2.COLOR_GRAY2BGR)
        for ps, c, w in ((fine, (80, 255, 80), 2), (broad, (70, 70, 255), 2)):
            for p in ps:
                cv2.polylines(v, [np.round(p * k).astype(int)], False, c, w, cv2.LINE_AA)
        for q in cuts:
            cv2.polylines(v, [np.round(q * k).astype(int)], True, (255, 160, 0), 1, cv2.LINE_AA)
        for ps, c in ((discs, (0, 220, 255)), (cracks, (255, 0, 255)), (shallow, (0, 140, 255))):
            for q in ps:
                cv2.polylines(v, [np.round(q * k).astype(int)], ps is not cracks, c, 1, cv2.LINE_AA)
        out = Path(sys.argv[sys.argv.index('--look') + 1])
        cv2.imwrite(str(out / 'trace.jpg'), v)


main()
