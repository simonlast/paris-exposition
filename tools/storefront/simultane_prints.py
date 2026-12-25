"""Draw the cloth and paper of the Boutique Simultané as one atlas.

The four cloths of the folding screen are drawn from their repeats. repeats.py
stacks every copy of a motif in the two photographs (Cooper Hewitt, quay; MAD,
avenue) on to one cell, and the shapes below are measured on that cell. Colours
do not survive in either photograph. They come from Delaunay's 1925 album and
are inferred, but their relative darkness follows the plates.

The open book is the album itself, plate and title page, from the New York
Public Library scans 1636551 and 1634889. Usage:
python tools/storefront/simultane_prints.py <plate.jpg> <title.jpg>
"""
import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

root = Path(__file__).resolve().parents[2]
S = 2048
SS = 3
atlas = Image.new('RGB', (S, S), (90, 80, 70))
rects = {}
rng = np.random.default_rng(1925)

ecru, black, red = (236, 224, 196), (30, 27, 32), (176, 50, 34)
green, blue, ochre = (106, 146, 116), (38, 70, 138), (190, 134, 62)
rust, brown, tan = (116, 52, 34), (62, 36, 30), (206, 166, 108)
violet = (108, 84, 140)


def cloth(im, warp=0.05, slub=0.05, scale=1):
    """Thread-level grain, uneven dye and the bleed at the edge of a block print."""
    a = np.asarray(im).astype(np.float32)
    h, w = a.shape[:2]
    g = rng.normal(0, 1, (h, w)).astype(np.float32)
    across = np.asarray(Image.fromarray(g).resize((w, h)).filter(ImageFilter.BoxBlur(0)))
    lines = np.cumsum(g, 1)
    lines = lines - np.concatenate([np.zeros((h, 6), np.float32), lines[:, :-6]], 1)
    cols = np.cumsum(g[::-1], 0)
    cols = cols - np.concatenate([np.zeros((6, w), np.float32), cols[:-6]], 0)
    dye = np.asarray(
        Image.fromarray(rng.normal(0, 1, (h // 24 + 2, w // 24 + 2)).astype(np.float32)).resize((w, h), 3)
    )
    k = 1 + warp * 0.35 * (lines + cols) / 2.45 + slub * 0.5 * dye + 0.012 * across
    return Image.fromarray(np.uint8(np.clip(a * k[..., None], 0, 255)))


def place(name, im, x, y, **grain):
    if grain.pop('grain', True):
        im = cloth(im, **grain)
    atlas.paste(im, (x, y))
    rects[name] = [x, y, im.width, im.height]


def sheet(w, h, c):
    im = Image.new('RGB', (w * SS, h * SS), c)
    d = ImageDraw.Draw(im)

    def poly(points, colour, wobble=0.0):
        d.polygon([(p[0] * SS + rng.normal(0, wobble), p[1] * SS + rng.normal(0, wobble)) for p in points], colour)

    def done():
        return im.resize((w, h), Image.LANCZOS)

    return poly, done, d


# One panel is 0.87 m of cloth. Cells are measured at 641 px per metre.
W, H = 510, 1240
k = W / 560


def stairs():
    poly, done, _ = sheet(W, H, ecru)
    pale = (222, 201, 150)

    def box(x, y, a, b, c, e, colour):
        poly([((x + u) * k, (y + v) * k) for u, v in [(a, b), (c, b), (c, e), (a, e)]], colour, 0.5)

    cells = [(62.0 * i, 94.0 * i + 318 * j) for i in range(-3, 12) for j in range(-8, 8)]
    for x, y in cells:
        box(x, y, -8, 14, 43, 160, pale)
        box(x, y, 31, -58, 110, -42, green)
        box(x, y, 93, -44, 110, 38, green)
    for x, y in cells:
        box(x, y, 66, 0, 93, 96, pale)
        box(x, y, 31, -42, 93, 1, ecru)
        box(x, y, 35, 108, 58, 158, (246, 238, 214))
    for x, y in cells:
        box(x, y, -2, 12, 7, 153, black)
        box(x, y, 21, 12, 32, 156, black)
        box(x, y, 78, 4, 89, 96, black)
        box(x, y, 43, 12, 66, 96, red)
        box(x, y, -19, 0, 64, 14, black)
    return done()


def triangles():
    poly, done, _ = sheet(W, H, red)
    n = 6
    w, h = W / n, 91 * k
    for j in range(-1, 16):
        y = j * h - 18
        for i in range(n):
            x = i * w
            poly([(x + 1, y + 0.93 * h), (x + w - 1, y + 0.93 * h), (x + w / 2, y + 0.13 * h)], ecru, 0.6)
        poly([(0, y + 0.94 * h), (W, y + 0.94 * h), (W, y + 1.05 * h), (0, y + 1.05 * h)], black, 0.5)
    return done()


def plaid():
    poly, done, _ = sheet(W, H, rust)
    # The avenue plate gives this cell. Its height is 1.32 times foreshortened.
    e1, e2 = np.array([420, -185 * 1.32]) / 2 * k, np.array([200, 285 * 1.32]) / 2 * k
    u, v = 1.78 * e1 + 0.384 * e2, -0.22 * e1 + 1.59 * e2
    band, strip = (170, 116, 58), (128, 74, 44)
    pieces = [
        (-0.78, 0, 0, 1.59, band),
        (-0.22, 0, 0.32, 1.0, strip),
        (0, 1.0, 0.32, 1.0, rust),
        (0, 1.0, 1.0, 1.59, brown),
        (-0.76, -0.56, 0, 0.32, (222, 192, 140)),
        (-0.56, -0.22, 0, 0.32, (192, 146, 88)),
        (-0.22, 0, 0, 0.32, (44, 32, 32)),
        (0, 0.24, 0, 0.32, (210, 164, 96)),
        (0.24, 1.0, 0, 0.32, ecru),
        (0, 0.21, 0.32, 1.0, (242, 232, 206)),
    ]
    for i in range(-5, 6):
        for j in range(-8, 12):
            o = np.array([40, 60]) + i * u + j * v
            for a, b, c, e, colour in pieces:
                poly([o + a * e1 + c * e2, o + b * e1 + c * e2, o + b * e1 + e * e2, o + a * e1 + e * e2], colour, 0.4)
    return done()


def zigzag():
    pale = (226, 219, 200)
    poly, done, _ = sheet(W, H, pale)
    T = 237 * k
    z = k / 3
    for j in range(-1, 8):
        y0 = j * T - 30

        def p(points, colour):
            poly([(x * z, y0 + y * z) for x, y in points], colour, 0.6)

        # Fine parallel lines continue over the light ground.
        for s, c in [(250, (188, 196, 198)), (330, (204, 188, 160)), (640, (188, 196, 198)), (720, (204, 188, 160))]:
            p([(180 + s, 70), (610 + s, 312), (180 + s, 690), (180 + s, 668), (580 + s, 312), (180 + s, 92)], c)
        p([(0, -20), (180, 60), (610, 312), (250, 610), (360, 690), (180, 800), (0, 720)], blue)
        p([(0, 60), (150, 90), (440, 300), (130, 540), (0, 640)], (128, 140, 160))
        p([(170, 62), (612, 312), (520, 330), (170, 112)], black)
        p([(190, 180), (70, 290), (170, 380), (90, 500), (125, 510), (225, 380), (130, 290), (222, 205)], ecru)
        p([(260, 262), (330, 225), (420, 300), (330, 350)], black)
        for q in range(3):
            p([(250 + 34 * q, 400 - 30 * q), (268 + 34 * q, 412 - 30 * q), (170 + 34 * q, 330 - 30 * q), (156 + 34 * q, 340 - 30 * q)], red)
        p([(455, 318), (505, 322), (120, 600), (100, 560)], black)
        p([(505, 322), (585, 322), (140, 690), (60, 700), (110, 610)], (54, 48, 60))
        for q in range(7):
            x, y = 465 - 58 * q, 372 + 47 * q
            p([(x + 30 * np.cos(t), y + 26 * np.sin(t)) for t in np.linspace(0, 6.28, 14)], ecru)
        p([(600, 318), (612, 312), (258, 616), (225, 604)], black)
        p([(210, 640), (350, 690), (190, 780), (120, 720)], black)
    return done()


for i, (name, make) in enumerate([('stairs', stairs), ('triangles', triangles), ('plaid', plaid), ('zigzag', zigzag)]):
    place(name, make(), 1 + 512 * i, 1)

# The album. Both leaves are photographs of the surviving copy.
plate = Image.open(sys.argv[1]).convert('RGB').rotate(180)
title = Image.open(sys.argv[2]).convert('RGB')
title = title.crop((14, 14, title.width - 44, title.height - 14))
book = Image.new('RGB', (760, 480))
book.paste(plate.resize((380, 480), Image.LANCZOS), (0, 0))
book.paste(title.resize((380, 480), Image.LANCZOS), (380, 0))
place('book', book, 0, 1250, grain=False)


def silk():
    """The thrown scarf: a dark ground crossed by pairs of fine pale lines."""
    w, h = 300, 480
    poly, done, _ = sheet(w, h, (62, 44, 74))
    y = 0
    n = 0
    while y < h:
        step = [27, 13, 34, 13][n % 4]
        c = [ecru, tan, (214, 196, 160), violet][n % 4]
        t = [6, 4, 9, 5][n % 4]
        poly([(0, y), (w, y + 2), (w, y + t + 2), (0, y + t)], c, 1)
        if n % 4 == 1:
            poly([(0, y + 5), (w, y + 7), (w, y + 14), (0, y + 12)], (86, 40, 48), 1)
        y += step
        n += 1
    return done()


place('silk', silk(), 764, 1250, warp=0.08)


def meander():
    """The scarf over the handbag. White contour, dark core and curling returns."""
    w, h = 480, 480
    poly, done, d = sheet(w, h, (222, 206, 172))
    t = np.linspace(-0.4, 7.2, 220)
    for q in range(-1, 5):
        x0 = 30 + q * 118
        xs = x0 + 46 * np.sin(2.1 * t + q * 1.9) + 16 * np.sin(5.3 * t + q)
        ys = t * 70
        line = [(float(x) * SS, float(y) * SS) for x, y in zip(xs, ys)]
        for width, colour in [(66, ecru), (48, black), (30, blue if q % 2 else red), (15, ecru), (6, black)]:
            r = width * SS / 2
            for a, b in zip(line, line[1:]):
                for f in np.linspace(0, 1, 8, endpoint=False):
                    cx, cy = a[0] + f * (b[0] - a[0]), a[1] + f * (b[1] - a[1])
                    d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=colour)
        for m in range(8):
            x, y = x0 + 60 + 8 * np.sin(m * 2.2 + q), 24 + m * 62 + 17 * (q % 2)
            for r, c in [(19, ecru), (13, black), (7, green if m % 2 else ochre)]:
                d.ellipse([(x - r) * SS, (y - r * 1.2) * SS, (x + r) * SS, (y + r * 1.2) * SS], fill=c)
    return done()


place('meander', meander(), 1068, 1250, warp=0.07)


def awning():
    w, h = 480, 200
    poly, done, _ = sheet(w, h, (222, 208, 176))
    n = 24
    for i in range(n):
        x = i * w / n
        poly([(x, 0), (x + 0.5 * w / n, 0), (x + 0.5 * w / n, h), (x, h)], (96, 96, 100), 0.8)
    return done()


place('awning', awning(), 1552, 1250, warp=0.09)


def purse():
    w, h = 260, 176
    poly, done, _ = sheet(w, h, tan)
    for e, c in [(0, red), (16, ecru), (26, black), (44, ochre), (60, ecru), (68, blue), (86, tan)]:
        poly([(0, 176 - 6 + e), (0, 150 + e), (72, 62 + e), (130, 122 + e), (188, 62 + e), (260, 150 + e), (260, 200), (0, 200)], c, 1)
    poly([(130, 6), (172, 52), (130, 98), (88, 52)], black)
    poly([(130, 18), (161, 52), (130, 86), (99, 52)], red)
    poly([(130, 34), (146, 52), (130, 70), (114, 52)], black)
    for s in (0, 1):
        m = lambda x: w - x if s else x
        for q in range(4):
            c = [black, ecru, green, ochre][q]
            a = 10 + 20 * q
            poly([(m(a), 10), (m(a + 14), 10), (m(a + 14 - 40 + 26), 24 + 18 * (3 - q)), (m(a), 24 + 18 * (3 - q))], c, 1)
    return done()


place('purse', purse(), 1552, 1456, warp=0.03)


def handbag():
    """Concentric quarter rounds at one corner, short dashes at the other."""
    w, h = 216, 176
    poly, done, d = sheet(w, h, (200, 164, 112))
    for r, c in [(150, ecru), (138, black), (112, red), (92, ecru), (82, blue), (58, ochre), (38, black), (20, ecru)]:
        d.ellipse([(-20 - r * 1.15) * SS, (190 - r) * SS, (-20 + r * 1.15 + 34) * SS, (190 + r) * SS], fill=c)
    for i in range(4):
        for j in range(3):
            x, y = 118 + 22 * i + 8 * j, 34 + 20 * j - 5 * i
            poly([(x, y), (x + 13, y - 9), (x + 17, y - 4), (x + 4, y + 5)], black)
    for x0, y0, x1, y1 in [(0, 0, w, 7), (0, h - 7, w, h), (0, 0, 7, h), (w - 7, 0, w, h)]:
        d.rectangle([x0 * SS, y0 * SS, x1 * SS, y1 * SS], fill=black)
    return done()


place('handbag', handbag(), 1816, 1456, warp=0.03)


def samples():
    w, h = 120, 210
    poly, done, _ = sheet(w, h, (238, 230, 210))
    poly([(16, 20), (52, 14), (52, 150), (16, 156)], (54, 60, 74))
    poly([(66, 60), (104, 54), (104, 190), (66, 196)], red)
    poly([(66, 96), (104, 90), (104, 116), (66, 122)], black)
    return done()


place('samples', samples(), 1552, 1636, warp=0.02)


def terrazzo():
    w, h = 1540, 150
    poly, done, _ = sheet(w, h, (30, 28, 32))
    for _ in range(2300):
        x, y = rng.uniform(0, w), rng.uniform(0, h)
        r = min(7.5, 0.6 + rng.pareto(2.1) * 0.8)
        tone = rng.choice([232, 206, 150, 96, 70], p=[0.2, 0.2, 0.2, 0.2, 0.2])
        c = tuple(int(tone * f) for f in (1, 0.96, 0.88))
        n = rng.integers(4, 7)
        a0 = np.sort(rng.uniform(0, 6.283, n))
        squash = rng.uniform(0.45, 1)
        poly([(x + r * np.cos(t) * 1.25, y + r * squash * np.sin(t)) for t in a0], c)
    return done()


def skirt():
    """The avenue skirt: a dark band of ivory triangles and pairs of forked marks."""
    w, h = 480, 140
    poly, done, _ = sheet(w, h, (234, 224, 200))
    poly([(0, 0), (w, 0), (w, 24), (0, 24)], black)
    for i in range(20):
        x = i * 24
        poly([(x + 2, 3), (x + 22, 3), (x + 12, 20)], ecru)
    for i in range(4):
        for s in (-1, 1):
            c = 60 + 120 * i + s * 20
            poly([(c - 7, 62), (c - 3, 84), (c + 2, 82), (c + 6, 66), (c + 8, 88), (c + 2, 98), (c - 6, 94), (c - 10, 84)], black)
    return done()


place('skirt', skirt(), 1070, 1736, warp=0.03)
base = terrazzo()
place('terrazzo', base, 0, 1880, grain=False)

names = 'CAB. GUEVREKIAN - ARCHITECTE'
font = ImageFont.truetype(sys.argv[3] if len(sys.argv) > 3 else 'DejaVuSans-Bold.ttf', 22 * SS)
sign = Image.new('RGB', (440 * SS, 32 * SS), (30, 28, 32))
ImageDraw.Draw(sign).text((4 * SS, 3 * SS), names, font=font, fill=(226, 218, 196))
place('credit', sign.resize((440, 32), Image.LANCZOS), 0, 1840, grain=False)


def hide(c, w=126, h=126, amount=0.16):
    """Leather: blotches, creases and pores."""
    a = np.ones((h, w, 3), np.float32) * np.array(c, np.float32)
    n = sum(
        np.asarray(Image.fromarray(rng.normal(0, 1, (h // s + 2, w // s + 2)).astype(np.float32)).resize((w, h), 3)) * f
        for s, f in [(32, 0.5), (8, 0.4), (3, 0.5)]
    )
    return Image.fromarray(np.uint8(np.clip(a * (1 + amount * n)[..., None], 0, 255)))


def fur(c, w=254, h=250):
    im = Image.new('RGB', (w * 2, h * 2), tuple(int(v * 0.45) for v in c))
    d = ImageDraw.Draw(im)
    for _ in range(26000):
        x, y = rng.uniform(0, w * 2), rng.uniform(-20, h * 2)
        f = rng.uniform(0.4, 1.35) * (1 + 0.25 * np.sin(x / 38) * np.sin(y / 60))
        dx = rng.normal(0, 4) + 5 * np.sin(y / 31 + x / 57)
        d.line([(x, y), (x + dx, y + rng.uniform(10, 24))], fill=tuple(int(min(255, v * f)) for v in c), width=1)
    return im.resize((w, h), Image.LANCZOS)


place('fur', fur((112, 82, 62)), 1676, 1636, grain=False)
# Whole garments are cut from these, and are seen from far away. In the small sizes of the
# picture two dots between neighbours are nothing: cream crepe ran into the seams of the dark
# felt coat. So each goes on past its edge for 32 dots, mirrored.
roomy = {'wool': (1590, 1922), 'felt': (1754, 1922), 'crepe': (1918, 1922)}


def give_room(atlas, rects, name, im, room=32):
    x, y = roomy[name]
    wide = np.pad(np.asarray(im), ((room, room), (room, room), (0, 0)), 'reflect')
    atlas.paste(Image.fromarray(wide), (x - room, y - room))
    rects[name] = [x, y, im.width, im.height]


swatches = {
    'leather': hide((72, 40, 30)),
    'hide': hide((38, 34, 40)),
    'morocco': hide((128, 40, 34)),
    'calf': hide((166, 116, 70)),
    'wool': cloth(Image.new('RGB', (126, 126), (84, 58, 54)), 0.16, 0.1),
    'felt': cloth(Image.new('RGB', (126, 126), (54, 70, 62)), 0.14, 0.08),
    'crepe': cloth(Image.new('RGB', (126, 126), (228, 216, 188)), 0.05, 0.04),
    'paint': hide((232, 226, 210), amount=0.02),
}
for i, (name, im) in enumerate(swatches.items()):
    im = im.resize((94, 94), Image.LANCZOS)
    if name in roomy:
        give_room(atlas, rects, name, im)
        continue
    atlas.paste(im, (i * 96, 1738))
    rects[name] = [i * 96, 1738, 94, 94]
plain = {
    'ink': (30, 27, 32),
    'ivory': ecru,
    'cream': (240, 232, 212),
    'brass': (176, 138, 74),
    'paper': (238, 230, 212),
    'cord': (52, 42, 38),
    'steel': (120, 118, 116),
    'white': (255, 255, 255),
}
for i, (name, c) in enumerate(plain.items()):
    atlas.paste(c, (780 + i * 34, 1738, 780 + i * 34 + 32, 1770))
    rects[name] = [780 + i * 34 + 6, 1744, 20, 20]

out = root / 'src/places/bridge/shops'
atlas.save(out / 'simultane.webp', quality=84, method=6)
(root / 'tools/storefront/simultane.json').write_text(
    json.dumps({n: [round(v / S, 6) for v in r] for n, r in rects.items()}, indent=1) + '\n'
)
