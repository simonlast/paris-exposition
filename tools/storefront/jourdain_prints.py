"""Draw the glazes, cloths and papers of Francis Jourdain's shop as one atlas.

Writes src/places/bridge/shops/jourdain.webp and tools/storefront/jourdain.json (regions). Patterns
and tones follow the report plate XXXI. Hues are inferred, since the plate is grey.
Usage: python tools/storefront/jourdain_prints.py
"""
import json
from pathlib import Path

import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFont

root = Path(__file__).resolve().parents[2]
S = 2048
atlas = np.zeros((S, S, 3), np.uint8)
atlas[:] = (90, 80, 70)
rects = {}
rng = np.random.default_rng(1925)


def blur(a, x, y=None):
    return cv2.GaussianBlur(a.astype(np.float32), (0, 0), x, sigmaY=y or x)


def noise(h, w, x, y=None):
    n = blur(rng.normal(size=(h, w)), x, y)
    return (n / n.std())[..., None]


def place(name, im, x, y):
    h, w = im.shape[:2]
    if x + w > S or y + h > S:
        raise ValueError(name)
    for k, (a, b, c, d) in rects.items():
        if x < a + c and a < x + w and y < b + d and b < y + h:
            raise ValueError(f'{name} covers {k}')
    atlas[y : y + h, x : x + w] = np.clip(im, 0, 255).astype(np.uint8)
    rects[name] = [x, y, w, h]


def tone(h, w, colour, *grain):
    im = np.ones((h, w, 1), np.float32)
    for depth, *spread in grain:
        im = im + depth * noise(h, w, *spread)
    return np.float32(colour) * im


def lay(im, mask, colour, depth=1.0):
    k = (mask.astype(np.float32) / 255 * depth)[..., None]
    return im * (1 - k) + np.float32(colour) * k


# Glaze over a hand-turned body: faint rings, soft pooling and rare iron specks.
def glaze(colour, n=250, ring=0.03, pool=0.05, specks=0.4):
    im = tone(n, n, colour, (0.008, 0.7), (ring, 120, 1.6), (pool, 26), (pool * 0.6, 70))
    dots = np.clip(noise(n, n, 0.9) - 3.2, 0, 1)
    return im * (1 - specks * dots)


place('ivory', glaze((226, 214, 188)), 0, 0)
place('white', glaze((238, 232, 216), pool=0.02, specks=0.15), 254, 0)
place('grey', glaze((150, 156, 148), ring=0.05), 508, 0)
place('celadon', glaze((128, 146, 126), ring=0.05), 762, 0)
place('ochre', glaze((176, 132, 78), ring=0.05), 1016, 0)
place('rust', glaze((122, 62, 38), ring=0.06), 1270, 0)
place('blue', glaze((54, 74, 92), ring=0.05), 1524, 0)
place('black', tone(250, 250, (20, 18, 18), (0.08, 0.8), (0.1, 30)), 1778, 0)
place('milk', tone(250, 250, (252, 247, 232), (0.006, 0.8), (0.012, 60)), 0, 254)
place('enamel', tone(250, 250, (232, 228, 214), (0.012, 0.8), (0.02, 30)), 254, 254)
place('iron', tone(250, 250, (34, 31, 30), (0.05, 0.8), (0.04, 5), (0.04, 40)), 508, 254)
place('glass', tone(250, 250, (38, 50, 46), (0.02, 20)), 762, 254)
place('walnut', tone(250, 250, (74, 48, 33), (0.05, 0.7), (0.16, 1.2, 60), (0.06, 24)), 1016, 254)
place('lacquer', tone(250, 250, (17, 16, 17), (0.05, 0.8), (0.06, 60)), 1270, 254)
place('linen', tone(250, 250, (226, 220, 204), (0.03, 0.8, 3), (0.03, 3, 0.8), (0.02, 30)), 1524, 254)


# Plaited body of the low basket: pale knots in rows between dark canes.
def basket(n=250):
    im = tone(n, n, (46, 32, 22), (0.12, 1))
    m = np.zeros((n, n), np.uint8)
    k = n / 10
    for j in range(10):
        for i in range(10):
            at = (int((i + 0.5) * k), int((j + 0.5) * k))
            cv2.ellipse(m, at, (int(k * 0.36), int(k * 0.27)), 0, 0, 360, 255, -1, cv2.LINE_AA)
    return lay(im, m, (206, 182, 134), 0.95)


place('basket', basket(), 1778, 254)


# A pale jar crossed by dark lines, like a caged globe.
def caged(n=300):
    im = glaze((232, 222, 198), n)
    m = np.zeros((n, n), np.uint8)
    for i in range(6):
        x = int((i + 0.5) * n / 6)
        cv2.line(m, (x, 0), (x, n), 255, 7, cv2.LINE_AA)
    for y in (0.1, 0.3, 0.5, 0.7, 0.88):
        cv2.line(m, (0, int(y * n)), (n, int(y * n)), 255, 6, cv2.LINE_AA)
    return lay(im, m, (34, 28, 28), 0.92)


place('caged', caged(), 0, 508)


# Flat panels divided by paired dark lines, on the tall lamp-shaped vase.
def panels(n=300):
    im = glaze((238, 230, 210), n)
    m = np.zeros((n, n), np.uint8)
    for i in range(3):
        x = int((i + 0.5) * n / 3)
        for d in (-7, 7):
            cv2.line(m, (x + d, 0), (x + d, n), 255, 6, cv2.LINE_AA)
    return lay(im, m, (24, 22, 24), 0.95)


place('panels', panels(), 304, 508)


# Two rings of black dots on the jar at the top.
def ringed(h=300, w=400):
    im = glaze((226, 216, 192), 400)[:h, :w]
    m = np.zeros((h, w), np.uint8)
    for x in (100, 300):
        for i in range(18):
            a = 2 * np.pi * i / 18
            cv2.circle(m, (int(x + 62 * np.cos(a)), int(130 + 78 * np.sin(a))), 6, 255, -1, cv2.LINE_AA)
    return lay(im, m, (24, 20, 20))


place('ringed', ringed(), 608, 508)


# Vine-like ornament on the small cups: pale curls on a dark ground.
def curls(n=300):
    im = tone(n, n, (30, 27, 29), (0.08, 1))
    m = np.zeros((n, n), np.uint8)
    for j in range(5):
        for i in range(5):
            x, y = (i + 0.5 + 0.5 * (j % 2)) * n / 5, (j + 0.5) * n / 5
            for a in (0, 180):
                cv2.ellipse(m, (int(x + (12 if a else -12)), int(y)), (15, 12), rng.integers(-20, 20), a, a + 250, 255, 7, cv2.LINE_AA)  # fmt: skip
    return lay(im, m, (232, 224, 204))


place('curls', curls(), 1012, 508)


# Wallpaper: pointed leaves in rows, pale on a dark ground, as far as the
# plate shows it between the shelves on the left.
def leaves(n=720):
    im = tone(n, n, (52, 50, 40), (0.05, 0.8), (0.08, 40))
    m = np.zeros((n * 2, n * 2), np.uint8)
    step = n * 2 // 9
    for j in range(-1, 16):
        for i in range(-1, 10):
            x, y = (i + 0.5 * (j % 2)) * step, j * step * 0.62
            for s in (1 if (i + j) % 2 else -1,):
                p = np.float32([[0, 0.3], [-0.42, 0.16], [-0.24, -0.02], [-0.3, -0.2], [0.06, -0.12], [0.4, -0.34], [0.3, 0.02]])  # fmt: skip
                p[:, 0] *= s
                q = p * step * (1 + 0.08 * rng.normal(size=p.shape)) + (x + step * 0.5, y + step * 0.5)
                cv2.fillPoly(m, [np.int32(q)], int(rng.integers(150, 235)), cv2.LINE_AA)
    m = cv2.resize(m, (n, n), interpolation=cv2.INTER_AREA)
    wear = np.clip(1 + 0.16 * noise(n, n, 3)[..., 0], 0, 1.2)
    return lay(im, np.clip(m * wear, 0, 255), (128, 122, 98), 0.8)


place('leaves', leaves(), 0, 812)


# The dark curtain with loose pale spots.
def spots(h=720, w=400):
    im = tone(h, w, (26, 24, 26), (0.05, 0.8, 3), (0.06, 30))
    m = np.zeros((h * 2, w * 2), np.uint8)
    for j in range(24):
        for i in range(13):
            x = (i + 0.5 + 0.5 * (j % 2) + rng.normal(0, 0.13)) * w * 2 / 13
            y = (j + 0.5 + rng.normal(0, 0.13)) * h * 2 / 24
            r = rng.uniform(8, 15)
            cv2.ellipse(m, (int(x), int(y)), (int(r), int(r * rng.uniform(0.8, 1.35))), rng.integers(0, 180), 0, 360, 255, -1, cv2.LINE_AA)  # fmt: skip
    m = cv2.resize(m, (w, h), interpolation=cv2.INTER_AREA)
    return lay(im, m, (220, 212, 190), 0.95)


place('spots', spots(), 724, 812)


# Woven throws: bands of pale and dark across the piece.
def stripes(h=500, w=300):
    im = tone(h, w, (54, 40, 36), (0.05, 0.8, 2), (0.05, 2, 0.8))
    m = np.zeros((h, w), np.uint8)
    y = 6
    for t, gap in [(16, 12), (6, 10), (26, 16), (8, 8), (8, 22), (34, 14), (6, 8), (18, 20), (12, 10), (28, 14), (8, 9), (8, 26), (20, 12), (10, 16), (30, 12)]:  # fmt: skip
        m[y : y + t] = 235
        y += t + gap
    return lay(im, blur(m, 0.8) * (1 + 0.05 * noise(h, w, 1)[..., 0]), (214, 200, 170), 0.95)


place('stripes', stripes(), 1128, 812)


# The second throw: small dark figures scattered over a paler ground.
def figured(n=300):
    im = tone(n, n, (176, 164, 142), (0.05, 0.8, 2), (0.05, 2, 0.8))
    m = np.zeros((n, n), np.uint8)
    for j in range(7):
        for i in range(8):
            x, y = (i + 0.5 * (j % 2)) * n / 7.5, (j + 0.5) * n / 7
            cv2.ellipse(m, (int(x), int(y)), (11, 7), 25 if j % 2 else -25, 0, 360, 255, -1, cv2.LINE_AA)
            cv2.circle(m, (int(x + 16), int(y - 10)), 4, 255, -1, cv2.LINE_AA)
    return lay(im, m, (48, 38, 40), 0.9)


place('figured', figured(), 1432, 812)


# The price card: a ruled sheet. Only the name can be read in the plate.
def card(h=360, w=560):
    im = Image.fromarray(np.clip(tone(h, w, (214, 206, 184), (0.012, 0.8)), 0, 255).astype(np.uint8))
    d = ImageDraw.Draw(im)
    for i in range(11):
        y = 26 + i * 31
        d.line([(0, y), (w, y)], fill=(44, 40, 40), width=7)
    font = ImageFont.truetype('/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf', 58)
    box = (150, 56, 480, 116)
    d.rectangle(box, fill=(214, 206, 184))
    d.text((158, 52), 'JOURDAIN', font=font, fill=(34, 30, 32))
    return np.asarray(im, np.float32)


place('card', card(), 1432, 1116)
place('coral', tone(250, 250, (226, 214, 190), (0.03, 0.8), (0.08, 8)), 1736, 812)
place('oak', tone(500, 300, (150, 122, 88), (0.03, 0.7), (0.06, 1.6, 90), (0.05, 14, 160)), 1128, 1484)

Image.fromarray(atlas).save(root / 'src/places/bridge/shops/jourdain.webp', quality=90, method=6)
(root / 'tools/storefront/jourdain.json').write_text(
    json.dumps({k: [round(q / S, 6) for q in v] for k, v in rects.items()}, indent=1) + '\n'
)
