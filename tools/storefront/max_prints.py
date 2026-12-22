"""Draw the furs, cloths, card and carpets of Fourrures MAX as one atlas.

Writes src/max.webp and tools/storefront/max.json (regions). The plate is black
and white: shapes and tones follow it, hues are inferred. The card repeats the
traced panel, as the plate shows. Usage: python tools/storefront/max_prints.py <bold-font.ttf>
"""
import json
import sys
from pathlib import Path

import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFont

root = Path(__file__).resolve().parents[2]
S = 2048
atlas = np.zeros((S, S, 4), np.uint8)
atlas[..., :3] = (70, 58, 48)
atlas[..., 3] = 255
rects = {}
rng = np.random.default_rng(1925)
rgb = lambda *c: np.float32(c)[None, None]


def blur(a, x, y=None):
    return cv2.GaussianBlur(a.astype(np.float32), (0, 0), x, sigmaY=y or x)


def noise(h, w, x, y=None):
    n = blur(rng.normal(size=(h, w)), x, y)
    return n / n.std()


def place(name, im, x, y):
    h, w = im.shape[:2]
    if x + w > S or y + h > S:
        raise ValueError(name)
    atlas[y : y + h, x : x + w, : im.shape[2]] = np.clip(im, 0, 255).astype(np.uint8)
    rects[name] = [x, y, w, h]


def curve(points, n=24):
    """A smooth line through the given points."""
    p = np.float32([points[0], *points, points[-1]])
    t = np.linspace(0, 1, n, endpoint=False)[:, None]
    out = [
        0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t**2 + (3 * b - a - 3 * c + d) * t**3)
        for a, b, c, d in zip(p, p[1:], p[2:], p[3:])
    ]
    return np.vstack([*out, p[-1:]])


def brush(mask, points, width, k):
    """A stroke whose width follows the pen: thin at both ends unless given."""
    line = curve(points, 90) * k
    n = len(line)
    for i, (x, y) in enumerate(line):
        t = i / (n - 1)
        w = np.interp(t, np.linspace(0, 1, len(width)), width) * k / 2
        cv2.circle(mask, (round(x * 16), round(y * 16)), round(w * 16), 255, -1, cv2.LINE_AA, 4)


# Show card. The plate gives 160 by 285 pixels: the coat with its dark back
# seam, cuff and curled hem, the deer that turns to it, a ground line, the
# name in quick pen strokes and a framed line of small print.
def card():
    w, h, k = 440, 766, 0.44 * 3
    paper = np.full((h * 3, w * 3), 0, np.uint8)
    ink, wash = paper.copy(), paper.copy()
    line = lambda pts, width: brush(ink, pts, width, k)
    fill = lambda pts: cv2.fillPoly(wash, [np.int32(curve([*pts, pts[0]]) * k)], 255, cv2.LINE_AA)
    # Coat: two facings with a pale opening between, and the shoulders.
    fill([(286, 470), (330, 480), (352, 560), (358, 700), (352, 860), (330, 962), (296, 976), (300, 800), (318, 660)])
    fill([(408, 560), (440, 600), (446, 740), (440, 900), (418, 990), (400, 900), (398, 740)])
    fill([(300, 440), (350, 480), (400, 500), (452, 470), (482, 480), (470, 580), (432, 640), (396, 570), (330, 560)])
    line([(284, 456), (280, 520), (296, 580)], [16, 24, 12])
    line([(262, 616), (246, 662), (292, 700), (330, 650), (296, 604)], [14, 20, 10, 14, 6])
    line([(294, 700), (290, 840), (284, 984)], [8, 22, 34])
    line([(182, 696), (214, 738), (262, 768)], [6, 14, 8])
    line([(196, 958), (186, 1000), (220, 1040), (268, 1052)], [20, 12, 14, 4])
    line([(476, 440), (484, 500), (462, 600)], [5, 12, 6])
    # Deer.
    fill([(548, 600), (590, 594), (572, 650), (552, 730), (640, 762), (760, 786), (806, 830), (800, 900), (748, 962),
          (728, 870), (700, 846), (560, 880), (516, 850), (482, 770), (496, 690)])  # fmt: skip
    line([(488, 540), (540, 566), (588, 580), (584, 620), (556, 690)], [4, 9, 12, 6, 4])
    line([(546, 880), (556, 990), (552, 1066), (562, 1140)], [12, 10, 7, 9])
    line([(752, 960), (742, 1040), (706, 1120)], [16, 7, 6])
    line([(800, 880), (836, 980), (858, 1050), (866, 1130)], [16, 14, 7, 7])
    line([(108, 1144), (500, 1138), (876, 1134)], [7, 10, 5])
    line([(170, 1118), (300, 1104), (390, 1118)], [4, 10, 3])
    # MAX, in the slanting script of the panel.
    line([(180, 1350), (250, 1290), (302, 1228)], [20, 24, 20])
    line([(328, 1240), (312, 1300), (290, 1350)], [18, 24, 18])
    line([(420, 1200), (366, 1262), (350, 1340), (384, 1420), (430, 1452)], [6, 11, 18, 14, 4])
    line([(398, 1354), (446, 1322), (520, 1262), (590, 1170)], [8, 16, 9, 6])
    line([(440, 1240), (500, 1252), (518, 1330), (560, 1388), (600, 1380)], [6, 12, 12, 13, 5])
    line([(840, 1190), (736, 1276), (660, 1360), (592, 1416)], [6, 12, 10, 14])
    line([(676, 1190), (724, 1268), (770, 1324), (836, 1346)], [6, 13, 13, 5])
    for y in (1502, 1622):
        line([(196, y), (858, y - 4)], [4, 4])
    line([(196, 1502), (196, 1622)], [4, 4])
    line([(858, 1498), (858, 1618)], [4, 4])
    down = lambda m: cv2.resize(m, (w, h), interpolation=cv2.INTER_AREA).astype(np.float32)[..., None] / 255
    ink, wash = down(ink), down(wash)
    im = rgb(236, 226, 202) * (1 + 0.012 * noise(h, w, 0.8) + 0.012 * noise(h, w, 40))[..., None]
    wash = wash * (0.72 + 0.16 * noise(h, w, 9)[..., None])
    im = im * (1 - 0.62 * wash) + rgb(150, 104, 66) * 0.62 * wash
    im = im * (1 - 0.92 * ink) + rgb(48, 32, 26) * 0.92 * ink
    # Small print, too fine to read in the plate, stays a grey line.
    im[688:694, 110:350] *= (1 - 0.3 * (rng.random((6, 240)) > 0.45))[..., None]
    for m in (22,):
        cv2.rectangle(im, (m, m), (w - m, h - m), (150, 118, 82), 1, cv2.LINE_AA)
    return im


place('card', card(), 0, 0)
place('cardback', rgb(58, 47, 40) * (1 + 0.06 * noise(120, 120, 1))[..., None], 444, 0)

# Label of the makers of the figures, at the left edge of the window.
f = ImageFont.truetype(sys.argv[1], 180)
t = Image.new('RGB', (760, 440), (236, 228, 206))
d = ImageDraw.Draw(t)
b = d.textbbox((0, 0), 'SIEGEL', font=f)
word = Image.new('L', (b[2] - b[0], b[3] - b[1]))
ImageDraw.Draw(word).text((-b[0], -b[1]), 'SIEGEL', 255, font=f)
word = word.resize((620, 210), 1)
t.paste((34, 27, 24), (70, 115), word)
place('label', np.asarray(t.resize((190, 110), 1)).astype(np.float32), 568, 0)

# Awning: cream and brown bands parted by three thin lines, 24 cm to the repeat.
u = np.linspace(0, 1, 256, endpoint=False)
stripe = np.zeros(256)
stripe[(u < 0.40)] = 1
for c in (0.45, 0.5, 0.55, 0.85, 0.9, 0.95):
    stripe[np.abs(u - c) < 0.014] = 1
stripe = blur(np.tile(stripe, (64, 3)), 0.8)[:, 256:512, None]
weave = (1 + 0.04 * noise(64, 256, 0.7, 0.7) + 0.05 * noise(64, 256, 12))[..., None]
place('stripe', (rgb(232, 218, 186) * stripe + rgb(70, 46, 34) * (1 - stripe)) * weave, 568, 116)


# White peltry worked in upright skins. Nap, not cloth: soft furrows, and a
# faint seam where two skins meet.
def skins(h, w, n, base, depth):
    lay = noise(h, w, 1.1, 7) * 0.5 + noise(h, w, 4, 26) * 0.7 + noise(h, w, 24, 60) * 0.5
    x = np.linspace(0, n, w, endpoint=False)[None] + 0.012 * noise(h, w, 2, 40)
    seam = np.exp(-(((x % 1) - 0.5) ** 2) / 0.00035)
    return base * (1 + depth * lay - 0.1 * seam)[..., None]


cape = skins(620, 420, 3, rgb(240, 234, 220), 0.026)
place('cape', cape, 444, 190)
coat = skins(620, 420, 4, rgb(236, 229, 214), 0.024)
# Braid down the middle of the coat: a narrow dark cord with pale stitches.
c = 210
yy = np.arange(620)
for dx, r, tone in ((0, 3.1, 0.24),):
    band = np.clip(r - np.abs(np.arange(420) - c - dx) + 0.5, 0, 1)[None, :, None]
    coat = coat * (1 - band * (1 - tone))
for y in range(3, 620, 9):
    coat[y : y + 3, c - 1 : c + 2] = (150, 132, 108)
place('coat', coat, 868, 190)
place('piping', rgb(74, 56, 44) * (1 + 0.08 * noise(620, 40, 0.8))[..., None], 1292, 190)

# Black silk velvet for the coat seen from behind.
place('black', rgb(33, 27, 26) * (1 + 0.1 * noise(300, 300, 0.8, 4) + 0.1 * noise(300, 300, 20))[..., None], 1336, 0)
place('velvet', rgb(66, 40, 32) * (1 + 0.1 * noise(300, 200, 0.9, 4) + 0.1 * noise(300, 200, 20))[..., None], 1640, 0)
place('satin', rgb(176, 150, 118) * (1 + 0.05 * noise(300, 200, 0.7, 14) + 0.05 * noise(300, 200, 26))[..., None], 1844, 0)


# Carpets. The pale one has a short pile. The dark one carries rows of small
# buff leaves and buds, as they stand on the block under the far figure.
place('pile', rgb(196, 180, 150) * (1 + 0.05 * noise(256, 256, 0.8) + 0.022 * noise(256, 256, 26))[..., None], 0, 1500)
buds = np.zeros((900, 1100), np.uint8)
leaf = [(0, -30), (22, -14), (26, 10), (8, 30), (-16, 24), (-26, 2), (-14, -20)]
bud = [(-6, -24), (10, -18), (14, 6), (2, 24), (-10, 14)]
twig = [(-30, -6), (-10, -12), (4, 0), (30, -10), (24, 4), (2, 14), (-14, 2), (-28, 6)]
crest = [(-30, 8), (-20, -20), (8, -28), (30, -8), (24, 16), (12, 0), (-8, -2), (-14, 18)]
for r in range(10):
    for q in range(11):
        kind = [leaf, twig, bud, crest][int(rng.integers(4))]
        p = curve([*kind, kind[0]], 8) * (0.72 + 0.4 * rng.random())
        a = rng.normal(0, 0.35) + (np.pi if rng.random() < 0.35 else 0)
        turn = np.float32([[np.cos(a), -np.sin(a)], [np.sin(a), np.cos(a)]])
        at = np.float32([50 + 100 * q + rng.normal(0, 9), 45 + 90 * r + rng.normal(0, 8)])
        cv2.fillPoly(buds, [np.int32((p @ turn.T + at) * 16)], 255, cv2.LINE_AA, 4)
        if rng.random() < 0.6:
            tip = at + rng.normal(0, 26, 2)
            cv2.line(buds, tuple(np.int32(at)), tuple(np.int32(tip)), 200, 5, cv2.LINE_AA)
buds = cv2.resize(buds, (440, 360), interpolation=cv2.INTER_AREA).astype(np.float32)[..., None] / 255
wool = (1 + 0.13 * noise(360, 440, 0.8) + 0.05 * noise(360, 440, 18))[..., None]
place('carpet', (rgb(54, 36, 33) * (1 - buds) + rgb(176, 146, 98) * buds) * wool, 1336, 304)

# The floor and the discs under the figures: near black, with groups of long
# buff leaf strokes that curve side by side. Straightened from the plate, a
# stroke is 4 to 9 cm long and the groups stand about 20 cm apart.
def leaves(size, metres, groups):
    k = 3
    m = np.zeros((size * k, size * k), np.uint8)
    unit = size / metres
    spots = []
    for _ in range(4000):
        if len(spots) == groups:
            break
        at = rng.random(2) * (metres - 0.06) + 0.03
        if all(np.hypot(*(at - q)) > 0.78 * metres / groups**0.5 for q in spots):
            spots.append(at)
    for at in spots:
        way, bend = rng.random() * 6.283, rng.choice([-1, 1]) * rng.uniform(0.2, 0.5)
        d, n = np.float32([np.cos(way), np.sin(way)]), np.float32([-np.sin(way), np.cos(way)])
        count = int(rng.integers(3, 6))
        for i in range(count):
            long = rng.uniform(0.045, 0.09) * (1 - 0.14 * abs(i - count / 2))
            off = at + n * 0.017 * (i - (count - 1) / 2) + d * rng.normal(0, 0.008)
            pts = [off + d * long * (t - 0.5) + n * bend * long * (t - 0.5) ** 2 * 2 for t in (0, 0.33, 0.66, 1)]
            brush(m, [tuple(p * unit) for p in pts], [2 * unit / 1000, 11 * unit / 1000, 9 * unit / 1000, 1.5 * unit / 1000], k)
        for _ in range(5):
            p = at + rng.normal(0, 0.07, 2)
            q = p + rng.normal(0, 0.012, 2)
            brush(m, [tuple(p * unit), tuple(q * unit)], [4 * unit / 1000, 3 * unit / 1000], k)
    m = cv2.resize(m, (size, size), interpolation=cv2.INTER_AREA).astype(np.float32)[..., None] / 255
    m = m * np.clip(0.85 + 0.2 * noise(size, size, 1.2), 0, 1)[..., None]
    wool = (1 + 0.16 * noise(size, size, 0.8) + 0.06 * noise(size, size, 14))[..., None]
    return (rgb(38, 26, 24) * (1 - m) + rgb(186, 158, 112) * m) * wool


place('mat', leaves(330, 0.62, 11), 300, 1710)
place('leaves', leaves(336, 0.6, 9), 640, 1710)

# Ocelot for the cap: rosettes that lengthen along the back.
h = w = 260
g = np.mgrid[0:11, 0:11].reshape(2, -1).T * (w / 10.0) + rng.normal(0, 4.5, (121, 2))
yy, xx = np.mgrid[0:h, 0:w]
gap = np.hypot((yy[..., None] - g[:, 0]) * 0.8, xx[..., None] - g[:, 1])
near = gap.min(-1)
angle = np.arctan2(yy - g[gap.argmin(-1), 0], xx - g[gap.argmin(-1), 1])
ring = np.exp(-((near - 8.2) ** 2) / 7.0) * (np.sin(angle * 3 + gap.argmin(-1)) > -0.62)
heart = np.exp(-(near**2) / 26.0)
hair = 1 + 0.12 * noise(h, w, 0.7, 2.6)
spots = rgb(222, 186, 134) * (1 - 0.35 * heart[..., None])
spots = spots * (1 - blur(ring, 0.8)[..., None]) + rgb(40, 26, 20) * blur(ring, 0.8)[..., None]
place('ocelot', spots * hair[..., None], 1780, 304)


# Fur in shells: the same hairs thin out from the skin to the tips.
def fur(name, base, tip, x, y, n=6, w=200, long=4.2, lock=(7, 16), wave=0.0):
    hair = rng.random((w, w))
    field = noise(w, w, 0.75, long) + noise(w, w, *lock) * 0.55
    if wave:
        # Long hair falls in curved strands.
        yy, xx = np.mgrid[0:w, 0:w].astype(np.float32)
        bend = wave * np.sin(yy * 2 * np.pi / w * 2 + 3 * noise(w, w, 30)).astype(np.float32)
        field = cv2.remap(field.astype(np.float32), xx + bend, yy, cv2.INTER_LINEAR, borderMode=cv2.BORDER_WRAP)
    rank = np.argsort(np.argsort(field.ravel())).reshape(w, w) / (w * w)
    for i in range(n):
        s = i / (n - 1)
        alpha = np.clip((rank - (0.0 if i == 0 else 0.12 + 0.62 * s)) * 9 + 0.5, 0, 1)
        c = np.float32(base) * (1 - s) + np.float32(tip) * s
        tone = (0.86 + 0.28 * hair) * (0.9 + 0.1 * np.clip(field, -1.5, 1.5))
        a = np.full((w, w), 255.0) if i == 0 else alpha * 255
        place(f'{name}{i}', np.dstack([c[None, None] * tone[..., None], a]), x + (w + 4) * i, y)


fur('monkey', (22, 17, 16), (62, 48, 40), 0, 1026, long=22, lock=(3, 44), wave=3)

fur('fox', (234, 228, 214), (248, 244, 234), 300, 1500, long=10, lock=(2.2, 18), wave=2.5)

# A painted wax face, seen from the front. 1 pixel is 0.75 mm.
face = np.full((1320, 960, 3), (232, 194, 162), np.float32)
m = lambda: np.zeros((1320, 960), np.uint8)
k = 4 / 0.75


def paint(points, width, colour, strength=1.0, soften=1.2, solid=False):
    """Coordinates in millimetres from the middle of the face, up positive."""
    global face
    a = m()
    p = [(480 + x * k, 660 - y * k) for x, y in points]
    if solid:
        cv2.fillPoly(a, [np.int32(curve([*p, p[0]]))], 255, cv2.LINE_AA)
    else:
        brush(a, p, [v * k for v in width], 1)
    a = blur(a, soften * k / 4)[..., None] / 255 * strength
    face = face * (1 - a) + np.float32(colour) * a


for s in (-1, 1):
    X = lambda pts: [(s * x, y) for x, y in pts]
    paint(X([(46, -22), (60, -14), (58, -34), (44, -38)]), 0, (214, 128, 106), 0.34, 26, True)
    paint(X([(16, 14), (30, 22), (48, 16), (50, 6), (32, 2), (16, 4)]), 0, (134, 92, 92), 0.4, 14, True)
    # White, iris, then the heavy upper line and the lashes.
    paint(X([(17, 1.5), (24, 7.2), (33, 8), (41, 4), (45, 0.5), (35, -3.6), (24, -3)]), 0, (240, 234, 220), 1, 1, True)
    paint([(s * 30 + 1.5 + 5.4 * np.cos(q), 2.4 + 5.6 * np.sin(q)) for q in np.linspace(0, 6.28, 9)[:-1]], 0, (74, 88, 84), 1, 1, True)
    paint([(s * 30 + 1.5 + 2.5 * np.cos(q), 2.4 + 2.5 * np.sin(q)) for q in np.linspace(0, 6.28, 9)[:-1]], 0, (18, 14, 14), 1, 0.8, True)
    paint([(s * 30 + 2.6, 4.5), (s * 30 + 3.4, 4.7)], [1.4, 1.2], (250, 246, 236), 1, 0.7)
    paint(X([(15.5, 0.5), (23, 7.8), (33, 9.2), (42, 5), (50, 0.6)]), [0.8, 2.2, 2.9, 2.6, 0.7], (30, 20, 18), 1, 0.9)
    paint(X([(22, -3.6), (34, -4.4), (44, -0.6)]), [0.4, 1.0, 0.9], (70, 46, 40), 0.8, 1.2)
    for q in np.linspace(0, 1, 9):
        x = 24 + 24 * q
        y = 8 - 7 * max(0, q - 0.3) ** 1.4
        paint(X([(x, y), (x + 1.4 + 3.4 * q, y + 4.6 - 1.4 * q)]), [0.8, 0.3], (30, 20, 18), 0.9, 0.7)
    # A thin plucked brow, long towards the temple.
    paint(X([(13, 17), (26, 25), (42, 25), (58, 15)]), [1.7, 1.9, 1.4, 0.4], (74, 46, 34), 0.95, 1.0)
    paint(X([(4, -31), (7.5, -30)]), [1.6, 1.0], (120, 66, 54), 0.7, 1.4)
paint([(-19, -52), (-7, -46.5), (-2.8, -45.2), (0, -46.6), (2.8, -45.2), (7, -46.5), (19, -52), (8, -51.6), (0, -52.4), (-8, -51.6)], 0, (164, 34, 38), 1, 1, True)
paint([(-18, -52.4), (-8, -52.6), (0, -53.2), (8, -52.6), (18, -52.4), (9, -60), (0, -62), (-9, -60)], 0, (184, 46, 46), 1, 1, True)
paint([(-18, -52.2), (0, -52.9), (18, -52.2)], [0.5, 1.3, 0.5], (92, 16, 22), 0.9, 0.9)
paint([(-6, -57.5), (4, -57.8)], [1.2, 1.2], (226, 116, 106), 0.55, 2.0)
face = cv2.resize(face, (240, 330), interpolation=cv2.INTER_AREA)
place('face', face * (1 + 0.012 * noise(330, 240, 3))[..., None], 1232, 820)
place('wax', rgb(232, 194, 162) * (1 + 0.016 * noise(120, 120, 14))[..., None], 1476, 820)

# Finger-waved hair: comb marks that swing from side to side.
yy, xx = np.mgrid[0:240, 0:240].astype(np.float32)
swing = xx + 11 * np.sin(yy * 2 * np.pi / 60)
comb = cv2.remap(noise(240, 240, 1.0, 30).astype(np.float32), swing % 240, yy, cv2.INTER_LINEAR)
crest = 0.5 + 0.5 * np.sin(yy * 2 * np.pi / 60 + 0.6)
place('blond', rgb(214, 178, 122) * (0.72 + 0.4 * crest + 0.11 * comb)[..., None], 1600, 820)
place('hair', rgb(46, 30, 24) * (0.7 + 0.55 * crest + 0.16 * comb)[..., None], 1804, 1064)

# Coat of the far figure: long pale fringe on dark, and a figured skirt.
x = np.arange(300)
fringe = np.clip(np.sin(x * 2 * np.pi / 60) * 3 - 0.9, 0, 1)[None] * np.clip(noise(300, 300, 1.0, 60) * 0.4 + 0.8, 0, 1)
place('fringe', rgb(38, 30, 28) * (1 - fringe[..., None]) + rgb(214, 198, 164) * fringe[..., None], 1232, 1154)
place('brocade', np.asarray(Image.fromarray(np.uint8(np.clip((rgb(82, 58, 50) * (1 - buds) + rgb(206, 178, 128) * buds) * wool, 0, 255))).resize((260, 220), 1)).astype(np.float32), 1540, 1312)


def plain(name, colour, grain, spread, x, y, w=120, h=120, long=None):
    place(name, rgb(*colour) * (1 + grain * noise(h, w, spread, long))[..., None], x, y)


# Metals, enamel, stone and lacquer.
plain('nickel', (202, 196, 182), 0.05, 0.8, 0, 1240, long=20)
plain('iron', (50, 43, 39), 0.09, 2, 124, 1240)
plain('gilt', (226, 206, 160), 0.05, 5, 248, 1240)
plain('glass', (255, 240, 208), 0.02, 9, 372, 1240)
plain('lacquer', (18, 15, 15), 0.05, 12, 496, 1240)
plain('opal', (250, 240, 216), 0.015, 14, 620, 1240)
plain('hose', (218, 178, 146), 0.03, 0.8, 744, 1240, h=240, long=8)
plain('shoe', (34, 25, 23), 0.06, 3, 868, 1240)
plain('mount', (150, 138, 118), 0.05, 1, 992, 1240)
plain('cord', (198, 180, 144), 0.12, 0.8, 1116, 1240, w=60)

# Browsers lose the colour of clear texels, which drew a dark line round every hair.
# The cut-off is at half, so this floor keeps the colour and stays unseen.
atlas[..., 3] = np.maximum(atlas[..., 3], 72)
Image.fromarray(atlas).save(root / 'src/max.webp', quality=88, method=6, alpha_quality=80)
(root / 'tools/storefront/max.json').write_text(
    json.dumps({k: [round(q / S, 6) for q in v] for k, v in rects.items()}, indent=1) + '\n'
)
