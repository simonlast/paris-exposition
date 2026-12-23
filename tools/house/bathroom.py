"""Pictures of the bathroom in the Hôtel du Collectionneur.

python3 tools/house/bathroom.py <folder>

The folder holds marble-west.png, marble-north.png and bath-ceiling.png, squared up from
plate 44 of Ruhlmann's album at the Musée des Arts décoratifs, and marble-pool.png from
plate 42. The plates may only be linked, so the veins of the marble and the silver lines
of the ceiling are drawn again in a few flat tones. La Construction moderne of 3 January
1926 names the stone: white Paonazzo with its veins.
"""
import sys

import cv2
import numpy as np

folder = sys.argv[1] + "/"
rng = np.random.default_rng(44)
read = lambda n: cv2.imread(folder + n, 0).astype(np.float32)
soft = lambda a, s: cv2.GaussianBlur(a, (0, 0), s)


def save(name, rgb, quality):
    o = np.clip(rgb, 0, 255).astype(np.uint8)[..., ::-1]
    cv2.imwrite(f"public/paintings/{name}.webp", o, [cv2.IMWRITE_WEBP_QUALITY, quality])


def ridge(a, s):
    b = soft(a, s)
    xx, yy, xy = (cv2.Sobel(b, cv2.CV_32F, *d) for d in ((2, 0), (0, 2), (1, 1)))
    return np.maximum((xx + yy) / 2 + np.sqrt((xx - yy) ** 2 / 4 + xy**2), 0) * s**1.5


def marble(name, file, hidden, joints, fine, strength=1, quality=80):
    """White stone with the veins of the plate. `hidden` is what stands before it, in
    pixels: boxes, or circles given as (x, y, r). Veins run on across `joints`."""
    a = read(file)
    seam = np.zeros(a.shape, np.uint8)
    for x, y, X, Y in joints:
        seam[y:Y, x:X] = 255
    a = cv2.inpaint(a.astype(np.uint8), seam, 5, cv2.INPAINT_TELEA).astype(np.float32)
    free = np.ones(a.shape, np.float32)
    for h in hidden:
        if len(h) == 3:
            cv2.circle(free, h[:2], h[2], 0, -1)
        else:
            free[h[1] : h[3], h[0] : h[2]] = 0
    # Fill what is hidden with the tone around it, so that its outline makes no vein.
    near = soft(a * free, 40) / np.maximum(soft(free, 40), 1e-3)
    a = np.where(free > 0, a, near)
    free = np.clip(soft(cv2.erode(free, np.ones((9, 9))), 5) * 1.6 - 0.6, 0, 1)
    even = a / np.maximum(soft(a, 70), 1)
    line = np.maximum(ridge(even, fine), 0.8 * ridge(even, fine * 2.2)) * free
    level = np.percentile(line, 97.5)
    vein = np.clip(line / level - 0.32, 0, 1) ** 0.9
    # Specks are dust and grain, not veins.
    _, lab, stats, _ = cv2.connectedComponentsWithStats(np.uint8(vein > 0.12), connectivity=8)
    vein *= soft(np.float32((stats[:, 4] > 150) & (np.arange(len(stats)) > 0))[lab], 1)
    # The veins break up in the grain of the plate; a wider blur joins them again.
    vein = np.maximum(soft(vein, 0.8), 0.9 * soft(vein, 2.2))
    haze = np.clip((soft(even, fine * 14) - soft(even, fine * 3)) * 26 * free, 0, 1)
    haze = np.maximum(haze, np.clip(soft(vein, fine * 4) * 1.6, 0, 0.8))
    white, grey, dark = map(np.float32, [(228, 224, 214), (194, 191, 186), (104, 104, 110)])
    out = white + (grey - white) * (0.75 * haze)[..., None]
    out = out + (dark - out) * (strength * vein)[..., None]
    drift = soft(rng.normal(0, 1, a.shape).astype(np.float32), 45)
    out *= 1 + 0.014 * (drift / drift.std())[..., None]
    save(name, out, quality)


# Boxes were read at 0.6394 of the squared-up size.
box = lambda *v: tuple(int(q * 1.564) for q in v)
marble(
    "house-paonazzo-west",
    "marble-west.png",
    [box(0, 78, 206, 158), box(613, 342, 142), box(222, 474, 825, 648), box(440, 600, 630, 774), box(0, 516, 46, 774), box(860, 0, 943, 774)],
    [box(232, 0, 266, 774), box(454, 0, 462, 774), box(0, 0, 943, 16), box(0, 758, 943, 774)],
    1.7,
    0.5,
)
shift = lambda x, y, X, Y: box(max(0, x - 943), y, X - 943, Y)
marble(
    "house-paonazzo-north",
    "marble-north.png",
    [shift(1086, 126, 1660, 552), shift(1112, 526, 1690, 586), shift(1540, 516, 1800, 774), shift(943, 0, 1000, 774), shift(990, 76, 1024, 126), shift(1770, 86, 1800, 130)],
    [shift(943, 0, 1800, 28), shift(943, 757, 1800, 774), shift(1010, 0, 1026, 774), shift(1728, 0, 1744, 774), shift(1090, 0, 1100, 774), shift(1646, 0, 1656, 774)],
    1.7,
    0.5,
)
marble(
    "house-paonazzo-bath",
    "marble-pool.png",
    [(810, 181, 84), (712, 272, 36), (901, 275, 36), (700, 352, 918, 396), (0, 0, 62, 486), (1498, 280, 1620, 486), (1562, 0, 1620, 486), (0, 278, 92, 486), (0, 0, 1620, 22)],
    [(0, 50, 1620, 62), (60, 276, 382, 345), (1236, 278, 1500, 345), (356, 0, 384, 486), (1230, 0, 1254, 486), (370, 468, 1240, 486)],
    2.2,
)

# ---- Silver lines and dots of the ceiling: 2.34 by 2.37 m at 400 px to the metre. Read as
# straight strokes from the plate; the part over the bath, which no plate shows, is the
# same drawing turned half round.
S = 400
a = read("bath-ceiling.png")
flat = a - soft(a, 14)
flat /= np.sqrt(soft(flat * flat, 50)) + 1.2
lit = cv2.createLineSegmentDetector(0)
W, H = int(2.34 * S), int(2.37 * S)
ink = np.zeros((H, W), np.uint8)
left, top = int(0.17 * S), int(0.18 * S)
strokes = []
for sign in (1, -1):
    r = ridge(-flat * sign, 1.5)
    seen = np.uint8(np.clip(r / np.percentile(r, 99) * 255, 0, 255))
    found = lit.detect(seen)[0]
    for x, y, X, Y in found.reshape(-1, 4):
        long = np.hypot(X - x, Y - y)
        slope = np.degrees(np.arctan2(Y - y, X - x)) % 180
        # The rods of the lamp hang across it, steep and long; the recess has straight sides.
        rod = 100 < slope < 122 and x > 420
        side = min(slope, 180 - slope) < 2.5 or abs(slope - 90) < (3 if long > 90 else 1)
        if long < 22 or rod or side or max(y, Y) > 718 or min(x, X) < 100 or max(x, X) > 985:
            continue
        strokes.append(np.float32([[x, y], [X, Y]]) - [left, top])
# Each stroke is found along both of its edges: keep one.
kept = []
for s in sorted(strokes, key=lambda s: -np.hypot(*(s[1] - s[0]))):
    d = (s[1] - s[0]) / np.hypot(*(s[1] - s[0]))
    twin = False
    for t in kept:
        e = (t[1] - t[0]) / np.hypot(*(t[1] - t[0]))
        m = s.mean(0) - t[0]
        if abs(d @ e) > 0.985 and abs(m[0] * e[1] - m[1] * e[0]) < 13 and -10 < m @ e < np.hypot(*(t[1] - t[0])) + 10:
            twin = True
    if not twin:
        kept.append(s)
print(len(kept), "strokes")
dots = []
_, _, stats, middle = cv2.connectedComponentsWithStats(np.uint8(soft(flat, 0.8) > 2.2))
for (x, y, w, h, area), c in zip(stats[1:], middle[1:]):
    if 14 < area < 90 and max(w, h) < 1.5 * min(w, h) and area > 0.6 * w * h and c[1] < 700:
        dots.append((c - [left, top], np.sqrt(area / np.pi)))
print(len(dots), "dots")
for turned in (False, True):
    place = lambda p: ((W, H) - np.float32(p) if turned else np.float32(p))
    for n, s in enumerate(kept):
        p, q = place(s[0]), place(s[1])
        if turned and max(p[1], q[1]) < 640:
            continue
        cv2.line(ink, *[tuple(int(c * 16) for c in v) for v in (p, q)], 255, 2 + (n % 3 == 0), cv2.LINE_AA, 4)
    for c, r in dots:
        p = place(c)
        if not turned or p[1] > 640:
            cv2.circle(ink, tuple(int(v * 16) for v in p), int(r * 14), 255, -1, cv2.LINE_AA, 4)
base = np.float32([188, 187, 183]) * np.ones((H, W, 1), np.float32)
silver = np.float32([232, 231, 226])
save("house-silver", base + (silver - base) * (ink[..., None] / 255.0), 86)
