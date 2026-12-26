"""Draw the cloths, iron and papers of Le Batik Français as one atlas.

Writes src/places/bridge/shops/batik.webp and tools/storefront/batik.json (regions). Patterns are
redrawn from the report plate XV and the frontal photograph EALP 0 223, and
hues are inferred. Face, hair and shoes come from the atlas of Fourrures MAX.
Usage: python tools/storefront/batik_prints.py
"""
import json
from pathlib import Path

import cv2
import numpy as np
from PIL import Image

root = Path(__file__).resolve().parents[2]
S = 2048
atlas = np.zeros((S, S, 3), np.uint8)
atlas[:] = (70, 58, 48)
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
    for k, (a, b, c, d) in rects.items():
        if x < a + c and a < x + w and y < b + d and b < y + h:
            raise ValueError(f'{name} covers {k}')
    atlas[y : y + h, x : x + w] = np.clip(im, 0, 255).astype(np.uint8)
    rects[name] = [x, y, w, h]


def curve(points, n=16):
    p = np.float32([points[0], *points, points[-1]])
    t = np.linspace(0, 1, n, endpoint=False)[:, None]
    out = [
        0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t**2 + (3 * b - a - 3 * c + d) * t**3)
        for a, b, c, d in zip(p, p[1:], p[2:], p[3:])
    ]
    return np.vstack([*out, p[-1:]])


def over(im, mask, colour):
    a = mask[..., None].astype(np.float32) / 255
    return im * (1 - a) + np.float32(colour) * a


def drawn(h, w, draw, k=3):
    """A mask drawn large and shrunk, so its edges stay clean."""
    m = np.zeros((h * k, w * k), np.uint8)
    draw(m, k)
    return cv2.resize(m, (w, h), interpolation=cv2.INTER_AREA)


def cells(h, w, n, seed, squash=1.0):
    """Distance to the nearest point and to the border between two cells."""
    r = np.random.default_rng(seed)
    p = r.random((n, 2)) * (h, w)
    # Even out the points, so that no bare patches stay between them.
    gy, gx = np.mgrid[0:h:3, 0:w:3].reshape(2, -1).astype(np.float32)
    for _ in range(5):
        near = np.empty(len(gy), int)
        for a in range(0, len(gy), 20000):
            near[a : a + 20000] = ((gy[a : a + 20000, None] - p[:, 0]) ** 2 + (gx[a : a + 20000, None] - p[:, 1]) ** 2).argmin(1)
        count = np.maximum(np.bincount(near, minlength=n), 1)
        p = np.stack([np.bincount(near, g, n) / count for g in (gy, gx)], 1)
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    best = np.full((h, w), 1e9, np.float32)
    second = best.copy()
    which = np.zeros((h, w), int)
    size = 0.7 + 0.6 * r.random(n)
    for i, (y, x) in enumerate(p):
        d = np.hypot((yy - y) * squash, xx - x) / size[i]
        near = d < best
        second = np.where(near, best, np.minimum(second, d))
        which = np.where(near, i, which)
        best = np.where(near, d, best)
    return best, second - best, which, size


# Wax cracks in the vat and lets the dye in as fine dark veins.
def crackle(h, w, n, seed, strength=0.3):
    _, edge, _, _ = cells(h, w, n, seed)
    line = np.exp(-(edge**2) / 0.7) * np.clip(noise(h, w, 14) * 0.5 + 0.35, 0, 1)
    return (1 - strength * line)[..., None]


def silk(h, w, amount=0.03):
    return (1 + amount * noise(h, w, 0.6, 5) + amount * noise(h, w, 26))[..., None]


ivory, tobacco = (236, 225, 198), (44, 29, 25)


# The dress. Diamonds 115 mm wide in waxed lines on a mid tone. Below the hip
# each diamond is also filled, with a dark line left between. 0.9 px to the mm.
def dress():
    w, h = 518, 1060
    cx, cy = 103.5, 106.0
    top, low, end = 270, 640, 980
    im = np.broadcast_to(rgb(66, 104, 106), (h, w, 3)).copy()
    y = np.arange(h)[:, None]
    t = np.clip((y - low + 30) / 60, 0, 1)[..., None]
    im = im * (1 - 0.18 * t) + rgb(58, 80, 80) * 0.18 * t
    im *= (1 + 0.06 * noise(h, w, 22, 34) + 0.03 * noise(h, w, 5))[..., None]

    def at(q, r):
        r2 = random[(r * 7 + q) % 97]
        return (q * cx / 2 + r2[0], top + r * cy / 2 + r2[1])

    random = rng.normal(0, 1.1, (97, 2))
    rows = int((end - top) / (cy / 2))

    def lattice(width, solid=False):
        def draw(m, k):
            for r in range(rows + 1):
                for q in range(-1, 12):
                    if (q + r) % 2:
                        continue
                    a = at(q, r)
                    for d in (-1, 1):
                        if r < rows:
                            b = at(q + d, r + 1)
                            cv2.line(m, tuple(np.int32(np.float32(a) * k)), tuple(np.int32(np.float32(b) * k)), 255, round(width * k), cv2.LINE_AA)

        return drawn(h, w, draw)

    def fill(m, k):
        for r in range(rows - 1):
            for q in range(-1, 12):
                if (q + r) % 2 or top + r * cy / 2 < low - 40:
                    continue
                p = np.float32([at(q, r), at(q + 1, r + 1), at(q, r + 2), at(q - 1, r + 1)])
                c = p.mean(0)
                cv2.fillPoly(m, [np.int32((c + (p - c) * 0.60 + rng.normal(0, 0.8, (4, 2))) * k)], 255, cv2.LINE_AA)

    hem = np.clip((y - end + 6) / 5, 0, 1)
    dark = lattice(25).astype(np.float32) * np.clip((y - low + 36) / 14, 0, 1)
    inner = drawn(h, w, fill)
    im = over(im, np.maximum(dark, cv2.dilate(inner, np.ones((13, 13), np.uint8))), tobacco)
    im = over(im, inner, (226, 203, 152))
    im = over(im, lattice(8.6), ivory)
    im = im * (1 - hem[..., None]) + rgb(118, 128, 116) * hem[..., None]
    for x in range(0, w + 1, 52):
        cv2.line(im, (x, 0), (x, h), tuple(float(v) for v in (52, 66, 66)), 1, cv2.LINE_AA)
    return im * crackle(h, w, 420, 3, 0.34) * silk(h, w)


place('dress', dress(), 0, 0)


# Spotted silk of the curtains and of one coat: pebbles of every size that
# leave a pale net between them.
def pebbles(h, w, n, ground, spot, seed, soft=0.0, fill=0.76):
    near, edge, which, size = cells(h, w, n, seed)
    r = np.sqrt(h * w / n / np.pi)
    inside = np.clip((r * fill + 0.12 * r * noise(h, w, 3) - near) / 1.1 + 0.5, 0, 1) * np.clip((edge - 1.8) / 1.2, 0, 1)
    tone = 1 + 0.2 * (np.random.default_rng(seed).random(n)[which] - 0.5)
    ring = np.clip(1 - np.abs(near - r * fill * 0.72) / 1.5, 0, 1) * 0.25
    small = np.clip((noise(h, w, 1.6) - 2.1) * 3, 0, 1) * (1 - inside)
    im = rgb(*ground) * (1 - np.maximum(inside, small)[..., None]) + rgb(*spot) * (tone * (1 + ring))[..., None] * np.maximum(inside, small)[..., None]
    return im * silk(h, w, 0.025)


place('spots', pebbles(620, 300, 620, (240, 232, 210), (120, 104, 84), 11), 522, 0)
place('honey', pebbles(420, 200, 300, (232, 218, 186), (62, 46, 38), 12, fill=0.8), 826, 0)


def flower(m, k, x, y, r, n, turn, inner=0.38):
    """An open flower with n round petals."""
    p = []
    for i in range(n * 8):
        a = turn + 2 * np.pi * i / (n * 8)
        q = r * (0.72 + 0.28 * abs(np.cos(n * (a - turn) / 2)) ** 0.7)
        p.append((x + q * np.cos(a), y + q * np.sin(a)))
    cv2.fillPoly(m, [np.int32(np.float32(p) * k)], 255, cv2.LINE_AA)
    if inner:
        cv2.circle(m, (round(x * k), round(y * k)), round(r * inner * k), 0, -1, cv2.LINE_AA)
        cv2.circle(m, (round(x * k), round(y * k)), round(r * inner * 0.45 * k), 255, -1, cv2.LINE_AA)


# The cloth over the stool, read off the plate: broad ivory bands strewn with
# dark open flowers and sprigs, round dark fields. The bands are torn at the
# edge, as wax breaks.
def banded(h, w):
    own = np.random.default_rng(37)
    x, y = np.arange(w)[None], np.arange(h)[:, None]
    off = lambda q, step: np.abs((q + step / 2) % step - step / 2)
    ragged = 2.6 * noise(h, w, 2.2) + 4 * noise(h, w, 9)
    band = np.maximum(20 - off(x, w / 2), 24 - off(y, h / 3)) + ragged
    im = over(rgb(46, 33, 32) * np.ones((h, w, 1), np.float32), np.clip(band + 0.5, 0, 1) * 255, ivory)
    # A narrow broken line runs inside every field.
    line = np.clip(1.6 - np.abs(band + 9) + 0.4 * noise(h, w, 3), 0, 1)
    im = over(im, line * 230, (176, 116, 62))
    spots = []
    for _ in range(6000):
        p = own.random(2) * (w, h)
        r = 5.5 + 5 * own.random() ** 1.6
        if band[int(p[1]), int(p[0])] > r * 0.55 and all((a - p[0]) ** 2 + (b - p[1]) ** 2 > (r + c + 2) ** 2 for a, b, c in spots):
            spots.append((*p, r))
    im = over(im, drawn(h, w, lambda m, k: [flower(m, k, a, b, r, 5 + i % 3, 2 * i, 0.46) for i, (a, b, r) in enumerate(spots)]), (58, 40, 38))
    im = over(im, drawn(h, w, lambda m, k: [cv2.circle(m, (round(a * k), round(b * k)), round(r * 0.2 * k), 255, -1, cv2.LINE_AA) for a, b, r in spots[::2]]), (150, 66, 44))

    def sprigs(m, k):
        for _ in range(170):
            p = own.random(2) * (w, h)
            if not -30 < band[int(p[1]), int(p[0])] < 4:
                continue
            a = own.random() * 6.28
            for b in (a - 0.7, a, a + 0.7):
                e = p + 5 * np.array([np.cos(b), np.sin(b)])
                cv2.ellipse(m, (round(e[0] * k), round(e[1] * k)), (round(4.2 * k), round(1.5 * k)), np.degrees(b), 0, 360, 255, -1, cv2.LINE_AA)

    im = over(im, drawn(h, w, sprigs), ivory)
    return im * crackle(h, w, 120, 5) * silk(h, w)


place('banded', banded(420, 300), 1030, 0)


# A dense figured length: sprays in black and rust on ivory.
def dense(h, w):
    im = np.broadcast_to(rgb(238, 228, 204), (h, w, 3)).copy()
    spots = [(rng.random() * w, rng.random() * h) for _ in range(150)]

    def stems(m, k):
        for x, y in spots[:110]:
            a = rng.random() * 6.28
            p = [(x, y)]
            for _ in range(4):
                a += rng.normal(0, 0.8)
                p.append((p[-1][0] + 9 * np.cos(a), p[-1][1] + 9 * np.sin(a)))
            cv2.polylines(m, [np.int32(curve(p) * k)], False, 255, round(1.8 * k), cv2.LINE_AA)
            for q in p[1:]:
                b = a + rng.normal(0, 1.2)
                e = (q[0] + 7 * np.cos(b), q[1] + 7 * np.sin(b))
                cv2.ellipse(m, tuple(np.int32(np.float32(e) * k)), (round(5.6 * k), round(2.4 * k)), np.degrees(b), 0, 360, 255, -1, cv2.LINE_AA)

    im = over(im, drawn(h, w, stems), (58, 40, 34))
    im = over(im, drawn(h, w, lambda m, k: [flower(m, k, x, y, 7 + 6 * rng.random(), 5, rng.random()) for x, y in spots[60:120]]), (150, 66, 44))
    im = over(im, drawn(h, w, lambda m, k: [flower(m, k, x, y, 4 + 4 * rng.random(), 6, rng.random(), 0) for x, y in spots[110:]]), (52, 70, 82))
    return im * crackle(h, w, 160, 7, 0.4) * silk(h, w)


place('dense', dense(620, 220), 1334, 0)


# A pale length with a few sprays that thin out towards the foot.
def sparse(h, w):
    im = np.broadcast_to(rgb(242, 234, 214), (h, w, 3)).copy()
    pts = [(rng.random() * w, h * rng.random() ** 1.5) for _ in range(70)]

    def draw(m, k):
        for x, y in pts:
            a = -1.2 + rng.normal(0, 0.6)
            p = [(x, y), (x + 8 * np.cos(a), y + 8 * np.sin(a)), (x + 15 * np.cos(a + 0.5), y + 15 * np.sin(a + 0.5))]
            cv2.polylines(m, [np.int32(curve(p) * k)], False, 230, round(1.2 * k), cv2.LINE_AA)
            for q in range(3):
                b = a + (q - 1) * 0.9
                e = np.float32(p[-1]) + 5 * np.float32([np.cos(b), np.sin(b)])
                cv2.ellipse(m, tuple(np.int32(e * k)), (round(4.4 * k), round(1.9 * k)), np.degrees(b), 0, 360, 255, -1, cv2.LINE_AA)

    im = over(im, drawn(h, w, draw), (96, 76, 60))
    for x in (0.18, 0.24, 0.8):
        band = np.exp(-((np.arange(w) - x * w - 2 * np.sin(np.arange(h)[:, None] / 60)) ** 2) / 3.0)
        im = over(im, band * 150, (150, 120, 84))
    return im * crackle(h, w, 220, 8, 0.3) * silk(h, w)


place('sparse', sparse(620, 300), 1558, 0)


# Wine-red cloth with a waved ivory border and daisies, as in EALP 0 223.
def border(h, w):
    im = rgb(104, 42, 40) * np.ones((h, w, 1), np.float32)
    y = np.arange(h)[:, None]
    x = np.arange(w)[None]
    for c, a, s in ((w * 0.3, 7, 1), (w * 0.7, 7, -1)):
        edge = c + s * a * np.sin(y * 2 * np.pi / 88) + 2 * np.sin(y * 2 * np.pi / 31)
        band = np.clip(13 - np.abs(x - edge) + 0.5, 0, 1)
        im = over(im, band * 255, ivory)
        im = over(im, np.clip(2.2 - np.abs(x - edge - s * 4) + 0.5, 0, 1) * 255, (104, 42, 40))
    im = over(im, drawn(h, w, lambda m, k: [flower(m, k, w * (0.5 if i % 2 else 0.07 + 0.86 * (i % 4 > 1)), 22 + i * 24, 9.5, 8, 0.2 * i, 0.3) for i in range(26)]), ivory)
    return im * crackle(h, w, 130, 9, 0.35) * silk(h, w)


place('border', border(620, 180), 1862, 0)


# The bolster: hexagons one within the other, white on black, 13 cm across, the outer
# line heaviest.
def hexagons(h, w):
    k = 2
    im = np.broadcast_to(rgb(34, 27, 27), (h, w, 3)).copy()
    s = h / 2.0
    ring = np.zeros((h * k, w * k), np.uint8)
    gold = ring.copy()
    for i in range(-1, int(w / s) + 2):
        for j in range(-1, 4):
            c = np.float32([i * s * 0.98, (j + 0.5 * (i % 2)) * s])
            for r, t, m in ((0.45, 8, ring), (0.33, 3, gold), (0.22, 5, ring)):
                p = [c + r * s * np.float32([np.cos(a), np.sin(a)]) + rng.normal(0, 0.5, 2) for a in np.arange(6) * np.pi / 3]
                cv2.polylines(m, [np.int32(np.float32(p) * k)], True, 255, t * k, cv2.LINE_AA)
            cv2.circle(ring, tuple(np.int32(c * k)), round(0.05 * s * k), 255, -1, cv2.LINE_AA)
    down = lambda m: cv2.resize(m, (w, h), interpolation=cv2.INTER_AREA)
    im = over(im, down(gold), (140, 86, 46))
    im = over(im, down(ring), ivory)
    return im * crackle(h, w, 120, 10, 0.3) * silk(h, w)


place('hexagon', hexagons(200, 400), 826, 424)


# Bag with a beaded oval and a fringe.
def bag(h, w):
    im = np.broadcast_to(rgb(46, 34, 32), (h, w, 3)).copy()
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    r = np.hypot((xx - w / 2) / (w * 0.36), (yy - h * 0.5) / (h * 0.36))
    a = np.arctan2(yy - h * 0.5, xx - w / 2)
    for q, n, c in ((1.0, 34, (232, 220, 190)), (0.78, 26, (190, 128, 60)), (0.55, 20, (214, 200, 168)), (0.3, 10, (84, 116, 118))):
        bead = np.clip(1 - np.abs(r - q) / 0.085, 0, 1) * np.clip(np.cos(a * n) * 1.6 + 0.7, 0, 1)
        im = over(im, bead * 255, c)
    leaf = np.clip(1 - np.abs(np.sin(4 * a + 5 * r)) * 3, 0, 1) * (r > 1.12) * (r < 1.5)
    im = over(im, leaf * 200, (190, 150, 90))
    return im * (1 + 0.14 * noise(h, w, 0.7))[..., None]


place('bag', bag(200, 150), 826, 640)

# Framed study of a neckline with its dark opening and three small panels.
im = np.broadcast_to(rgb(226, 214, 186), (200, 200, 3)).copy()
cv2.rectangle(im, (9, 9), (190, 190), (60, 46, 40), 3, cv2.LINE_AA)
cv2.rectangle(im, (22, 24), (178, 178), (196, 170, 128), -1)
cv2.ellipse(im, (100, 24), (56, 46), 0, 0, 180, (40, 30, 30), -1, cv2.LINE_AA)
for r in (62, 70):
    cv2.ellipse(im, (100, 24), (r, r - 10), 0, 0, 180, (126, 58, 44), 2, cv2.LINE_AA)
for x0, x1, y0 in ((40, 74, 96), (84, 116, 112), (126, 160, 96)):
    cv2.rectangle(im, (x0, y0), (x1, 178), (118, 96, 78), -1)
    for y in range(y0 + 7, 178, 13):
        cv2.line(im, (x0 + 5, y), (x1 - 5, y), (222, 206, 170), 2, cv2.LINE_AA)
for x in (28, 170):
    for y in range(34, 176, 9):
        cv2.circle(im, (x, y), 2, (70, 48, 40), -1, cv2.LINE_AA)
place('study', im * (1 + 0.03 * noise(200, 200, 1))[..., None], 1530, 624)


# Two lines of handwriting and a signature. The words cannot be read in the
# plate, so they stay pen strokes with its rhythm.
def note(h, w):
    k = 3
    m = np.zeros((h * k, w * k), np.uint8)
    for y, x0, x1 in ((0.36, 0.13, 0.86), (0.46, 0.4, 0.56), (0.55, 0.13, 0.82), (0.75, 0.3, 0.62)):
        x = x0 * w
        while x < x1 * w:
            n = int(rng.integers(3, 8))
            p = []
            for i in range(n * 2):
                p.append((x + i * 2.5, y * h + (3.0 if i % 2 else -2.6) * (0.5 + 0.7 * rng.random()) - (5.5 if rng.random() < 0.13 else 0)))
            cv2.polylines(m, [np.int32(curve(p, 6) * k)], False, 255, round(1.25 * k), cv2.LINE_AA)
            x += n * 5 + 7
    im = np.broadcast_to(rgb(238, 230, 208), (h, w, 3)) * (1 + 0.012 * noise(h, w, 1) + 0.012 * noise(h, w, 30))[..., None]
    return over(im, cv2.resize(m, (w, h), interpolation=cv2.INTER_AREA), (52, 40, 44))


place('note', note(220, 300), 1740, 624)


# Hammered bars. The smith closed the grooves by eye, so their pitch wanders.
def ribs(h, w):
    x, tone = 0.0, np.zeros(w * 4, np.float32)
    while x < w * 4:
        p = 4 * (9.5 + rng.normal(0, 1.5))
        i = np.arange(int(x), min(w * 4, int(x + p) + 1))
        t = (i - x) / p
        ridge = 1.04 - 0.45 * np.exp(-((t / 0.13) ** 2)) - 0.45 * np.exp(-(((t - 1) / 0.13) ** 2)) + 0.16 * (0.5 - t)
        tone[i] = ridge * (0.96 + 0.1 * rng.random())
        x += p
    line = cv2.resize(tone[None], (w, 1), interpolation=cv2.INTER_AREA)[0]
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    lean = xx + 1.4 * noise(h, w, 9)
    im = cv2.remap(np.repeat(line[None], h, 0), np.clip(lean, 0, w - 1), yy, cv2.INTER_LINEAR)
    return rgb(88, 82, 74) * (im * (1 + 0.05 * noise(h, w, 1.1) + 0.05 * noise(h, w, 24)))[..., None]


place('ribs', ribs(32, 1000), 0, 1064)


def plain(name, colour, grain, spread, x, y, w=120, h=120, long=None):
    place(name, rgb(*colour) * (1 + grain * noise(h, w, spread, long) + 0.03 * noise(h, w, 22))[..., None], x, y)


# Plinth blocks beaten all over with a round hammer.
near, edge, which, size = cells(290, 176, 340, 31)
r = np.sqrt(290 * 176 / 340 / np.pi)
yy, xx = np.gradient(blur(np.minimum(near / r, 1.1) ** 2, 1.0))
place('beaten', rgb(58, 52, 46) * np.clip(1 + 4.2 * yy + 2.6 * xx + 0.05 * noise(290, 176, 1), 0.45, 1.6)[..., None], 0, 1100)

# Walnut, straight in the grain.
grain = 0.10 * noise(400, 260, 1.0, 60) + 0.10 * noise(400, 260, 5, 120) + 0.05 * noise(400, 260, 0.6, 6)
place('wood', rgb(118, 98, 80) * (1 + 0.6 * grain)[..., None], 180, 1100)
x = np.arange(400)
boards = 1 + 0.07 * noise(300, 400, 40, 1.2) + 0.05 * noise(300, 400, 6, 0.7)
for i in range(4):
    boards[i * 75 : i * 75 + 75] *= 0.9 + 0.2 * rng.random()
    boards[i * 75 : i * 75 + 2] *= 0.45
place('boards', rgb(86, 58, 42) * boards[..., None], 444, 1100)

# Pale deck boards, dry and worn, as MAD shows them in front of the shop.
grain = 0.05 * noise(500, 300, 1.0, 40) + 0.05 * noise(500, 300, 4, 90) + 0.05 * noise(500, 300, 30, 40)
worn = np.clip(noise(500, 300, 0.8, 26) - 1.7, 0, 1.5)
place('deck', rgb(198, 187, 166) * (1 + 0.7 * grain - 0.2 * worn)[..., None], 900, 1536)

plain('silver', (244, 239, 224), 0.035, 3, 850, 1100)
plain('iron', (80, 75, 68), 0.07, 2.2, 974, 1100)
plain('dark', (46, 40, 37), 0.09, 2, 1098, 1100)
plain('stone', (190, 180, 160), 0.05, 1.2, 1222, 1100)
plain('plaster', (214, 202, 178), 0.02, 2, 1346, 1100)
plain('canvas', (226, 214, 188), 0.02, 0.6, 1470, 1100)
plain('ivory', (240, 230, 208), 0.03, 0.7, 1594, 1100, long=9)
plain('gauze', (236, 226, 204), 0.03, 0.6, 1718, 1100, h=200, long=6)
plain('jacket', (188, 172, 140), 0.02, 0.7, 1842, 1100, h=200, long=5)
plain('velvet', (72, 61, 53), 0.03, 0.8, 850, 1224, w=200, h=300)
plain('black', (36, 29, 29), 0.12, 0.8, 1054, 1224, w=200, h=300, long=4)
plain('mat', (58, 50, 43), 0.13, 0.9, 1258, 1224, w=300, h=200)
plain('paper', (238, 230, 210), 0.015, 1, 1562, 1224)
plain('teal', (62, 94, 96), 0.05, 0.8, 1686, 1304, h=200, long=6)

# The dark dress behind, sewn with rows of small bright beads.
im = rgb(38, 30, 30) * (1 + 0.1 * noise(420, 240, 0.8, 4))[..., None]
for x0 in range(14, 240, 26):
    for y in range(6, 420, 9):
        x = x0 + 3 * np.sin(y / 23)
        if rng.random() < 0.8:
            cv2.circle(im, (round(x * 16), round(y * 16)), 26, tuple(float(v) for v in (214, 200, 170)), -1, cv2.LINE_AA, 4)
place('beaded', im, 1808, 1304)

# Face, hair, skin and shoes are those of Fourrures MAX.
old = np.asarray(Image.open(root / 'src/places/bridge/shops/max.webp').convert('RGB'))
regions = json.loads((root / 'tools/storefront/max.json').read_text())
for name, x, y in (('face', 0, 1510), ('wax', 244, 1510), ('hair', 368, 1510), ('hose', 612, 1530), ('shoe', 736, 1530)):
    a, b, c, d = (round(q * S) for q in regions[name])
    im = old[b : b + d, a : a + c].astype(np.float32)
    if name == 'hair':
        # Fair hair: in plate XV it is as light as the face.
        tone = im.astype(np.float32).mean(2, keepdims=True)
        im = rgb(206, 170, 118) * np.clip(0.55 + 0.45 * tone / tone.mean(), 0.45, 1.35)
    place(name, im, x, y)

Image.fromarray(atlas).save(root / 'src/places/bridge/shops/batik.webp', quality=90, method=6)
(root / 'tools/storefront/batik.json').write_text(
    json.dumps({k: [round(q / S, 6) for q in v] for k, v in rects.items()}, indent=1) + '\n'
)
