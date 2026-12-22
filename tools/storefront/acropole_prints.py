"""Draw the papers, glazes and notices of L'Acropole, plot 23.

Writes src/acropoleGoods.webp and tools/storefront/acropole.json (regions).
Nothing is cut from a plate. The sprigs of the paper and the flowers of the
vases were read by eye from MAD Maciet 309-20-39, hues from A47195.
Usage: .venv/bin/python tools/storefront/acropole_prints.py
"""

import json
from pathlib import Path

import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFont

here = Path(__file__).resolve().parent
S = 2048
Q = 3
atlas = np.full((S, S, 3), (70, 62, 52), np.uint8)
rects = {}
rng = np.random.default_rng(1925)


def noise(h, w, x, y=None):
    n = cv2.GaussianBlur(rng.normal(size=(h, w)).astype(np.float32), (0, 0), x, sigmaY=y or x)
    return n / (n.std() + 1e-9)


def place(name, im, x, y, e=3):
    h, w = im.shape[:2]
    if x + w > S or y + h > S:
        raise ValueError(f"{name} leaves the sheet")
    for q, (a, b, c, d) in rects.items():
        if x < a + c and a < x + w and y < b + d and b < y + h:
            raise ValueError(f"{name} covers {q}")
    atlas[y : y + h, x : x + w] = np.clip(im, 0, 255).astype(np.uint8)
    rects[name] = [x + e, y + e, w - 2 * e, h - 2 * e]


def ground(w, h, colour, *grains):
    im = np.empty((h, w, 3), np.float32)
    im[:] = colour
    for share, x, y in grains:
        im *= 1 + share * noise(h, w, x, y)[..., None]
    return im


def canvas(w, h):
    pic = Image.new("L", (w * Q, h * Q))
    return pic, ImageDraw.Draw(pic)


def ink(im, pic, colour, strength=1.0):
    h, w = im.shape[:2]
    m = np.float32(pic.resize((w, h), Image.LANCZOS))[..., None] / 255 * strength
    return im * (1 - m) + np.float32(colour) * m


def curve(points, n=14):
    p = np.float32(points)
    p = np.vstack([2 * p[0] - p[1], p, 2 * p[-1] - p[-2]])
    out = []
    for i in range(1, len(p) - 2):
        for t in np.linspace(0, 1, n, endpoint=False):
            a, b, c, d = p[i - 1 : i + 3]
            out.append(0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t**3))
    return np.array([*out, p[-2]])


def brush(d, points, wide):
    """A stroke that swells and thins like a loaded brush."""
    p = curve(points) * Q
    for i, (x, y) in enumerate(p):
        r = wide * Q * (0.25 + 0.75 * np.sin(np.pi * (i + 0.5) / len(p)) ** 0.7) / 2
        d.ellipse((x - r, y - r, x + r, y + r), fill=255)


# Wall paper: short sickle strokes that lean both ways, in loose rows. In the
# plate they stand 55 mm apart and measure 40 to 60 mm. 1.6 mm to the texel.
def paper(w=512, h=1024):
    im = ground(w, h, (164, 156, 141), (0.02, 9, 40), (0.025, 0.8, None))
    dark, d = canvas(w, h)
    pale, l = canvas(w, h)
    step = 37
    for j in range(h // step + 1):
        for i in range(w // step + 1):
            x = (i + 0.5 * (j % 2)) * step + rng.normal(0, 5)
            y = j * step + rng.normal(0, 5)
            a = (0.55 if (i + j) % 3 else -0.8) + rng.normal(0, 0.35)
            n = rng.uniform(12, 18)
            c, s = np.cos(a), np.sin(a)
            bow = n * rng.uniform(0.28, 0.5) * (1 if (i * 7 + j) % 4 else -1)
            pts = [(-n, bow), (-0.3 * n, -0.35 * bow), (0.45 * n, -0.4 * bow), (n, 0.6 * bow)]
            pts = [(x + c * p - s * q, y + s * p + c * q) for p, q in pts]
            for dx in (-w, 0, w):
                brush(d, [(p + dx, q) for p, q in pts], rng.uniform(3, 4.6))
                brush(l, [(p + dx + 3, q + 3) for p, q in pts[1:]], 1.8)
    return ink(ink(im, pale, (190, 182, 165), 0.6), dark, (96, 88, 80), 0.75)


def flower(d, x, y, r, petals=5, turn=0.0):
    for k in range(petals):
        a = turn + 2 * np.pi * k / petals
        u, v = x + 0.58 * r * np.cos(a), y + 0.58 * r * np.sin(a)
        d.ellipse([q * Q for q in (u - 0.5 * r, v - 0.5 * r, u + 0.5 * r, v + 0.5 * r)], fill=255)


# Slate-blue jar: a white collar of large blossoms runs down over the shoulder.
def jar(w=512, h=512):
    im = ground(w, h, (84, 88, 120), (0.05, 14, None), (0.03, 1.2, None))
    im *= np.linspace(1.12, 0.86, h)[:, None, None]
    white, d = canvas(w, h)
    grey, g = canvas(w, h)
    # Print height runs from the lip (0) to the foot. The collar ends in tongues.
    edge = [0.44, 0.36, 0.47, 0.33, 0.42, 0.52, 0.37, 0.44]
    x = np.linspace(0, w, 200)
    y = np.interp(x / w * 8, range(9), [*edge, edge[0]]) * h
    d.polygon([(0, 0), (w * Q, 0), *[(a * Q, b * Q) for a, b in zip(x[::-1], y[::-1])]], fill=255)
    for x, y, r in [(62, 150, 40), (150, 118, 34), (214, 190, 38), (290, 128, 36), (352, 196, 44), (440, 132, 38), (120, 214, 26), (478, 214, 30)]:
        flower(d, x, y, r, 5, x)
        for k in range(5):
            a = x + 2 * np.pi * k / 5
            brush(g, [(x + 0.2 * r * np.cos(a), y + 0.2 * r * np.sin(a)), (x + 0.9 * r * np.cos(a + 0.2), y + 0.9 * r * np.sin(a + 0.2))], 3)
        g.ellipse([q * Q for q in (x - 0.2 * r, y - 0.2 * r, x + 0.2 * r, y + 0.2 * r)], fill=255)
        g.arc([q * Q for q in (x - r, y - r, x + r, y + r)], 20, 210, fill=220, width=2 * Q)
    for x in range(30, w, 58):
        brush(g, [(x, 40), (x + 14, 70), (x + 4, 104)], 4)
    return ink(ink(im, white, (226, 226, 220)), grey, (104, 108, 132), 0.85)


# Round stoneware bottle: a dark band with two pale blossoms and leaf clusters.
def bottle(w=512, h=256):
    im = ground(w, h, (122, 112, 98), (0.05, 10, None), (0.04, 1, None))
    y = np.arange(h) / h
    band = np.clip((y - 0.36) / 0.03, 0, 1) * np.clip((0.78 - y) / 0.03, 0, 1)
    im *= 1 - 0.55 * band[:, None, None]
    im[int(0.8 * h) :] *= 0.6
    pale, d = canvas(w, h)
    dark, g = canvas(w, h)
    for x0 in (0, 256):
        flower(d, x0 + 118, 124, 34, 6)
        flower(d, x0 + 66, 154, 24, 5, 0.6)
        for x, y, r in [(118, 124, 12), (66, 154, 10)]:
            g.ellipse([q * Q for q in (x0 + x - r, y - r, x0 + x + r, y + r)], fill=230)
        for k in range(13):
            x, y = x0 + 170 + 22 * (k % 4) + rng.normal(0, 3), 104 + 24 * (k // 4) + rng.normal(0, 3)
            d.ellipse([q * Q for q in (x - 7, y - 5, x + 7, y + 5)], outline=170, width=Q * 2)
    return ink(ink(im, pale, (206, 196, 172), 0.9), dark, (74, 64, 56), 0.9)


# Tall dark vase: one gilt stem of leaves climbs the front.
def climber(w=256, h=512):
    im = ground(w, h, (44, 36, 26), (0.12, 12, 30), (0.05, 1, None))
    gilt, d = canvas(w, h)
    for x0 in (64, 192):
        brush(d, [(x0, 470), (x0 - 7, 380), (x0 + 6, 280), (x0 - 5, 180), (x0 + 3, 60)], 5)
        for k in range(17):
            y, s = 455 - 24 * k, (-1) ** k
            n = 24 - 0.7 * k
            brush(d, [(x0, y), (x0 + s * 0.6 * n, y - 10), (x0 + s * n, y - 24)], 10 - 0.25 * k)
            d.ellipse([q * Q for q in (x0 - s * 9 - 4, y - 16, x0 - s * 9 + 4, y - 8)], fill=255)
    return ink(im, gilt, (214, 186, 128), 0.95)


# Ribbons and small flowers scattered over the wide porcelain skirt.
def dress(w=512, h=256):
    im = ground(w, h, (232, 236, 228), (0.012, 14, None))
    leaf, d = canvas(w, h)
    rose, r_ = canvas(w, h)
    blue, b = canvas(w, h)
    for x0 in range(0, w, 128):
        brush(d, [(x0 + 18, 18), (x0 + 34, 80), (x0 + 22, 140), (x0 + 40, 206)], 5)
        brush(b, [(x0 + 74, 10), (x0 + 62, 70), (x0 + 84, 130), (x0 + 76, 214)], 4)
        for k in range(7):
            x, y = x0 + 26 + 12 * (-1) ** k, 34 + 27 * k
            flower(r_ if k % 2 else b, x, y, 9, 5, k)
            d.ellipse([q * Q for q in (x + 9, y + 6, x + 20, y + 12)], fill=235)
            flower(b if k % 2 else r_, x0 + 92 + 10 * (-1) ** k, 26 + 29 * k, 6, 5, k)
    im = ink(im, leaf, (112, 124, 100), 0.85)
    im = ink(im, rose, (176, 112, 78), 0.85)
    im = ink(im, blue, (118, 128, 146), 0.85)
    im[-10:] *= (0.8, 0.8, 0.86)
    return im


# The notice on both side plinths. Only the names in heavy type are read. The
# lines between are kept as the broken grey they make in the plate.
def notice(w=720, h=520):
    q = 3
    pic = Image.new("RGB", (w * q, h * q), (249, 247, 242))
    d = ImageDraw.Draw(pic)
    k = 8.6 * q  # texels to a pixel of the plate
    at = lambda x, y: ((x - 146) * k, (y - 1183) * k)
    face = lambda s, n="LiberationSans-Bold": ImageFont.truetype(f"/usr/share/fonts/truetype/liberation/{n}.ttf", round(s * k))
    grey, black = (150, 142, 124), (38, 32, 26)

    def word(t, x0, x1, y, cap, fill, name="LiberationSans-Bold"):
        f = face(cap / 0.7, name)
        wide = [d.textlength(c, font=f) for c in t]
        gap = ((x1 - x0) * k - sum(wide)) / max(1, len(t) - 1)
        x, base = at(x0, y)
        for c, step in zip(t, wide):
            d.text((x, base), c, font=f, fill=fill, anchor="ls")
            x += step + gap

    word("L’ACROPOLE", 158.5, 213, 1193.5, 5.2, grey)
    for x0, x1, y in [(150, 156, 1193), (153, 156.5, 1189), (216, 221.5, 1194), (216, 219, 1190)]:
        d.line([*at(x0, y), *at(x1, y)], fill=grey, width=round(0.9 * k))
    word("Marcel", 175, 189, 1202, 3.6, black, "LiberationSans-BoldItalic")
    word("TEMPORAL", 191.5, 219.5, 1202, 3.8, black, "LiberationSans-BoldItalic")
    word("Viacroze", 151, 187, 1210, 5.4, black, "LiberationSans-BoldItalic")
    rows = [
        (151, 172, 1200), (175, 182, 1205), (184, 197, 1204), (199, 221, 1205), (191, 212, 1210), (213, 220, 1210),
        (173, 194, 1213.5), (197, 213, 1215), (159, 171, 1214), (194, 216, 1219), (157, 174, 1218),
        (192, 204, 1223), (207, 218, 1223), (151, 184, 1222), (199, 215, 1227.5), (157, 177, 1226),
        (179, 193, 1223), (178, 194, 1226.5), (177, 192, 1229.5), (156, 176, 1232), (195, 213, 1234),
        (156, 173, 1236), (195, 212, 1237.5), (166, 205, 1238.5),
    ]  # fmt: skip
    for x0, x1, y in rows:
        x = x0
        while x < x1 - 1:
            n = rng.uniform(0.7, 1.4)
            a, b = at(x, y)
            tone = int(rng.uniform(150, 176))
            d.rectangle((a, b - rng.uniform(1.0, 1.7) * k, a + n * 0.62 * k, b), fill=(tone + 12, tone + 4, tone - 14))
            x += n * (1 if rng.random() > 0.14 else 2)
    im = np.float32(pic.resize((w, h), Image.LANCZOS))
    # Printed with a soft edge on limewashed board.
    return cv2.GaussianBlur(im, (0, 0), 0.9)


place("paper", paper(), 0, 0)
place("jar", jar(), 516, 0)
place("bottle", bottle(), 1032, 0)
place("climber", climber(), 1548, 0)
place("dress", dress(), 1032, 260)
place("notice", notice(), 516, 520)
plain = {
    "porcelain": ((236, 238, 230), (0.012, 14, None)),
    "ivory": ((216, 206, 184), (0.03, 14, None), (0.02, 1, None)),
    "stoneware": ((150, 138, 118), (0.07, 9, None), (0.05, 1.2, None)),
    "tin": ((196, 198, 188), (0.04, 10, None)),
    "bronze": ((92, 76, 52), (0.14, 6, None), (0.08, 1.2, None)),
    "gilt": ((196, 160, 98), (0.09, 6, None), (0.05, 1.2, None)),
    "iron": ((104, 94, 86), (0.1, 3, None), (0.1, 1, None)),
    "lacquer": ((34, 26, 22), (0.05, 12, None)),
    "leather": ((48, 42, 40), (0.08, 1.4, None), (0.05, 14, None)),
    "brown": ((104, 66, 40), (0.13, 16, 5), (0.05, 1.2, None)),
    "hair": ((112, 66, 42), (0.16, 1.2, 9)),
    "lilac": ((158, 148, 168), (0.05, 8, None)),
    "skin": ((222, 200, 176), (0.015, 9, None)),
    "white": ((236, 232, 220), (0.012, 14, None)),
    "ink": ((60, 54, 50), (0.03, 9, None)),
}
for i, (name, (colour, *grains)) in enumerate(plain.items()):
    place(name, ground(124, 124, colour, *grains), 1244 + 128 * (i % 6), 524 + 128 * (i // 6))
used = 1064
Image.fromarray(atlas[:used]).save(here.parents[1] / "src/acropoleGoods.webp", quality=88, method=6)
at = {n: [round(x / S, 6), round(y / used, 6), round(w / S, 6), round(h / used, 6)] for n, (x, y, w, h) in rects.items()}
(here / "acropole.json").write_text(json.dumps(at, indent=1) + "\n")
