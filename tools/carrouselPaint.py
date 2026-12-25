"""Painted band and sign of Poiret's Carrousel de la Vie Parisienne, on one
sheet. Every letter and wave stands where A45420S has it, read from the plate
unrolled off the drum. The plate gives 20 pixels to the metre there, so the
outlines are drawn from their measured edges and not lifted.
src/places/river/carrousel.ts holds the same table of places.

    python3 tools/carrouselPaint.py
"""
from pathlib import Path
import math

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
W, H = 4096, 640
SCALE = 224  # pixels to the metre
FINE = 3
PERIOD = 1.665  # metres from crest to crest, 28 round the drum
NAME = (0, 0, 4096, 202)  # eleven waves with the name
WAVE = (0, 210, 1492, 202)  # four waves without
SIGN = (1504, 210, 1390, 290)
FIRST = -4.3 - 3.5 * PERIOD  # left end of the lettered stretch

GROUND, OCHRE, CREAM, INK = (222, 184, 170), (176, 104, 74), (236, 222, 198), (62, 50, 62)
LINE = (150, 88, 72)

# Crests on the unrolled plate against an even spacing round the drum. The far
# side comes out stretched. The letters keep half of that, which fits the plate.
SEEN = [-9.3, -7.63, -5.97, -4.3, -2.63, -0.91, 1.0, 3.3, 5.43, 7.6]
TRUE = [-4.3 + PERIOD * k for k in range(-3, 7)]


def even(m):
    return (m + float(np.interp(m, SEEN, TRUE))) / 2


class Board:
    """A picture in metres, y up from its lower edge, drawn three times as large."""

    def __init__(self, wide, high, ground):
        self.k = SCALE * FINE
        self.high = high
        self.image = Image.new('RGB', (round(wide * self.k), round(high * self.k)), ground)
        self.draw = ImageDraw.Draw(self.image)

    def at(self, p):
        return (p[0] * self.k, (self.high - p[1]) * self.k)

    def shape(self, points, tone):
        self.draw.polygon([self.at(p) for p in points], fill=tone)

    def line(self, points, wide, tone):
        self.draw.line([self.at(p) for p in points], fill=tone, width=round(wide * self.k), joint='curve')

    def ball(self, x, y, rx, ry, tone):
        a, b = self.at((x - rx, y + ry)), self.at((x + rx, y - ry))
        self.draw.ellipse([*a, *b], fill=tone)

    def done(self, box):
        soft = self.image.resize(box[2:], Image.LANCZOS)
        return soft.filter(ImageFilter.GaussianBlur(0.6))


def wavy(board, wide, first):
    xs = np.linspace(0, wide, int(wide * 60))
    turn = np.cos(2 * math.pi * (xs + first + 4.3) / PERIOD)
    upper, lower = 0.655 + 0.125 * turn, 0.17 + 0.075 * turn
    board.shape([(0, 0.9), *zip(xs, upper + 0.05), (wide, 0.9)], OCHRE)
    board.line(list(zip(xs, upper + 0.045)), 0.05, CREAM)
    board.line(list(zip(xs, upper)), 0.028, LINE)
    board.line(list(zip(xs, upper - 0.035)), 0.03, CREAM)
    board.shape([(0, 0), *zip(xs, np.maximum(lower - 0.03, 0)), (wide, 0)], OCHRE)
    board.line(list(zip(xs, lower)), 0.055, CREAM)
    board.line(list(zip(xs, lower + 0.036)), 0.016, LINE)
    for y in (0.012, 0.888):
        board.line([(0, y), (wide, y)], 0.024, LINE)


class Fat:
    """Lower-case letters with broad stems and hairlines, between measured edges."""

    foot, x, tall, drop = 0.27, 0.655, 0.815, 0.1

    def __init__(self, board, first):
        self.b, self.first = board, first

    def stem(self, a, b, low, high, flag=True):
        self.b.shape([(a, low), (b, low), (b, high), (a, high)], INK)
        if flag:
            self.b.shape([(a - 0.045, high), (a + 0.01, high), (a + 0.01, high - 0.05), (a - 0.045, high - 0.02)], INK)

    def feet(self, a, b):
        self.b.shape([(a - 0.035, self.foot), (b + 0.035, self.foot), (b + 0.035, self.foot + 0.018), (a - 0.035, self.foot + 0.018)], INK)

    def ring(self, a, b, low, high, left, right, tone=GROUND):
        """An oval with its own weight on each side."""
        m, n = (a + b) / 2, (low + high) / 2
        self.b.ball(m, n, (b - a) / 2, (high - low) / 2, INK)
        c, d = a + left, b - right
        self.b.ball((c + d) / 2, n, (d - c) / 2, (high - low) / 2 - 0.02, tone)

    def arch(self, a, b, high, wide):
        """Shoulder of n from a stem at a to the stem that ends at b."""
        top = [(a + (b - a) * t, high - 0.075 + 0.075 * math.sin(math.pi * min(1, t * 1.15) ** 0.8)) for t in np.linspace(0, 1, 16)]
        self.b.line(top, 0.022, INK)
        self.stem(b - wide, b, self.foot, high - 0.05, False)

    def letter(self, kind, a, b):
        x, y, t = self.foot, self.x, self.tall
        s = 0.155
        if kind == 'c' or kind == 'e':
            self.ring(a, b, x - 0.008, y + 0.008, 0.13, 0.025)
            m = (x + y) / 2
            self.b.shape([(b - 0.09, m + (0 if kind == 'e' else 0.06)), (b + 0.01, m + (0 if kind == 'e' else 0.06)), (b + 0.01, x + 0.07), (b - 0.09, x + 0.09)], GROUND)
            if kind == 'e':
                self.b.shape([(a + 0.1, m), (b, m), (b, m + 0.02), (a + 0.1, m + 0.02)], INK)
                self.b.shape([(b - 0.06, m), (b, m), (b - 0.02, y - 0.06), (b - 0.09, y - 0.03)], INK)
            else:
                self.b.ball(b - 0.055, y - 0.08, 0.05, 0.045, INK)
        elif kind == 'o':
            self.ring(a, b, x - 0.008, y + 0.008, 0.115, 0.115)
        elif kind == 'a':
            self.stem(b - s, b, x, y - 0.07, False)
            self.b.line([(a + 0.06, y - 0.05), (a + 0.12, y - 0.004), (b - 0.12, y - 0.002), (b - 0.05, y - 0.05), (b - 0.05, y - 0.1)], 0.03, INK)
            self.b.ball(a + 0.07, y - 0.075, 0.05, 0.042, INK)
            self.ring(a, b - s + 0.07, x - 0.006, x + 0.2, 0.11, 0.03)
            self.stem(b - s, b, x, y - 0.07, False)
            self.b.line([(b - 0.01, x + 0.012), (b + 0.04, x + 0.03)], 0.018, INK)
        elif kind == 'r':
            self.stem(a, a + s, x, y)
            self.feet(a, a + s)
            self.b.line([(a + s - 0.01, y - 0.1), (a + s + 0.05, y - 0.03), (b - 0.06, y - 0.01)], 0.022, INK)
            self.b.ball(b - 0.05, y - 0.055, 0.06, 0.05, INK)
        elif kind == 'u':
            self.stem(a, a + s, x + 0.03, y)
            self.b.line([(a + s / 2, x + 0.035), (a + s, x + 0.004), (b - s, x + 0.06)], 0.026, INK)
            self.stem(b - s, b, x, y)
        elif kind == 'n':
            self.stem(a, a + s, x, y)
            self.feet(a, a + s)
            self.arch(a + s - 0.01, b, y, s)
            self.feet(b - s, b)
        elif kind == 's':
            m = (x + y) / 2
            self.b.line([(b - 0.05, y - 0.05), (b - 0.14, y - 0.008), (a + 0.09, y - 0.03)], 0.024, INK)
            self.b.shape([(a + 0.02, y - 0.09), (a + 0.06, y - 0.02), (a + 0.16, y - 0.05), (b - 0.01, m - 0.03), (b, x + 0.09), (b - 0.06, x + 0.02), (b - 0.17, x + 0.05), (a + 0.03, m + 0.03)], INK)
            self.b.line([(b - 0.09, x + 0.03), (a + 0.14, x + 0.008), (a + 0.05, x + 0.05)], 0.024, INK)
            self.b.shape([(b - 0.03, y - 0.12), (b - 0.02, y), (b - 0.06, y - 0.03)], INK)
            self.b.shape([(a + 0.02, x), (a + 0.06, x + 0.03), (a + 0.03, x + 0.12)], INK)
        elif kind in 'li':
            high = t if kind == 'l' else y
            self.stem(a, b, x, high)
            self.feet(a, b)
            if kind == 'i':
                self.b.ball((a + b) / 2, t - 0.02, 0.06, 0.055, INK)
        elif kind == 'd':
            self.ring(a, b - 0.05, x - 0.008, y + 0.006, 0.125, 0.03)
            self.stem(b - s, b, x, t)
        elif kind == 'p':
            self.ring(a + 0.06, b, x - 0.008, y + 0.006, 0.03, 0.125)
            self.stem(a, a + s, self.drop, y)
            self.b.shape([(a - 0.035, self.drop), (a + s + 0.035, self.drop), (a + s + 0.035, self.drop + 0.018), (a - 0.035, self.drop + 0.018)], INK)
        elif kind == 'v':
            m = a + (b - a) * 0.52
            self.b.shape([(a, y), (a + 0.15, y), (m + 0.05, x), (m, x)], INK)
            self.b.line([(m + 0.02, x + 0.01), (b - 0.03, y - 0.01)], 0.024, INK)
            self.b.line([(a - 0.03, y - 0.008), (a + 0.18, y - 0.008)], 0.018, INK)
            self.b.line([(b - 0.09, y - 0.008), (b + 0.03, y - 0.008)], 0.018, INK)

    def write(self, text):
        for kind, a, b in text:
            self.letter(kind, even(a) - self.first, even(b) - self.first)


# Left and right edge of every letter on the unrolled plate, in metres.
LETTERS = [
    ('c', -9.0, -8.55), ('a', -8.42, -7.98), ('r', -7.72, -7.27), ('r', -7.08, -6.62),
    ('o', -6.45, -6.0), ('u', -5.8, -5.36), ('s', -5.14, -4.74), ('e', -4.53, -4.1), ('l', -3.9, -3.75),
    ('d', -3.2, -2.72), ('e', -2.52, -2.08),
    ('l', -1.51, -1.36), ('a', -1.18, -0.71),
    ('v', -0.17, 0.3), ('i', 0.46, 0.62), ('e', 0.82, 1.27),
    ('p', 1.8, 2.29), ('a', 2.46, 2.96), ('r', 3.1, 3.58), ('i', 3.75, 3.92), ('s', 4.07, 4.56),
    ('i', 4.7, 4.87), ('e', 5.03, 5.52), ('n', 5.68, 6.18), ('n', 6.33, 6.83), ('e', 6.98, 7.46),
]  # fmt: skip


def capitals(board, letters, foot, tone):
    """The sign's brush capitals on one line, some of them taller."""
    w = 0.085
    for ch, a, b, h in letters:
        a, b, h, low = a + w / 2, b - w / 2, h - w, foot + w / 2
        top, m, n = low + h, (a + b) / 2, low + h / 2

        def line(*p):
            board.line(p, w, tone)
            for q in (p[0], p[-1]):
                board.ball(*q, w / 2, w / 2, tone)

        def oval(u, v):
            q = np.linspace(u, v, 28)
            return list(zip(m + (b - a) / 2 * np.cos(q), n + h / 2 * np.sin(q)))

        if ch in 'PR':
            line((a, low), (a, top), (b - 0.07, top), (b, top - h * 0.12), (b, n + h * 0.1), (b - 0.07, n), (a, n))
            if ch == 'R':
                line((m, n), (b, low))
        elif ch == 'A':
            line((a, low), (m - 0.03, top), (m + 0.03, top), (b, low))
            line((a + 0.05, low + h * 0.32), (b - 0.05, low + h * 0.32))
        elif ch == 'C':
            line(*oval(0.7, 2 * math.pi - 0.7))
        elif ch == 'O':
            line(*oval(0, 2 * math.pi))
        elif ch == 'd':
            line((b, low), (b, top + 0.1))
            line((b, low), (a + 0.05, low), (a, low + h * 0.2), (a, low + h * 0.5), (a + 0.05, low + h * 0.7), (b, low + h * 0.7))
        elif ch == 'T':
            line((a, top), (b, top))
            line((m, top), (m, low))
        elif ch == 'I':
            line((m, low), (m, top))
        elif ch == 'N':
            line((a, low), (a, top), (b, low), (b, top))
        elif ch == 'S':
            line((b, top - h * 0.1), (m, top), (a, top - h * 0.22), (m, n), (b, low + h * 0.22), (m, low), (a, low + h * 0.1))


# Edges in pixels of the plate, nine times enlarged, on a board 1430 wide.
SIGN_LETTERS = [
    ('P', 318, 390, 165), ('A', 398, 458, 130), ('R', 472, 535, 130), ('C', 555, 612, 125),
    ('d', 655, 712, 120), ('A', 740, 806, 160), ('T', 812, 880, 158), ('T', 884, 936, 150),
    ('R', 938, 998, 130), ('A', 1004, 1068, 130), ('C', 1076, 1136, 130), ('T', 1138, 1212, 145), ('I', 1194, 1218, 112),
    ('O', 1226, 1290, 122), ('N', 1312, 1366, 112), ('S', 1380, 1418, 112),
]  # fmt: skip


sheet = Image.new('RGB', (W, H), GROUND)
name = Board(11 * PERIOD, 0.9, GROUND)
wavy(name, 11 * PERIOD, FIRST)
Fat(name, FIRST).write(LETTERS)
sheet.paste(name.done(NAME), NAME[:2])
wave = Board(4 * PERIOD, 0.9, GROUND)
wavy(wave, 4 * PERIOD, FIRST)
sheet.paste(wave.done(WAVE), WAVE[:2])
to = 6.2 / 1430
sign = Board(6.2, 1.295, (206, 212, 212))
capitals(sign, [(c, a * to, b * to, h * to) for c, a, b, h in SIGN_LETTERS], 0.41, (84, 88, 140))
sheet.paste(sign.done(SIGN), SIGN[:2])

# Hand paint on cloth and boards: a slow unevenness and the weave.
rng = np.random.default_rng(1925)
cloth = np.asarray(sheet, float)
slow = Image.fromarray(rng.integers(0, 255, (H // 32, W // 32), np.uint8)).resize((W, H), Image.BICUBIC)
cloth *= (1 + 0.07 * (np.asarray(slow, float) / 255 - 0.5) + 0.02 * rng.standard_normal((H, W)))[..., None]
Image.fromarray(np.clip(cloth, 0, 255).astype(np.uint8)).save(ROOT / 'public/paintings/carrousel.webp', quality=88)
