"""Draw the cloths, floor and signs of Becker fils as one atlas.

Writes src/places/bridge/shops/becker.webp and tools/storefront/becker.json (regions). The cuts in
the white cape are redrawn one by one from the Collas print, as are the lengths
of lamé, the two scalloped tiers and the flowers on the panel. Hues come from
A47154, which shows a cream dress, a rust sash and a white cape. The colours of
the second figure are inferred, because no colour photograph shows her.
Face, skin and shoes come from the atlas of Fourrures MAX.
Usage: python tools/storefront/becker_prints.py
"""
import json
from pathlib import Path

import cv2
import numpy as np
from PIL import Image

root = Path(__file__).resolve().parents[2]
S = 2048
atlas = np.zeros((S, S, 3), np.uint8)
atlas[:] = (70, 62, 54)
rects = {}
rng = np.random.default_rng(1925)
rgb = lambda *c: np.float32(c)[None, None]


def noise(h, w, x, y=None):
    n = cv2.GaussianBlur(rng.normal(size=(h, w)).astype(np.float32), (0, 0), x, sigmaY=y or x)
    return n / n.std()


def place(name, im, x, y):
    h, w = im.shape[:2]
    if x + w > S or y + h > S:
        raise ValueError(name)
    for k, (a, b, c, d) in rects.items():
        if x < a + c and a < x + w and y < b + d and b < y + h:
            raise ValueError(f'{name} covers {k}')
    atlas[y : y + h, x : x + w] = np.clip(im, 0, 255).astype(np.uint8)
    # Prints that repeat keep off the border, so that no neighbour shows.
    e = 4 if name in ('wall', 'paint', 'boards', 'white', 'plinth', 'skirt', 'iron') else 0
    rects[name] = [x + e, y + e, w - 2 * e, h - 2 * e]


def over(im, mask, colour):
    a = mask[..., None].astype(np.float32) / 255
    return im * (1 - a) + np.float32(colour) * a


def hollow(points, bow=0.14):
    """A cut with sharp points, its edges bowed inwards as the scissors ran."""
    p = np.float32(points)
    c = p.mean(0)
    out = []
    for a, b in zip(p, np.roll(p, -1, 0)):
        m = (a + b) / 2
        d = c - m
        k = min(np.linalg.norm(b - a) * bow, 0.6 * np.linalg.norm(d)) / max(1e-3, np.linalg.norm(d))
        for t in np.linspace(0, 1, 8, endpoint=False):
            out.append(a * (1 - t) + b * t + d * k * 4 * t * (1 - t))
    return np.float32(out)


# Cuts of the cape, read off two strips of the Collas print. Each strip is 105 mm
# wide and is given in units of 0.57 mm, from the higher end down to the hem.
strips = [
    [
        [(35, 510), (75, 480), (80, 470), (128, 490), (95, 515), (65, 535)],
        [(40, 575), (95, 560), (105, 585), (75, 585)],
        [(125, 575), (145, 568), (195, 600), (135, 590)],
        [(60, 640), (95, 640), (98, 615), (145, 670), (115, 655)],
        [(30, 680), (80, 675), (140, 715), (95, 695)],
        [(30, 728), (80, 728), (130, 745), (85, 755), (45, 750)],
        [(5, 355), (45, 350), (68, 328), (50, 388), (35, 370)],
        [(85, 310), (150, 325), (90, 365), (100, 335)],
        [(35, 268), (85, 262), (90, 235), (138, 212), (100, 270), (75, 288)],
        [(165, 198), (138, 275), (108, 265), (135, 250)],
        [(135, 392), (170, 372), (165, 358), (198, 365), (180, 382)],
        [(45, 130), (100, 140), (185, 145), (185, 165), (110, 160), (72, 175)],
        [(90, 60), (165, 5), (125, 45), (95, 70)],
        [(135, 85), (175, 85), (170, 112), (135, 112)],
        [(150, 625), (198, 632), (160, 640)],
    ],
    [
        [(55, 125), (70, 75), (90, 95), (135, 100), (90, 115)],
        [(0, 280), (30, 240), (40, 205), (90, 197), (95, 225), (130, 255)],
        [(95, 312), (150, 298), (196, 295), (196, 350), (170, 325)],
        [(10, 410), (60, 372), (115, 363), (70, 385)],
        [(0, 455), (50, 435), (122, 413), (60, 455), (20, 500), (5, 480)],
        [(75, 508), (145, 458), (100, 530)],
        [(32, 543), (90, 545), (80, 567)],
        [(18, 598), (60, 605), (102, 612), (78, 645), (20, 630)],
        [(100, 25), (125, 5), (190, 0), (196, 45), (150, 35)],
        [(0, 185), (32, 182), (10, 195)],
        [(150, 610), (168, 590), (190, 640), (172, 690), (158, 660)],
    ],
]


def cuts(h, w):
    """The strips side by side, turned over in turn, drawn large and shrunk."""
    k, m = 3, np.zeros((h * 3, w * 3), np.uint8)
    cell, tall = w / 4, h / 2
    for col in range(4):
        for row in range(2):
            strip = strips[(col + row) % 2]
            for q in strip:
                p = hollow(q)
                x = p[:, 0] / 200
                if col in (1, 2):
                    x = 1 - x
                y = p[:, 1] / 765
                pts = np.stack([(col + 0.02 + 0.96 * x) * cell, (row + y) * tall], 1)
                cv2.fillPoly(m, [np.int32(pts * k * 16)], 255, cv2.LINE_AA, 4)
    return cv2.resize(m, (w, h), interpolation=cv2.INTER_AREA)


# White satin with a dark cloth behind each cut. The edges are bound in white.
h, w = 900, 460
m = cuts(h, w)
im = rgb(232, 229, 220) * (1 + 0.02 * noise(h, w, 0.6, 6) + 0.03 * noise(h, w, 24))[..., None]
rim = cv2.dilate(m, np.ones((5, 5), np.uint8)).astype(np.float32) - m
im = over(im, rim * 0.5, (250, 248, 240))
im = over(im, m, (52, 60, 70))
place('cut', im, 0, 0)
# Seen from within: the dark cloth, with the white showing in broad strokes.
im = rgb(58, 60, 68) * (1 + 0.05 * noise(h, 300, 0.7, 5))[..., None]
k = 3
s = np.zeros((h * k, 300 * k), np.uint8)
for y0 in range(0, 900, 150):
    for x0, turn in ((70, 1), (220, -1)):
        for j in range(5):
            a = 0.25 + 0.32 * j
            p0 = np.float32([x0 - 45 * turn, y0 + 20 + 26 * j]) + rng.normal(0, 9, 2)
            p1 = p0 + rng.uniform(0.55, 1.15) * np.float32([84 * turn * np.cos(a - 0.7), 84 * np.sin(a - 0.7) * 0.55])
            n = np.float32([-(p1 - p0)[1], (p1 - p0)[0]]) / 84
            q = [p0 + n * 3, p1 + n * 9, p1 - n * 8, p0 - n * 3]
            cv2.fillPoly(s, [np.int32(np.float32(hollow(q, 0.05)) * k * 16)], 255, cv2.LINE_AA, 4)
im = over(im, cv2.resize(s, (300, h), interpolation=cv2.INTER_AREA) * 0.85, (196, 196, 190))
place('inside', im, 464, 0)


def lame(h, w, dark, light, sharp=1.6, wide=7):
    """Metal cloth: long bright and dark strokes that follow the fall."""
    n = 0.62 * noise(h, w, wide, 90) + 0.38 * noise(h, w, 1.6, 60)
    t = 1 / (1 + np.exp(-sharp * n))
    im = rgb(*dark) * (1 - t)[..., None] + rgb(*light) * t[..., None]
    return im * (1 + 0.03 * noise(h, w, 0.6))[..., None]


place('lame', lame(900, 260, (92, 98, 88), (226, 226, 208)), 768, 0)
place('silver', lame(420, 260, (124, 122, 116), (240, 236, 224), 1.8, 10), 1032, 0)
place('robe', lame(900, 200, (112, 116, 102), (178, 182, 162), 1.1, 14), 1296, 0)

# Crêpe of the dress. Two dark threads follow each scallop, and small sprigs
# are sewn on the upper tier.
im = rgb(236, 226, 204) * (1 + 0.018 * noise(480, 260, 0.6) + 0.02 * noise(480, 260, 20))[..., None]
place('crepe', im, 1032, 424)
im = rgb(238, 228, 207) * (1 + 0.018 * noise(170, 512, 0.6))[..., None]
s = np.zeros((170 * k, 512 * k), np.uint8)
line = [(x, 158 + 1.4 * np.sin(x / 9)) for x in range(-4, 520, 4)]
for d in (0, -6):
    cv2.polylines(s, [np.int32(np.float32([(x, y + d) for x, y in line]) * k * 16)], False, 255, 4, cv2.LINE_AA, 4)
for x0 in (70, 198, 326, 454):
    for i in range(7):
        x, y = x0 + 9 * i - 26, 92 + 6.5 * i + 3 * (i % 2)
        cv2.ellipse(s, (round(x * k), round(y * k)), (9, 5), 35 + 40 * (i % 2), 0, 360, 255, -1, cv2.LINE_AA)
        cv2.line(s, (round((x - 5) * k), round((y - 3) * k)), (round((x + 5) * k), round((y + 3) * k)), 255, 2, cv2.LINE_AA)
place('tier', over(im, cv2.resize(s, (512, 170), interpolation=cv2.INTER_AREA), (74, 58, 50)), 1500, 0)

# Sash in rust velvet, and the wide band of pale satin under it.
place('sash', lame(420, 200, (60, 22, 14), (158, 72, 44), 1.5, 9), 1500, 174)
place('satin', lame(420, 180, (128, 112, 98), (244, 232, 214), 1.7, 14), 1704, 174)
place('white', rgb(244, 240, 228) * (1 + 0.012 * noise(120, 120, 20))[..., None], 1888, 480)
place('sole', rgb(150, 128, 104) * (1 + 0.04 * noise(60, 60, 3))[..., None], 1888, 604)
place('black', rgb(30, 28, 31) * (1 + 0.08 * noise(300, 160, 0.8, 3) + 0.1 * noise(300, 160, 16, 40))[..., None], 1888, 174)

# The dress of the second figure: large scrolls and leaves in metal on dark silk.
h, w = 720, 400
im = rgb(48, 44, 46) * (1 + 0.06 * noise(h, w, 0.7, 4) + 0.12 * noise(h, w, 30))[..., None]
s = np.zeros((h * k, w * k), np.uint8)
for x0, y0, r0, a0, d in ((110, 130, 82, 0.4, 1), (300, 260, 92, 2.6, -1), (120, 430, 96, 5.2, 1), (300, 600, 84, 1.2, -1), (330, 70, 52, 3, 1), (60, 640, 58, 4, -1)):
    for t in np.linspace(0, 1, 90):
        a, r = a0 + d * t * 5.4, r0 * (1 - 0.82 * t)
        p = (round((x0 + r * np.cos(a)) * k), round((y0 + r * np.sin(a)) * k))
        cv2.circle(s, p, round(k * (2 + 21 * np.sin(np.pi * min(1, t * 1.15)) ** 1.5)), 255, -1, cv2.LINE_AA)
    for i in range(5):
        a = a0 + d * (0.3 + 0.62 * i)
        q = np.float32([x0 + r0 * np.cos(a), y0 + r0 * np.sin(a)])
        e = q + 52 * np.float32([np.cos(a + 0.7 * d), np.sin(a + 0.7 * d)])
        n = np.float32([-(e - q)[1], (e - q)[0]]) * 0.34
        c = (q + e) / 2
        cv2.fillPoly(s, [np.int32(np.float32([q, c + n, e, c - n]) * k * 16)], 255, cv2.LINE_AA, 4)
metal = lame(h, w, (96, 88, 78), (238, 228, 206), 1.9, 12)
a = cv2.resize(s, (w, h), interpolation=cv2.INTER_AREA)[..., None] / 255 * 0.95
place('scroll', (im * (1 - a) + metal * a)[:500], 0, 904)

# Shawls: one of pale silk woven with small flowers, one dark and plain.
h, w = 620, 240
im = rgb(172, 164, 146) * (1 + 0.03 * noise(h, w, 0.6, 4) + 0.04 * noise(h, w, 24))[..., None]
s = np.zeros((h * k, w * k), np.uint8)
for i in range(46):
    x, y = (37 * i * 1.618) % w, (i + 0.5) * h / 46
    for j in range(6):
        a = j * np.pi / 3 + i
        cv2.ellipse(s, (round((x + 9 * np.cos(a)) * k), round((y + 9 * np.sin(a)) * k)), (20, 9), np.degrees(a), 0, 360, 255, -1, cv2.LINE_AA)
place('brocade', over(im, cv2.resize(s, (w, h), interpolation=cv2.INTER_AREA) * 0.45, (222, 214, 194)), 404, 904)
place('shawl', rgb(40, 36, 40) * (1 + 0.07 * noise(300, 240, 0.8, 3) + 0.1 * noise(300, 240, 20))[..., None], 648, 904)
place('gauze', rgb(86, 84, 80) * (1 + 0.1 * noise(200, 120, 0.7, 6))[..., None], 648, 1208)

# Room: plaster, a dark skirting, worn boards and pale paint.
place('wall', rgb(214, 218, 216) * (1 + 0.014 * noise(512, 512, 1.2) + 0.022 * noise(512, 512, 60))[..., None], 892, 908)
place('skirt', rgb(44, 40, 38) * (1 + 0.06 * noise(64, 256, 9, 1))[..., None], 1408, 908)
h, w = 512, 512
im = np.empty((h, w, 3), np.float32)
for i in range(8):
    tone = 1 + 0.07 * rng.normal()
    n = noise(64, w, 46, 1.1)
    im[i * 64 : i * 64 + 64] = rgb(96, 80, 64) * tone * (1 + 0.08 * n + 0.03 * noise(64, w, 7, 0.7))[..., None]
    im[i * 64 : i * 64 + 1] *= 0.62
# Worn by feet: pale scuffs and dull patches cross the boards.
im *= (1 + 0.1 * noise(h, w, 40) + 0.05 * noise(h, w, 9) + 0.05 * noise(h, w, 2, 26))[..., None]
place('boards', im, 1408, 976)
place('paint', rgb(224, 224, 217) * (1 + 0.012 * noise(256, 256, 2, 14) + 0.012 * noise(256, 256, 40))[..., None], 1280, 1492)
place('iron', rgb(52, 47, 43) * (1 + 0.05 * noise(64, 120, 1))[..., None], 1924, 908)
place('plinth', rgb(38, 33, 31) * (1 + 0.05 * noise(256, 120, 1.4, 20))[..., None], 1924, 976)

# Panel by the door: two brushed flowers over hills, at 400 pixels to the metre.
h, w = 416, 380
im = rgb(214, 206, 188) * (1 + 0.025 * noise(h, w, 26))[..., None]
ink = np.zeros((h * k, w * k), np.uint8)


def stroke(x, y, a, length, wide):
    t = np.linspace(0, 1, 24)
    bend = a + 0.5 * (t - 0.5)
    px = x + np.cumsum(np.cos(bend)) * length / 24
    py = y + np.cumsum(np.sin(bend)) * length / 24
    for q in range(24):
        cv2.circle(ink, (round(px[q] * k), round(py[q] * k)), max(1, round(k * wide * np.sin(np.pi * (0.08 + 0.92 * t[q])) ** 0.8)), 255, -1, cv2.LINE_AA)


for x, y, r in ((250, 78, 0.86), (158, 200, 0.8)):
    for i in range(5):
        a = 2 * np.pi * i / 5 - 0.5
        cv2.ellipse(ink, (round((x + 26 * r * np.cos(a)) * k), round((y + 26 * r * np.sin(a)) * k)), (round(20 * r * k), round(13 * r * k)), np.degrees(a), 0, 360, 210, -1, cv2.LINE_AA)
    cv2.circle(ink, (round(x * k), round(y * k)), round(8 * r * k), 20, -1, cv2.LINE_AA)
    for a, l in ((0.75, 74), (1.35, 86), (1.95, 80), (2.6, 78), (3.0, 70)):
        stroke(x + 30 * np.cos(a), y + 30 * np.sin(a), a, l * r, 8.5 * r)
ink = cv2.GaussianBlur(cv2.resize(ink, (w, h), interpolation=cv2.INTER_AREA), (0, 0), 1.3)
im = over(im, ink * 0.78, (96, 104, 92))
yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
for y0, amp, c in ((318, 22, (176, 172, 152)), (372, 14, (150, 148, 130))):
    m = np.clip((yy - y0 + amp * np.sin(xx / 70 + y0)) / 14, 0, 1) * 120
    im = over(im, m, c)


# The framed sign beside the door, 1.3 by 1.6 m: BECKER across the top and FILS
# under its last letter, over the painted panel and a dark field. Collas shows
# it as a mirror image in the second pane.
def capitals():
    E = [(0, 0), (24, 0), (24, 8), (22, 8), (20, 2), (11, 2), (11, 12), (17, 12), (18, 9), (19, 9), (19, 17), (18, 17), (17, 14), (11, 14), (11, 25), (20, 25), (23, 19), (25, 19), (25, 27), (0, 27), (0, 25), (2, 25), (2, 2), (0, 2)]
    K = [(0, 0), (13, 0), (13, 2), (11, 2), (11, 13), (21, 2), (19, 2), (19, 0), (26, 0), (26, 2), (24, 2), (17, 10), (25, 25), (27, 25), (27, 27), (13, 27), (13, 25), (15, 25), (11, 16), (11, 25), (12, 25), (12, 27), (0, 27), (0, 25), (2, 25), (2, 2), (0, 2)]
    stem = [(0, 0), (13, 0), (13, 27), (0, 27), (0, 25), (2, 25), (2, 2), (0, 2)]
    a = np.linspace(-np.pi / 2, np.pi / 2, 24)

    def bowl(x, y, w, h, thick):
        out = [(x + w * np.cos(t), y + h * np.sin(t)) for t in a]
        inner = [(x + (w - thick) * np.cos(t), y + (h - 2) * np.sin(t)) for t in a[::-1]]
        return [*out, *inner]

    R = [stem[:2] + [(12, 2), (11, 2), (11, 25), (12, 25), (12, 27)] + stem[3:], bowl(12, 7.5, 14, 7.5, 8), [(12, 13), (18, 15), (25, 25), (27, 25), (27, 27), (18, 27), (12, 15)]]
    B = [stem[:2] + [(12, 2), (11, 2), (11, 25), (12, 25), (12, 27)] + stem[3:], bowl(12, 6.8, 12, 6.8, 8), bowl(12, 20, 14, 7, 8)]
    c = np.linspace(-0.9, -2 * np.pi + 0.75, 60)
    C = [(13 + 12.5 * np.cos(t), 13.5 + 13.5 * np.sin(t)) for t in c] + [(15.5 + 5 * np.cos(t), 13.5 + 11.6 * np.sin(t)) for t in c[::-1]]
    F = E[:14] + [(11, 25), (13, 25), (13, 27), (0, 27), (0, 25), (2, 25), (2, 2), (0, 2)]
    I = [(4, 0), (20, 0), (20, 2), (17, 2), (17, 25), (20, 25), (20, 27), (4, 27), (4, 25), (7, 25), (7, 2), (4, 2)]
    L = [(0, 0), (13, 0), (13, 2), (11, 2), (11, 25), (19, 25), (23, 17), (25, 17), (25, 27), (0, 27), (0, 25), (2, 25), (2, 2), (0, 2)]
    # The S swells along its spine and closes in two balls.
    up, low = np.radians(np.linspace(-28, -270, 30)), np.radians(np.linspace(-90, 152, 32))
    line = np.float32([(12.6 + 7.4 * np.cos(q), 7.6 + 6.3 * np.sin(q)) for q in up] + [(12.4 + 8.4 * np.cos(q), 19.6 + 6.1 * np.sin(q)) for q in low[1:]])
    d = np.gradient(line, axis=0)
    d /= np.linalg.norm(d, axis=1, keepdims=True)
    q = np.linspace(0, 1, len(line))
    half = 0.9 + 3.1 * np.exp(-(((q - 0.5) / 0.2) ** 2)) + 1.5 * np.exp(-((q / 0.05) ** 2)) + 1.7 * np.exp(-(((1 - q) / 0.05) ** 2))
    n = np.stack([-d[:, 1], d[:, 0]], 1) * half[:, None]
    S = [[*(line + n), *(line - n)[::-1]]]
    return {'B': B, 'E': [E], 'C': [C], 'K': [K], 'R': R, 'F': [F], 'I': [I], 'L': [L], 'S': S}


letters = capitals()


def write(m, text, x, y, size, gap, down=False):
    for ch in text:
        for part in letters[ch]:
            p = np.float32(part) * size / 27 + (x, y)
            cv2.fillPoly(m, [np.int32(p * k * 16)], 255, cv2.LINE_AA, 4)
        if down:
            y += size + gap
        else:
            x += size + gap


sign = np.empty((640, 520, 3), np.float32)
sign[:] = rgb(46, 42, 40) * (1 + 0.05 * noise(640, 520, 40))[..., None]
field = cv2.resize(im, None, fx=520 / h, fy=520 / h, interpolation=cv2.INTER_CUBIC)[:, 150:400]
sign[:, :250] = np.vstack([np.repeat(field[:1], 120, 0), field])
m = np.zeros((640 * k, 520 * k), np.uint8)
write(m, 'BECKER', 26, 34, 62, 19)
write(m, 'FILS', 455, 118, 25, 9, True)
sign = over(sign, np.roll(cv2.resize(m, (520, 640), interpolation=cv2.INTER_AREA), (2, 2), (0, 1)) * 0.6, (60, 54, 48))
sign = over(sign, cv2.resize(m, (520, 640), interpolation=cv2.INTER_AREA), (236, 230, 214))
place('sign', np.rot90(sign).copy(), 0, 1528)

# Fashion plates in a fan on the floor, bare of any text.
im = rgb(226, 220, 204) * (1 + 0.02 * noise(200, 150, 0.8))[..., None]
im[14:186, 12:138] = im[14:186, 12:138] * 0.93
s = np.zeros((200 * k, 150 * k), np.uint8)
for x, y, a in ((50, 60, 0.2), (92, 84, -0.15)):
    cv2.circle(s, (x * k, y * k), 7 * k, 255, -1, cv2.LINE_AA)
    cv2.fillPoly(s, [np.int32([(x - 8, y + 10), (x + 9, y + 10), (x + 17, y + 72), (x - 15, y + 74)]) * k], 220, cv2.LINE_AA)
    for d in (-5, 5):
        cv2.line(s, ((x + d) * k, (y + 72) * k), ((x + d) * k, (y + 92) * k), 220, 3 * k, cv2.LINE_AA)
place('sheet', over(im, cv2.resize(s, (150, 200), interpolation=cv2.INTER_AREA) * 0.8, (104, 92, 84)), 644, 1418)

# Face, skin, stockings and shoes are those of Fourrures MAX. Collas shows the
# shoes in silver kid, and the hair of the first figure dark blonde.
old = np.asarray(Image.open(root / 'src/places/bridge/shops/max.webp').convert('RGB'))
regions = json.loads((root / 'tools/storefront/max.json').read_text())
for name, x, y, to in (('face', 644, 1622, None), ('wax', 888, 1700, None), ('hair', 1540, 1492, (128, 100, 72)), ('hose', 908, 1424, None), ('shoe', 1100, 1424, (206, 204, 198))):
    a, b, c, d = (round(q * S) for q in regions[name])
    im = old[b : b + d, a : a + c].astype(np.float32)
    if to:
        tone = im.mean(2, keepdims=True)
        im = rgb(*to) * np.clip(0.5 + 0.5 * tone / tone.mean(), 0.45, 1.35)
    if name in ('face', 'wax', 'hose'):
        # Collas has paler wax, with lids and lips only lightly tinted.
        base = np.median(im, (0, 1), keepdims=True)
        # The paint itself keeps most of its strength, or the lids look blank.
        im = base * 0.6 + rgb(236, 214, 192) * 0.4 + (im - base) * (1.0 if name == 'face' else 0.6)
    place(name, im, x, y)
    if name == 'hair':
        place('dark', im * 0.44, x, y + d + 4)

# The same letters are cut as shapes for the first pane, in units of 1/27.
(root / 'tools/storefront/becker_letters.json').write_text(
    json.dumps({c: [np.round(np.float64(p), 2).tolist() for p in q] for c, q in letters.items()}) + '\n'
)
Image.fromarray(atlas).save(root / 'src/places/bridge/shops/becker.webp', quality=90, method=6)
(root / 'tools/storefront/becker.json').write_text(
    json.dumps({k: [round(q / S, 6) for q in v] for k, v in rects.items()}, indent=1) + '\n'
)
