"""Draw the printed cloths and small wares of Paul Dumas, plot 29, as one atlas.

Writes src/dumas.webp and tools/storefront/dumas.json (regions). The plate,
Maciet 309-20-34, is a link only, so nothing is cut from it. Every motif was
read from it by eye: the eight signs of the checked print and where each
stands, and the place, size and kind of each flower over one full repeat of the
flowered print, which hangs in three colourings. The plate is black and white,
so its tones are kept and all hues are inferred.
Usage: python tools/storefront/dumas_prints.py
"""
import json
from math import atan2, cos, pi, sin
from pathlib import Path

import cv2
import numpy as np
from PIL import Image

root = Path(__file__).resolve().parents[2]
S = 2048
H = 1536
atlas = np.zeros((H, S, 3), np.uint8)
atlas[:] = (70, 60, 50)
rects = {}
rng = np.random.default_rng(1925)
rgb = lambda *c: np.float32(c)[None, None]
K = 4


def noise(h, w, x, y=None, wrap=False):
    n = rng.normal(size=(h, w)).astype(np.float32)
    if wrap:
        n = np.tile(n, (3, 3))
    n = cv2.GaussianBlur(n, (0, 0), x, sigmaY=y or x)
    if wrap:
        n = n[h : 2 * h, w : 2 * w]
    return n / n.std()


def place(name, im, x, y, repeat=0):
    """A repeating print carries a margin of its own far side."""
    if repeat:
        im = np.pad(im, ((repeat, repeat), (repeat, repeat), (0, 0)), mode='wrap')
    h, w = im.shape[:2]
    if x + w > S or y + h > H:
        raise ValueError(name)
    for k, (a, b, c, d) in rects.items():
        if x < a + c + 8 and a - 8 < x + w and y < b + d + 8 and b - 8 < y + h:
            raise ValueError(f'{name} covers {k}')
    atlas[y : y + h, x : x + w] = np.clip(im, 0, 255).astype(np.uint8)
    e = repeat or 3
    rects[name] = [x + e, y + e, w - 2 * e, h - 2 * e]


def small(m, w, h):
    return cv2.resize(m, (w, h), interpolation=cv2.INTER_AREA)


def weave(im, wrap=True, amount=0.022):
    """Threads of a plain cotton, a little uneven."""
    h, w = im.shape[:2]
    y, x = np.mgrid[:h, :w]
    thread = np.where((x + y) % 2, 1, -1) * 0.5 + noise(h, w, 0.4, 5, wrap) * 0.5 + noise(h, w, 5, 0.4, wrap) * 0.5
    return im * (1 + amount * thread)[..., None]


# ---- The checked print --------------------------------------------------------------
# Four cells each way make one repeat. Signs and concentric squares alternate.
# Strokes run in a unit square, x to the right and y down.
def spiral(turns, r0, r1, a0, cx=0.5, cy=0.5, n=60, sy=1.0):
    return [(cx + (r0 + (r1 - r0) * t) * cos(a0 + 2 * pi * turns * t), cy + sy * (r0 + (r1 - r0) * t) * sin(a0 + 2 * pi * turns * t)) for t in np.linspace(0, 1, n)]


signs = {
    # A spiral whose outer turn breaks into a notched frame.
    'C': [spiral(1.35, 0.1, 0.36, -0.6, 0.52, 0.5), [(0.04, 0.5), (0.03, 0.22), (0.2, 0.2), (0.24, 0.05), (0.48, 0.03)], [(0.6, 0.03), (0.8, 0.06), (0.83, 0.22), (0.97, 0.26), (0.98, 0.5)], [(0.05, 0.66), (0.08, 0.8), (0.2, 0.84), (0.22, 0.97), (0.5, 0.96), (0.72, 0.97), (0.78, 0.83), (0.93, 0.8)]],
    'G': [spiral(2.35, 0.03, 0.49, 1.2, sy=1.02)],
    'W': [[(0.1, 0.06), (0.14, 0.5), (0.24, 0.9), (0.34, 0.93), (0.4, 0.75), (0.46, 0.42), (0.56, 0.5), (0.66, 0.76), (0.78, 0.86), (0.88, 0.7), (0.9, 0.08)], [(0.1, 0.06), (0.45, 0.02), (0.9, 0.08)], [(0.28, 0.24), (0.3, 0.5), (0.36, 0.3), (0.5, 0.16), (0.64, 0.28), (0.74, 0.5), (0.74, 0.22)]],
    'V': [[(0.02, 0.1), (0.14, 0.05), (0.26, 0.14), (0.16, 0.36), (0.14, 0.62), (0.26, 0.86), (0.44, 0.86), (0.54, 0.62), (0.55, 0.3)], [(0.26, 0.14), (0.36, 0.3), (0.34, 0.6)], [(0.55, 0.3), (0.64, 0.1), (0.8, 0.14), (0.84, 0.4), (0.78, 0.7), (0.84, 0.9), (0.97, 0.78), (0.98, 0.3)], [(0.68, 0.34), (0.68, 0.72)]],
    'F': [[(0.38, 0.08), (0.62, 0.05), (0.84, 0.18), (0.95, 0.44), (0.97, 0.94)], [(0.02, 0.4), (0.16, 0.3), (0.46, 0.3), (0.68, 0.38), (0.78, 0.6), (0.79, 0.95)], [(0.04, 0.72), (0.2, 0.54), (0.42, 0.53), (0.56, 0.68), (0.58, 0.95)], [(0.18, 0.94), (0.27, 0.77), (0.38, 0.94)], [(0.04, 0.1), (0.18, 0.05)]],
    'S': [[(0.26, 0.62), (0.26, 0.32), (0.46, 0.1), (0.76, 0.07), (0.96, 0.22)], [(0.5, 0.64), (0.5, 0.43), (0.68, 0.34), (0.95, 0.42)], [(0.02, 0.28), (0.15, 0.08)], [(0.04, 0.94), (0.26, 0.93), (0.46, 0.8), (0.5, 0.64)], [(0.7, 0.97), (0.71, 0.7), (0.95, 0.62)], [(0.04, 0.74), (0.26, 0.62)]],
    'N': [[(0.06, 0.24), (0.18, 0.1), (0.29, 0.28), (0.42, 0.32), (0.52, 0.14), (0.76, 0.12), (0.82, 0.42), (0.69, 0.56), (0.69, 0.95)], [(0.16, 0.94), (0.19, 0.7), (0.36, 0.58), (0.49, 0.7), (0.44, 0.94)], [(0.06, 0.56), (0.24, 0.48), (0.46, 0.48), (0.58, 0.34)], [(0.92, 0.06), (0.95, 0.5), (0.9, 0.94)]],
    'A': [[(0.12, 0.96), (0.14, 0.6), (0.34, 0.34), (0.38, 0.06)], [(0.36, 0.96), (0.38, 0.72), (0.58, 0.46), (0.62, 0.06)], [(0.6, 0.96), (0.62, 0.8), (0.82, 0.56), (0.88, 0.2)], [(0.06, 0.34), (0.16, 0.08)], [(0.86, 0.96), (0.94, 0.78)]],
}
order = [[0, 'F', 0, 'S'], ['W', 0, 'V', 0], [0, 'C', 0, 'A'], ['G', 0, 'N', 0]]


def smooth(p, k=8):
    """A brush rounds the corners."""
    p = np.float32(p)
    if len(p) < 3:
        return p
    for _ in range(2):
        q = [p[0]]
        for a, b in zip(p[:-1], p[1:]):
            q += [a * 0.78 + b * 0.22, a * 0.22 + b * 0.78]
        p = np.float32([*q, p[-1]])
    return p


def check(n=640):
    N = n * K
    c = N / 4
    ink = np.zeros((N, N), np.uint8)  # dark
    mid = np.zeros((N, N), np.uint8)
    heart = np.zeros((N, N), np.uint8)
    line = np.zeros((N, N), np.uint8)  # fine crossing threads
    ink[:] = 255

    def rect(m, x, y, w, h, v):
        cv2.rectangle(m, (round(x * c), round(y * c)), (round((x + w) * c), round((y + h) * c)), v, -1)

    for j in range(4):
        for i in range(4):
            # Bands are broad and narrow by turns.
            l, r = (0.135, 0.07) if i % 2 == 0 else (0.07, 0.135)
            t, b = (0.135, 0.07) if j % 2 == 0 else (0.07, 0.135)
            x, y, w, h = i + l, j + t, 1 - l - r, 1 - t - b
            rect(ink, x, y, w, h, 0)
            # A dark thread runs just inside each side, right across the frame.
            for q in (0.11, 0.89):
                rect(line, x + q * w - 0.022, y, 0.044, h, 255)
                rect(line, x, y + q * h - 0.022, w, 0.044, 255)
            if not order[j][i]:
                rect(mid, x + 0.225 * w, y + 0.225 * h, 0.55 * w, 0.55 * h, 255)
                rect(heart, x + 0.34 * w, y + 0.34 * h, 0.32 * w, 0.32 * h, 255)
                rect(line, x + 0.19 * w, y + 0.19 * h, 0.62 * w, 0.62 * h, 0)
            else:
                for path in signs[order[j][i]]:
                    p = smooth([(x + w * (0.18 + 0.64 * u), y + h * (0.18 + 0.64 * v)) for u, v in path])
                    cv2.polylines(ink, [np.int32(p * c * 16)], False, 255, round(0.058 * c), cv2.LINE_AA, 4)
    # Blocks never meet exactly: the edge wanders by a thread.
    dx, dy = (noise(n, n, 5, wrap=True) * 0.3 for _ in range(2))
    yy, xx = np.mgrid[:n, :n].astype(np.float32)

    def print_(m, soft=0.55):
        m = small(m, n, n).astype(np.float32) / 255
        m = np.pad(m, 8, mode='wrap')
        m = cv2.GaussianBlur(m, (0, 0), soft)
        return cv2.remap(m, xx + dx.astype(np.float32) + 8, yy + dy.astype(np.float32) + 8, cv2.INTER_LINEAR)[..., None]

    im = rgb(232, 225, 208) * (1 + 0.012 * noise(n, n, 14, wrap=True))[..., None]
    im = im + (rgb(134, 108, 88) - im) * print_(mid) * 0.95
    im = im + (rgb(82, 62, 54) - im) * print_(heart, 7) * 0.95
    im = im + (rgb(58, 46, 50) - im) * print_(line) * 0.86
    dark = rgb(43, 37, 46) * (1 + 0.06 * noise(n, n, 1.1, wrap=True) + 0.05 * noise(n, n, 9, wrap=True))[..., None]
    a = print_(ink)
    return weave(im * (1 - a) + dark * a)


place('check', check(), 0, 0, 8)

# ---- The flowered print -------------------------------------------------------------
# One repeat is 130 x 161 pixels of the plate, or 0.32 x 0.40 m. Its outlines are
# traced from the flat gown by dumas_trace.py, at eight tones from the ground up.
trace = json.loads((Path(__file__).with_name('dumas_trace.json')).read_text())
W0, H0 = trace['size']


def drawn(polygons, w, h, k=3):
    """Outlines of the trace as a wrapped mask, holes left open."""
    m = np.zeros((h * k, w * k), np.uint8)
    s = np.float32([w / W0, h / H0]) * k
    for dx in (-1, 0, 1):
        for dy in (-1, 0, 1):
            layer = [np.int32((np.float32(p) + (dx * W0, dy * H0)) * s * 16) for p in polygons]
            each = np.zeros_like(m)
            cv2.fillPoly(each, layer, 255, cv2.LINE_AA, 4)
            m = np.maximum(m, each)
    return small(m, w, h).astype(np.float32) / 255


def floral(ground, halo, leaf, flower, w=560, h=694):
    """Print the tones one over another, foliage and flowers each in their own inks."""
    soft = lambda a, s: cv2.GaussianBlur(np.pad(a, 24, mode='wrap'), (0, 0), s)[24:-24, 24:-24]
    bloom = np.clip(soft(drawn(trace['flowers'], w, h), 5) * 1.5 - 0.1, 0, 1)[..., None]
    masks = [drawn(t, w, h) for t in trace['tones']]
    im = np.ones((h, w, 3), np.float32) * rgb(*ground)
    # On pale cloth the same bunches lie on dark leaves: what is dark between the petals
    # of the gown is foliage here, and it frays out into the open ground.
    if halo:
        near = 0.95 * soft(masks[2], 13) + 0.6 * soft(masks[1], 4) + 0.12 * noise(h, w, 5, wrap=True) + 0.12 * noise(h, w, 14, wrap=True)
        for ink, edge, amount in halo:
            im += (rgb(*ink) - im) * np.clip((near - edge) * 7, 0, 1)[..., None] * amount
        # Petals and leaves shade off softly, as a block print of many tones does.
        tone = sum(soft(m, 1.9) for m in masks)
        tone += 0.7 * (tone - soft(tone, 6))
        shade = lambda inks: np.stack([np.interp(tone, np.linspace(2.2, len(masks), len(inks)), c) for c in zip(*inks)], -1)
        ink = shade(leaf) * (1 - bloom) + shade(flower) * bloom
        im += (ink - im) * np.clip((tone - 1.5) / 1.6, 0, 1)[..., None]
        masks = []
    steps = np.linspace(0, len(leaf) - 1, len(masks))
    between = lambda inks, t: tuple(np.interp(t, range(len(inks)), c) for c in zip(*inks))
    for m, t in zip(masks, steps):
        a, b = between(leaf, t), between(flower, t)
        ink = rgb(*a) * (1 - bloom) + rgb(*b) * bloom
        im += (ink - im) * soft(m, 0.45)[..., None]
    im *= (1 + 0.035 * noise(h, w, 1.3, wrap=True) + 0.02 * noise(h, w, 12, wrap=True))[..., None]
    return weave(im)


# Aubergine ground with pale flowers; the same on cream; and on a greyed sage.
place('night', floral((44, 36, 41), None, [(52, 48, 48), (66, 68, 58), (88, 94, 74), (116, 120, 94), (150, 148, 118), (186, 178, 148)], [(62, 44, 50), (98, 64, 68), (136, 92, 88), (174, 130, 116), (204, 172, 150), (228, 212, 190)]), 672, 0, 8)
place('cream', floral((226, 217, 196), [((168, 166, 138), 0.3, 0.6), ((118, 122, 94), 0.46, 0.8), ((84, 91, 68), 0.68, 0.7)], [(94, 101, 77), (124, 129, 100), (160, 161, 130)], [(164, 116, 108), (206, 164, 149), (236, 218, 200)]), 1264, 0, 8)
place('sage', floral((196, 188, 163), [((140, 138, 112), 0.3, 0.6), ((108, 110, 86), 0.48, 0.75), ((78, 83, 62), 0.72, 0.65)], [(74, 79, 60), (96, 100, 77), (124, 125, 100)], [(134, 98, 89), (172, 140, 125), (226, 211, 192)]), 0, 712, 8)

# ---- A small dappled print, on the stand by the river side ---------------------------
n = 320
dots = np.zeros((n * K, n * K), np.uint8)
for _ in range(1500):
    p = rng.uniform(0, n, 2)
    a, s = rng.uniform(0, pi), rng.uniform(1.6, 3.4)
    q = np.float32([[cos(a + t) * s * (1 + 0.4 * sin(3 * t + p[0])), sin(a + t) * s * 0.62] for t in np.linspace(0, 2 * pi, 12, endpoint=False)])
    for dx in (-n, 0, n):
        for dy in (-n, 0, n):
            cv2.fillPoly(dots, [np.int32((q + p + (dx, dy)) * K * 8)], 255, cv2.LINE_AA, 3)
a = small(dots, n, n)[..., None].astype(np.float32) / 255
place('dapple', weave(rgb(52, 41, 38) * (1 - a) + rgb(164, 138, 104) * a), 600, 712, 8)

# Dark stuff for the skirt inside and the table, with pale brushed marks.
h, w = 320, 420
m = np.zeros((h * K, w * K), np.uint8)
for x, y, l, s in ((60, 60, 90, 9), (92, 90, 60, 6), (150, 180, 70, 6), (212, 40, 120, 10), (236, 100, 50, 7), (300, 200, 80, 7), (344, 70, 100, 8), (372, 150, 60, 5), (24, 210, 80, 5), (186, 250, 50, 4), (268, 262, 44, 5)):
    p = [(x + 4 * sin(0.07 * i + x) + (s * (1 - i / l) ** 0.6) * e, y + i) for e in (-1, 1) for i in (range(0, l, 3) if e < 0 else range(l - 1, -1, -3))]
    cv2.fillPoly(m, [np.int32(np.float32(p) * K * 8)], 255, cv2.LINE_AA, 3)
a = (small(m, w, h).astype(np.float32) / 255 * np.clip(0.1 + 0.08 * noise(h, w, 1.2, 8), 0, 1))[..., None]
place('table', weave(rgb(46, 39, 41) * (1 + 0.05 * noise(h, w, 2, 12))[..., None] * (1 - a) + rgb(190, 170, 140) * a, False), 948, 712)

# ---- The folding picture card ---------------------------------------------------------
# Ladies and gentlemen in printed gowns about a parasol, on pale paper. Both windows
# hold the same card. Each figure: x, head, foot, width, tone.
w, h = 520, 224
k = 4
im = np.zeros((h * k, w * k, 3), np.uint8)
im[:] = (233, 224, 200)
P = lambda q: np.int32(np.float32(q) * k * 8)
poly = lambda q, c: cv2.fillPoly(im, [P(q)], c, cv2.LINE_AA, 3)
poly([(8, 8), (30, 8), (44, 60), (36, 140), (44, 200), (8, 214)], (150, 140, 120))
poly([(466, 8), (512, 8), (512, 200), (474, 176), (458, 90)], (112, 104, 92))
poly([(440, 164), (512, 206), (512, 216), (420, 216)], (188, 178, 154))
for x in np.linspace(14, 500, 40):
    cv2.line(im, tuple(P((x, 206 + 5 * sin(x))) ), tuple(P((x + 7, 203 + 5 * sin(x)))), (150, 138, 112), 5, cv2.LINE_AA, 3)
canopy = [(136, 56), (146, 36), (166, 20), (200, 11), (240, 9), (280, 14), (304, 26), (312, 44)] + [(312 - 11 * i, 48 + (6 if i % 2 else 0) + 6 * sin(pi * i / 16)) for i in range(1, 16)]
poly(canopy, (142, 84, 70))
for i in range(15):
    cv2.line(im, tuple(P((226, 10))), tuple(P((142 + 12 * i, 52 + 5 * sin(pi * i / 14)))), (106, 58, 50), 5, cv2.LINE_AA, 3)
cv2.line(im, tuple(P((228, 50))), tuple(P((228, 172))), (92, 70, 58), 9, cv2.LINE_AA, 3)
tones = [(118, 92, 84), (158, 124, 104), (88, 84, 92), (176, 140, 116), (128, 112, 84), (104, 72, 70)]
people = [(18, 76, 190, 16, 0), (40, 70, 186, 14, 4), (66, 60, 176, 24, 0), (94, 62, 168, 22, 1), (178, 66, 178, 26, 3), (262, 82, 196, 21, 5), (284, 74, 180, 20, 1), (306, 68, 184, 22, 4), (331, 48, 186, 24, 2), (351, 50, 182, 20, 0), (410, 60, 166, 25, 3), (440, 64, 176, 20, 1), (472, 60, 180, 21, 4), (495, 70, 186, 18, 1)]
for x, top, foot, b, t in people:
    c = tones[t]
    poly([(x - b * 0.32, top + 13), (x + b * 0.34, top + 13), (x + b * 0.5, top + 42), (x + b * 0.36, top + 66), (x + b * 0.5, foot), (x - b * 0.5, foot + 1), (x - b * 0.33, top + 66), (x - b * 0.52, top + 44)], c)
    for i in range(16):
        q = (x + rng.uniform(-0.34, 0.34) * b, rng.uniform(top + 18, foot - 4))
        cv2.circle(im, tuple(P(q)), int(rng.uniform(1.1, 2.4) * k * 8), tuple(int(v) for v in np.clip(np.float32(c) * (1.45 if i % 2 else 0.6), 0, 250)), -1, cv2.LINE_AA, 3)
    cv2.ellipse(im, tuple(P((x, top + 6))), (int(4.6 * k * 8), int(6 * k * 8)), 0, 0, 360, (214, 178, 148), -1, cv2.LINE_AA, 3)
    cv2.ellipse(im, tuple(P((x, top + 2))), (int(6 * k * 8), int(4.8 * k * 8)), 0, 0, 360, (48, 36, 38), -1, cv2.LINE_AA, 3)
# Two who sit on the ground, a child and a kneeling servant.
poly([(126, 146), (140, 140), (152, 160), (190, 192), (178, 206), (140, 196), (120, 172)], (150, 116, 92))
poly([(238, 192), (256, 188), (264, 210), (232, 212)], (132, 98, 86))
poly([(382, 150), (408, 146), (420, 166), (408, 188), (384, 186)], (138, 116, 100))
for x, y in ((132, 134), (246, 178), (392, 140), (406, 178), (112, 158)):
    cv2.circle(im, tuple(P((x, y))), 6 * k * 8, (50, 38, 40), -1, cv2.LINE_AA, 3)
im = small(im, w, h).astype(np.float32)
im[:7] = im[-7:] = im[:, :7] = im[:, -7:] = (240, 234, 216)
place('card', im * (1 + 0.012 * noise(h, w, 1.2))[..., None], 948, 1040)

# ---- Small things ----------------------------------------------------------------------
# Beaten metal strip of the letters: each blow turns a facet to or from the sky.
w, h = 1000, 24
t = np.zeros((h, w), np.float32)
x = 0
while x < w:
    d = int(rng.uniform(8, 24))
    # A blow rarely falls square across the strip, or covers all of it.
    near, far = rng.uniform(-1.5, 1.5, 2)
    tone, rest = rng.choice([0.05, 0.3, 0.45, 0.6, 0.75, 0.9, 1.0], size=2)
    edge = h * rng.uniform(0.3, 1.4)
    for k in range(h):
        a = int(x + near + (far - near) * k / h)
        t[k, max(0, a) : max(0, a + d + 4)] = tone if k < edge else rest
    x += d
t = cv2.GaussianBlur(t, (0, 0), 3, sigmaY=2.5)
# Blotches of tarnish break the bands up.
t = np.clip(0.4 * t + 0.42 + 0.15 * noise(h, w, 4, 3) + 0.08 * noise(h, w, 1.6), 0.05, 1)
im = rgb(222, 222, 212) * (0.4 + 0.56 * t)[..., None] * (1 + 0.05 * noise(h, w, 3))[..., None]
place('strip', im, 600, 1480)

im = rgb(148, 132, 110) * (1 + 0.05 * noise(60, 400, 40, 0.8) + 0.02 * noise(60, 400, 3, 0.5))[..., None]
place('lath', im, 948, 1330)
place('card back', rgb(232, 225, 206) * (1 + 0.012 * noise(60, 200, 5))[..., None], 1370, 1330)
place('black', rgb(38, 33, 32) * (1 + 0.05 * noise(60, 200, 6))[..., None], 1590, 1330)
im = rgb(196, 182, 158) * (1 + 0.05 * noise(120, 320, 30, 1.2) + 0.04 * noise(120, 320, 3, 0.8))[..., None]
row = np.mgrid[:120, :320][0]
place('rug', weave(im * np.where(row % 12 < 3, 0.5, np.where(row % 12 == 7, 0.75, 1.0))[..., None], False), 1500, 1040)
im = rgb(188, 176, 152) * (1 + 0.05 * noise(130, 400, 60, 8) + 0.03 * noise(130, 400, 3))[..., None]
place('canvas', weave(im, False), 1500, 1180)


# The designer signs the kick plate, in thin white capitals.
def signature(w=560, h=44):
    from PIL import ImageDraw, ImageFont

    k = 4
    im = Image.new('L', (w * k, h * k), 0)
    d = ImageDraw.Draw(im)
    font = lambda s: ImageFont.truetype(str(next(Path('/usr/share/fonts').rglob('DejaVuSans.ttf'))), s * k)
    x = 10 * k
    for text, size, up in (('RENÉ-HERBST ', 30, 0), ('D', 30, 0), ('ec', 22, 0), ('r ', 15, 13), ('A', 30, 0), ('rc', 22, 0), ('te', 15, 13)):
        f = font(size)
        d.text((x, (h - 8 - up) * k), text, 255, f, anchor='ls')
        x += d.textlength(text, f)
    return np.asarray(im.crop((0, 0, int(x) + 10 * k, h * k)).resize((w, h), Image.LANCZOS)).astype(np.float32)[..., None] / 255


a = signature()
place('signature', rgb(38, 32, 31) * (1 - a) + rgb(226, 218, 200) * a, 948, 1400)

Image.fromarray(atlas).save(root / 'src/dumas.webp', quality=92, method=6)
table = {k: [round(v / d, 6) for v, d in zip(r, (S, H, S, H))] for k, r in rects.items()}
(root / 'tools/storefront/dumas.json').write_text(json.dumps(table, indent=1) + '\n')
