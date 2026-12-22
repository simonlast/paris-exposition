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
                    cv2.polylines(ink, [np.int32(p * c * 16)], False, 255, round(0.07 * c), cv2.LINE_AA, 4)
    # Blocks never meet exactly: the edge wanders by a thread.
    dx, dy = (noise(n, n, 5, wrap=True) * 0.3 for _ in range(2))
    yy, xx = np.mgrid[:n, :n].astype(np.float32)

    def print_(m, soft=0.55):
        m = small(m, n, n).astype(np.float32) / 255
        m = np.pad(m, 8, mode='wrap')
        m = cv2.GaussianBlur(m, (0, 0), soft)
        return cv2.remap(m, xx + dx.astype(np.float32) + 8, yy + dy.astype(np.float32) + 8, cv2.INTER_LINEAR)[..., None]

    im = rgb(232, 225, 208) * (1 + 0.012 * noise(n, n, 14, wrap=True))[..., None]
    im = im + (rgb(112, 70, 54) - im) * print_(mid) * 0.95
    im = im + (rgb(50, 36, 38) - im) * print_(heart, 5) * 0.95
    im = im + (rgb(58, 46, 50) - im) * print_(line) * 0.86
    dark = rgb(43, 37, 46) * (1 + 0.06 * noise(n, n, 1.1, wrap=True) + 0.05 * noise(n, n, 9, wrap=True))[..., None]
    a = print_(ink)
    return weave(im * (1 - a) + dark * a)


place('check', check(), 0, 0, 8)

# ---- The flowered print -------------------------------------------------------------
# One repeat is 134 x 161 pixels of the plate, or 0.33 x 0.40 m. Kind, middle and
# size of each motif in those pixels, from (1560, 960).
flowers = [
    ('mop', 9.5, 112, 14.5, 0),
    ('mop', 78, 86, 11, 0.3),
    ('daisy', 82, 28, 13.5, 0),
    ('peony', 32, 6.5, 10, 0.2),
    ('rose', 85, 157, 9.5, 2.2),
    ('rose', 38, 75, 9.5, 0.3),
    ('rose', 53, 71, 8.5, 1.4),
    ('rose', 127, 50, 8, 3.9),
    ('rose', 105, 145, 8.5, 2.6),
    ('rose', 47, 127, 7.5, 0.7),
    ('rose', 30, 98, 7, 1.9),
    ('rose', 44, 145, 6.5, 5.0),
    ('tulip', 109, 8, 8, 0),
    ('arc', 20, 157, 7.5, 0),
    ('mop', 7, 9, 7.8, 0.1),
    ('drops', 9, 22, 6, 0),
    ('rose', 17, 74, 5.2, 0.8),
    ('rose', 45, 100, 5.5, 2.9),
    ('daisy', 85, 46, 6, 0.5),
    ('rose', 108, 36, 4.6, 0.4),
    ('mop', 115, 51, 6.5, 0),
    ('rose', 103, 69, 5.6, 3.2),
    ('rose', 114, 75, 4.8, 1.2),
    ('rose', 131, 133, 5.5, 4.4),
    ('rose', 90, 40, 4, 0),
    ('bells', 53, 23, 9, 0),
    ('bells', 105, 120, 7, 0.6),
    ('tails', 72, 128, 14, 0),
    ('tails', 118, 4, 7, 0.2),
    ('fern', 24, 137, 9, 0.4),
    ('fern', 62, 52, 9, 1.2),
    ('fern', 97, 92, 9, 2.6),
    ('fern', 118, 98, 8, 3.8),
    ('fern', 18, 50, 9, 5.1),
    ('fern', 42, 47, 8, 3.0),
    ('fern', 126, 22, 7, 0.9),
    ('fern', 60, 104, 8, 4.4),
    ('fern', 92, 112, 7, 5.6),
    ('fern', 12, 88, 6, 2.0),
    ('fern', 60, 4, 8, 4.9),
]


def blossom(kind, x, y, r, a, out):
    """Yield (layer tone, polygon). Tones: 0 deep, 1 shade, 2 petal, 3 light, 4 leaf, 5 leaf light."""

    def petal(cx, cy, d, long, wide, tone, bend=0.0, tip=0.35):
        pts = []
        for t in np.linspace(0, 2 * pi, 22, endpoint=False):
            u, v = cos(t), sin(t)
            u2 = u * long
            v2 = v * wide * (1 - tip * u) + bend * long * u * u
            pts.append((cx + u2 * cos(d) - v2 * sin(d), cy + u2 * sin(d) + v2 * cos(d)))
        out.append((tone, pts))

    if kind in ('rose', 'peony'):
        # Leaves behind, then petals from the rim to a dark heart off the middle.
        for k in range(4 if r > 6 else 2):
            d = a + 0.9 + k * 1.9
            petal(x + cos(d) * r * 1.12, y + sin(d) * r * 1.12, d, r * 0.55, r * 0.24, 4)
            petal(x + cos(d) * r * 1.16, y + sin(d) * r * 1.16, d + 0.1, r * 0.42, r * 0.07, 5)
        n = 7 if kind == 'rose' else 9
        for k in range(n):
            d = a + 2 * pi * k / n + 0.15 * sin(3 * k + r)
            q = r * (0.6 + 0.07 * sin(5 * k + a))
            petal(x + cos(d) * q, y + sin(d) * q, d + pi / 2, r * 0.5, r * 0.38, 1)
            petal(x + cos(d) * q * 1.06, y + sin(d) * q * 1.06, d + pi / 2, r * 0.44, r * 0.29, 2)
            petal(x + cos(d) * q * 1.3, y + sin(d) * q * 1.3, d + pi / 2, r * 0.36, r * 0.11, 3, 0.12)
        hx, hy = x + cos(a) * r * 0.16, y + sin(a) * r * 0.16
        if kind == 'peony':
            petal(hx, hy, a, r * 0.42, r * 0.36, 0)
            for k in range(6):
                d = a + k * 1.05
                petal(hx + cos(d) * r * 0.24, hy + sin(d) * r * 0.24, d + 1.3, r * 0.2, r * 0.09, 2 if k % 2 else 3)
        else:
            petal(hx, hy, a, r * 0.52, r * 0.46, 1)
            petal(hx + r * 0.1 * cos(a + 2.2), hy + r * 0.1 * sin(a + 2.2), a + 0.4, r * 0.43, r * 0.36, 2)
            petal(hx - r * 0.2 * cos(a), hy - r * 0.2 * sin(a), a + pi / 2, r * 0.36, r * 0.14, 3, 0.25)
            petal(hx, hy, a + 0.8, r * 0.22, r * 0.17, 0)
            petal(hx + r * 0.12 * cos(a), hy + r * 0.12 * sin(a), a + pi / 2, r * 0.17, r * 0.05, 3, -0.3)
    elif kind == 'mop':
        # A round head of many small four-petalled flowers.
        for k in range(5 if r > 9 else 2):
            d = a + 0.5 + k * 1.31
            petal(x + cos(d) * r * 1.05, y + sin(d) * r * 1.05, d, r * 0.5, r * 0.2, 4)
        petal(x, y, 0, r * 0.94, r * 0.8, 1, tip=0)
        n = int(5 + r * 1.9)
        for k in range(n):
            q = r * 0.92 * ((k + 0.4) / n) ** 0.5
            d = a + k * 2.39996
            fx, fy, s = x + cos(d) * q, y + sin(d) * q * 0.86, r * 0.17 + 0.55
            for e in range(4):
                g = k * 0.7 + e * pi / 2
                petal(fx + cos(g) * s * 0.55, fy + sin(g) * s * 0.55, g, s * 0.55, s * 0.4, 3 if (k + e) % 5 else 2, tip=-0.3)
            petal(fx, fy, 0, s * 0.17, s * 0.17, 0, tip=0)
    elif kind == 'daisy':
        for ring, (q, m, tone) in enumerate(((0.72, 17, 2), (0.6, 15, 3), (0.36, 11, 2), (0.24, 8, 3))):
            for k in range(m):
                d = a + 2 * pi * (k + ring * 0.5) / m
                j = q * (1 + 0.13 * sin(7 * k + ring))
                petal(x + cos(d) * r * j, y + sin(d) * r * j, d, r * 0.31, r * 0.085, 1, tip=-0.4)
                petal(x + cos(d) * r * (j + 0.02), y + sin(d) * r * (j + 0.02), d, r * 0.29, r * 0.062, tone, tip=-0.4)
        petal(x, y, 0, r * 0.12, r * 0.12, 0, tip=0)
    elif kind == 'tulip':
        for k in (-1, 1, 0):
            petal(x + k * r * 0.42, y - r * 0.1, pi / 2 + k * 0.28, r * 0.72, r * 0.36, 2 if k else 3)
            petal(x + k * r * 0.42, y - r * 0.1, pi / 2 + k * 0.28, r * 0.55, r * 0.06, 1)
        for k in range(3):
            petal(x, y + r * (0.95 + 0.42 * k), 0.12, r * (0.62 - 0.1 * k), r * 0.12, 5 if k % 2 else 4, -0.2)
    elif kind == 'arc':
        # A spray that bends over, buds along its back.
        for k in range(9):
            d = pi * (1.02 + k * 0.12)
            fx, fy = x + cos(d) * r, y + sin(d) * r * 0.9
            petal(fx, fy, d + pi / 2, r * 0.2, r * 0.17, 3 if k % 2 else 2)
        petal(x, y + r * 0.1, 0.2, r * 0.5, r * 0.16, 4)
    elif kind == 'drops':
        for k in (-1, 0, 1):
            petal(x + k * r * 0.45, y + r * 0.3, pi / 2 - k * 0.35, r * 0.75, r * 0.2, 3 if k else 2)
    elif kind == 'bells':
        petal(x - r * 0.1, y - r * 0.2, 0.9, r * 1.1, r * 0.05, 4)
        for k, (u, v, s) in enumerate(((-0.35, -0.75, 0.3), (-0.1, -0.35, 0.36), (0.25, 0.1, 0.46), (0.02, 0.72, 0.24), (0.5, 0.78, 0.26))):
            petal(x + u * r, y + v * r, a + 0.6 + 0.4 * k, r * s, r * s * 0.68, 3)
            petal(x + u * r + r * 0.06, y + v * r + r * 0.04, a + 0.6 + 0.4 * k, r * s * 0.4, r * s * 0.1, 1)
    elif kind == 'tails':
        # Hanging tassels of love-lies-bleeding.
        for k in range(6):
            lean, length = -0.75 + 0.32 * k, 1.9 + 0.5 * sin(2.3 * k)
            for i in range(17):
                t = i / 16
                fx = x + r * (lean * (1 - (1 - t) ** 2.2) + 0.5 - 0.3 * k * 0.2)
                fy = y - r * 0.2 + r * length * (t**1.5 - 0.35 * sin(pi * min(1, t * 1.6)) * 0.5)
                s = r * (0.075 - 0.03 * t)
                petal(fx, fy, pi / 2, s * 1.35, s, 3 if (i + k) % 3 else 2, tip=0)
                if i % 3 == 1:
                    petal(fx + s, fy, pi / 2, s * 0.8, s * 0.3, 0, tip=0)
        petal(x + r * 0.5, y - r * 0.35, -0.4, r * 0.5, r * 0.16, 4)
    elif kind == 'fern':
        n = 5
        for i in range(n):
            t = i / (n - 1)
            d = a + 0.7 * t
            fx, fy = x + cos(d) * r * (1.8 * t - 0.9), y + sin(d) * r * (1.8 * t - 0.9)
            for e in (-1, 1):
                g = d + e * 0.95
                s = r * (0.5 - 0.26 * t)
                petal(fx + cos(g) * s * 0.9, fy + sin(g) * s * 0.9, g, s * 0.8, s * 0.26, 4 if (i + e) % 3 else 5)
        petal(x + cos(a + 1) * r, y + sin(a + 1) * r, 0, r * 0.14, r * 0.13, 3, tip=0)
        petal(x + cos(a - 0.4) * r * 1.2, y + sin(a - 0.4) * r * 1.2, 0, r * 0.12, r * 0.11, 2, tip=0)


W0, H0 = 134, 161
shapes = []
# Foliage washed in behind everything: broad veined leaves about each flower and
# little sprays in the gaps, fainter than the flowers.
for i, (kind, x, y, r, a) in enumerate(flowers):
    if kind in ('fern', 'drops', 'bells', 'tails'):
        continue
    for k in range(7 if r > 7 else 4):
        d = a * 1.7 + i + k * 2 * pi / (7 if r > 7 else 4) + 0.35 * sin(3 * k + i)
        q, l = r * (1.12 + 0.16 * sin(5 * k + i)), r * (0.5 + 0.17 * sin(2 * k + i)) + 1.6
        cx, cy = x + cos(d) * q, y + sin(d) * q
        g = d + 0.5 * sin(k + i)
        shapes.append((6, [(cx + cos(g) * l * cos(t) - sin(g) * l * 0.42 * sin(t) * (1 - 0.35 * cos(t)), cy + sin(g) * l * cos(t) + cos(g) * l * 0.42 * sin(t) * (1 - 0.35 * cos(t))) for t in np.linspace(0, 2 * pi, 20, endpoint=False)]))
        for e in (-1, 0, 1):
            h = g + 0.35 * e
            ax, ay = cx - cos(g) * l * 0.7 * (e == 0), cy - sin(g) * l * 0.7 * (e == 0)
            shapes.append((7, [(ax + cos(h) * l * (0.75 if e else 1.4) * c - sin(h) * l * w, ay + sin(h) * l * (0.75 if e else 1.4) * c + cos(h) * l * w) for c, w in ((0, 0.035), (1, 0.012), (1, -0.012), (0, -0.035))]))
spot = np.random.default_rng(7)
# Large leafy sprays: a stem with pointed, toothed leaves that hang from it.
for i in range(30):
    x, y, a = spot.uniform(0, W0), spot.uniform(0, H0), spot.uniform(0, 2 * pi)
    l = spot.uniform(9, 15)
    for k in range(int(spot.integers(5, 9))):
        t = k / 7
        g = a + (1 if k % 2 else -1) * (0.5 + 0.35 * t) + 0.3 * sin(5 * k + i)
        cx, cy = x + cos(a + 0.5 * t) * l * t, y + sin(a + 0.5 * t) * l * t
        m = l * (0.55 - 0.2 * t) * spot.uniform(0.8, 1.2)
        edge = []
        for e in (1, -1):
            for q in range(8) if e > 0 else range(8, -1, -1):
                u = q / 8
                wide = 0.3 * m * sin(pi * u**0.7) ** 0.8 * (1 if q % 2 else 0.74)
                edge.append((cx + cos(g) * m * u - sin(g) * wide * e, cy + sin(g) * m * u + cos(g) * wide * e))
        shapes.append((7 if (i + k) % 3 else 4, edge))
        shapes.append((6, [(cx + cos(g) * m * u - sin(g) * v, cy + sin(g) * m * u + cos(g) * v) for u, v in ((0.05, 0.22), (0.85, 0.05), (0.85, -0.05), (0.05, -0.22))]))
taken = [(f[1], f[2], f[3]) for f in flowers if f[0] != 'fern']
sprigs = 0
while sprigs < 90:
    x, y = spot.uniform(0, W0), spot.uniform(0, H0)
    if any(((x - u + W0 / 2) % W0 - W0 / 2) ** 2 + ((y - v + H0 / 2) % H0 - H0 / 2) ** 2 < (r + 2.2) ** 2 for u, v, r in taken):
        continue
    taken.append((x, y, 1.6))
    sprigs += 1
    a, m = spot.uniform(0, 2 * pi), int(spot.integers(3, 7))
    for i in range(m):
        d = a + (i - m / 2) * 0.55
        l = spot.uniform(1.5, 2.9)
        cx, cy = x + cos(d) * l * 1.2, y + sin(d) * l * 1.2
        shapes.append((int(spot.choice([6, 7, 4, 1, 2])), [(cx + cos(d) * l * cos(t) - sin(d) * l * 0.34 * sin(t), cy + sin(d) * l * cos(t) + cos(d) * l * 0.34 * sin(t)) for t in np.linspace(0, 2 * pi, 12, endpoint=False)]))
for kind, x, y, r, a in sorted(flowers, key=lambda f: f[0] not in ('fern', 'tails')):
    blossom(kind, x, y, r * (1.0 if kind in ('fern', 'tails', 'bells') else 0.98), a, shapes)


def floral(palettes, ground, w=560, h=673, shadow=None):
    k = 3
    im = np.zeros((h * k, w * k, 3), np.uint8)
    im[:] = ground
    s = np.float32([w / W0, h / H0]) * k
    owner = 0
    last = None
    for tone, pts in shapes:
        colour = palettes[tone]
        p = np.float32(pts) * s
        lo, hi = p.min(0), p.max(0)
        for dx in (-1, 0, 1):
            for dy in (-1, 0, 1):
                move = np.float32([dx * w * k, dy * h * k])
                if (hi + move < 0).any() or (lo + move > (w * k, h * k)).any():
                    continue
                cv2.fillPoly(im, [np.int32((p + move) * 8)], colour, cv2.LINE_AA, 3)
    im = small(im, w, h).astype(np.float32)
    im *= (1 + 0.035 * noise(h, w, 1.3, wrap=True) + 0.02 * noise(h, w, 12, wrap=True))[..., None]
    return weave(cv2.GaussianBlur(np.pad(im, ((4, 4), (4, 4), (0, 0)), mode='wrap'), (0, 0), 0.5)[4:-4, 4:-4])


# Aubergine ground with pale flowers; the same on cream; and on a greyed sage.
night = [(52, 26, 34), (124, 74, 78), (172, 132, 122), (222, 204, 184), (72, 80, 66), (118, 122, 96), (66, 66, 60), (92, 94, 80)]
cream = [(66, 40, 48), (112, 70, 80), (170, 120, 120), (214, 196, 184), (60, 70, 62), (100, 110, 92), (118, 124, 106), (90, 100, 86)]
sage = [(62, 46, 52), (104, 74, 80), (156, 118, 116), (206, 192, 176), (58, 64, 58), (92, 98, 84), (108, 110, 96), (82, 88, 76)]
place('night', floral(night, (36, 29, 36)), 672, 0, 8)
place('cream', floral(cream, (238, 229, 208)), 1264, 0, 8)
place('sage', floral(sage, (178, 172, 150)), 0, 700, 8)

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
place('dapple', weave(rgb(52, 41, 38) * (1 - a) + rgb(164, 138, 104) * a), 600, 700, 8)

# Dark stuff for the skirt inside and the table, with pale brushed marks.
h, w = 320, 420
m = np.zeros((h * K, w * K), np.uint8)
for x, y, l, s in ((60, 60, 90, 9), (92, 90, 60, 6), (150, 180, 70, 6), (212, 40, 120, 10), (236, 100, 50, 7), (300, 200, 80, 7), (344, 70, 100, 8), (372, 150, 60, 5), (24, 210, 80, 5), (186, 250, 50, 4), (268, 262, 44, 5)):
    p = [(x + 4 * sin(0.07 * i + x) + (s * (1 - i / l) ** 0.6) * e, y + i) for e in (-1, 1) for i in (range(0, l, 3) if e < 0 else range(l - 1, -1, -3))]
    cv2.fillPoly(m, [np.int32(np.float32(p) * K * 8)], 255, cv2.LINE_AA, 3)
a = (small(m, w, h).astype(np.float32) / 255 * np.clip(0.1 + 0.08 * noise(h, w, 1.2, 8), 0, 1))[..., None]
place('table', weave(rgb(46, 39, 41) * (1 + 0.05 * noise(h, w, 2, 12))[..., None] * (1 - a) + rgb(190, 170, 140) * a, False), 948, 700)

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
t = np.zeros(w, np.float32)
x = 0
while x < w:
    d = int(rng.uniform(9, 26))
    t[x : x + d] = rng.choice([0.3, 0.55, 0.75, 0.95, 1.0])
    x += d
t = cv2.GaussianBlur(t[None], (0, 0), 3.2)[0]
im = rgb(238, 229, 206) * (0.34 + 0.6 * t)[None, :, None] * (1 + 0.05 * noise(h, w, 2.2))[..., None]
place('strip', im, 500, 1480)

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
