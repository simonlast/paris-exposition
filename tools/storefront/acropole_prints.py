"""Draw the papers, glazes and notices of L'Acropole, plot 23.

Writes src/places/bridge/shops/acropoleGoods.webp and tools/storefront/acropole.json (regions).
Nothing is cut from a plate. The sprigs of the paper and the flowers of the
vases were read by eye from MAD Maciet 309-20-39, hues from A47195.
Usage: .venv/bin/python tools/storefront/acropole_prints.py
"""

import json
from pathlib import Path

import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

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


# Wall paper: thin sprigs of three to five reed-like blades that spring from one
# foot, bend over and lie at all angles, wide apart. Maciet 309-20-39 shows them
# clearly at x480-560: 60 to 110 mm long. 1.6 mm to the texel.
def paper(w=512, h=1024):
    im = ground(w, h, (164, 156, 141), (0.02, 9, 40), (0.025, 0.8, None))
    dark, d = canvas(w, h)
    pale, l = canvas(w, h)
    step = 85
    for j in range(h // step + 1):
        for i in range(w // step):
            x = (i + 0.5 * (j % 2)) * step + rng.normal(0, 13)
            y = j * step + rng.normal(0, 13)
            lean = rng.choice((-1, 1)) * rng.uniform(0.25, 1.15)
            for k in range(rng.integers(3, 6)):
                n = rng.uniform(24, 52)
                a = lean + rng.normal(0, 0.38)
                bend = np.sign(lean) * rng.uniform(0.3, 0.95)
                pts = [(x + n * t * np.sin(a + bend * t), y - n * t * np.cos(a + bend * t)) for t in (0, 0.35, 0.7, 1)]
                for dx in (-w, 0, w):
                    brush(d, [(p + dx, q) for p, q in pts], rng.uniform(1.7, 2.7))
                    if k == 0:
                        brush(l, [(p + dx + 2.5, q + 2) for p, q in pts[1:]], 1.6)
    return ink(ink(im, pale, (190, 182, 165), 0.45), dark, (92, 86, 76), 0.72)


def flower(d, x, y, r, petals=5, turn=0.0):
    for k in range(petals):
        a = turn + 2 * np.pi * k / petals
        u, v = x + 0.58 * r * np.cos(a), y + 0.58 * r * np.sin(a)
        d.ellipse([q * Q for q in (u - 0.5 * r, v - 0.5 * r, u + 0.5 * r, v + 0.5 * r)], fill=255)


# Slate-blue jar. Maciet x565-598: a pale collar of large blossoms with darker
# hearts hangs in two or three lobes over the shoulder, each half melted into the
# glaze. A47195 gives the colours: off-white and a little ochre over slate blue.
def jar(w=512, h=512):
    im = ground(w, h, (80, 86, 116), (0.08, 26, None), (0.05, 1.2, None))
    y = np.arange(h)[:, None] / h
    x = np.arange(w)[None, :] / w
    # The lobes reach furthest at the front, twice round the jar.
    edge = 0.36 + 0.07 * np.cos(4 * np.pi * x) + 0.035 * np.cos(12 * np.pi * x + 0.8)
    edge = edge + 0.03 * noise(h, w, 9)
    m = np.clip((edge - y) / 0.035 + 0.5, 0, 1) * np.clip((y - 0.1) / 0.03, 0, 1)
    pale = np.float32((206, 206, 194)) * (1 + 0.07 * noise(h, w, 6)[..., None])
    im = im * (1 - 0.9 * m[..., None]) + pale * 0.9 * m[..., None]
    heart, g = canvas(w, h)
    petal, d = canvas(w, h)
    for x0 in range(0, w, 85):
        cx, cy = x0 + rng.normal(30, 7), h * rng.uniform(0.2, 0.31)
        r = rng.uniform(26, 36)
        flower(d, cx, cy, r, 6, rng.uniform(0, 1))
        for q in range(9):
            a = rng.uniform(0, 6.28)
            brush(g, [(cx + 5 * np.cos(a), cy + 5 * np.sin(a)), (cx + 15 * np.cos(a), cy + 15 * np.sin(a))], 4)
    im = ink(im, petal.filter(ImageFilter.GaussianBlur(3 * Q)), (226, 222, 206), 0.6)
    return ink(im, heart.filter(ImageFilter.GaussianBlur(2 * Q)), (158, 122, 84), 0.75)


# Round stoneware bottle. Maciet x378-411: olive glaze, a darker broken band and
# two pale blossoms with dark hearts, soft at the edges, leaves lost beside them.
def bottle(w=512, h=256):
    im = ground(w, h, (104, 96, 80), (0.1, 12, None), (0.06, 1.2, None))
    y = np.arange(h)[:, None] / h
    band = np.clip((y - 0.38 + 0.03 * noise(h, w, 12)) / 0.08, 0, 1) * np.clip((0.8 - y) / 0.08, 0, 1)
    im = im * (1 - (0.42 + 0.14 * noise(h, w, 7).clip(-1.5, 1.5)) * band)[..., None]
    pale, d = canvas(w, h)
    dark, g = canvas(w, h)
    leaf, l = canvas(w, h)
    for x0 in (0, 256):
        flower(d, x0 + 116, 132, 25, 7)
        flower(d, x0 + 82, 156, 17, 6, 0.6)
        for x, v, r in [(118, 130, 8), (82, 156, 7)]:
            g.ellipse([q * Q for q in (x0 + x - r, v - r, x0 + x + r, v + r)], fill=230)
        for k in range(16):
            x, v, a = x0 + rng.uniform(146, 246), rng.uniform(106, 186), rng.uniform(0, 3.1)
            brush(l, [(x, v), (x + 6 * np.cos(a), v + 6 * np.sin(a)), (x + 13 * np.cos(a + 0.5), v + 13 * np.sin(a + 0.5))], 5)
    soft = lambda pic, r: pic.filter(ImageFilter.GaussianBlur(r * Q))
    im = ink(im, soft(leaf, 1.4), (132, 124, 102), 0.55)
    return ink(ink(im, soft(pale, 1.6), (186, 176, 150), 0.8), soft(dark, 1.3), (70, 62, 50), 0.9)


# Tall dark vase. The plate shows only a broken streak of gilt down the front,
# brightest in the upper half, and no leaf in it can be told from another.
def climber(w=256, h=512):
    im = ground(w, h, (44, 36, 26), (0.12, 12, 30), (0.05, 1, None))
    gilt, d = canvas(w, h)
    for x0 in (64, 192):
        for k in range(80):
            t = rng.beta(1.3, 1.7)
            y, r = 60 + 400 * t, rng.uniform(2.5, 7) * (1.1 - 0.6 * t)
            x = x0 + 9 * np.sin(5 * t + 1) + rng.normal(0, 6)
            a = rng.uniform(0.9, 2.2)
            c, s = np.cos(a) * r * 1.5, np.sin(a) * r * 1.5
            brush(d, [(x - c, y - s), (x + rng.normal(0, 2), y), (x + c, y + s)], r * 0.8)
    return ink(im, gilt.filter(ImageFilter.GaussianBlur(1.6 * Q)), (190, 164, 114), 0.8)


# The wide porcelain skirt. In A47195 yellow, orange and violet flowers fall in a
# thick, uneven cascade down the front, and the sides are nearly bare.
def dress(w=512, h=256):
    im = ground(w, h, (232, 236, 228), (0.012, 14, None))
    layers = [((112, 124, 100), *canvas(w, h)), ((190, 122, 72), *canvas(w, h)), ((206, 172, 92), *canvas(w, h)), ((134, 118, 150), *canvas(w, h))]
    # The front of the skirt is a quarter and three quarters of the way round.
    for x0 in (0, 256):
        for k in range(120):
            t = rng.uniform(0, 1)
            y = 14 + 222 * t
            x = x0 + 128 + 26 * np.sin(4.4 * t + 0.6) + rng.normal(0, 13 + 13 * t)
            r = rng.uniform(3.5, 8.5)
            layer = layers[int(rng.choice(4, p=(0.3, 0.26, 0.24, 0.2)))][2]
            if layer is layers[0][2]:
                a = rng.uniform(0, 3)
                brush(layer, [(x, y), (x + r * np.cos(a), y + r * np.sin(a)), (x + 2 * r * np.cos(a + 0.4), y + 2 * r * np.sin(a + 0.4))], 4)
            else:
                flower(layer, x, y, r, 5, k)
        for k in range(10):
            flower(layers[1 + k % 3][2], x0 + rng.uniform(0, 256), rng.uniform(30, 230), 4, 5, k)
    for colour, pic, _ in layers:
        im = ink(im, pic, colour, 0.85)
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
    # Pale green lights on the seated nude in A47195.
    "patina": ((134, 132, 112), (0.05, 14, None), (0.04, 1.2, None)),
    "velvet": ((104, 90, 78), (0.07, 14, None), (0.05, 0.8, None)),
    "maroon": ((62, 34, 32), (0.1, 16, None), (0.04, 1, None)),
    "gilt": ((196, 160, 98), (0.09, 6, None), (0.05, 1.2, None)),
    "iron": ((50, 47, 45), (0.1, 3, None), (0.1, 1, None)),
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
Image.fromarray(atlas[:used]).save(here.parents[1] / "src/places/bridge/shops/acropoleGoods.webp", quality=88, method=6)
at = {n: [round(x / S, 6), round(y / used, 6), round(w / S, 6), round(h / used, 6)] for n, (x, y, w, h) in rects.items()}
(here / "acropole.json").write_text(json.dumps(at, indent=1) + "\n")
