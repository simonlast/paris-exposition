"""The flowered print of Paul Dumas, drawn flower by flower.

One repeat is 130 x 161 pixels of the plate (0.32 x 0.40 m). It was read from
the dark gown, where it hangs flat and shows up to three times: the kind,
place and size of every bloom are the plate's. The plate gives 2.5 mm to a pixel, so
the petals inside a bloom and the edge of a leaf are drawn as such prints have
them, and count as inferred. So does the strip behind the skirt in front
(x above 85), where only the tops of the blooms can be seen.
"""
from math import cos, pi, sin

import cv2
import numpy as np

W, H = 130, 161  # pixels of the plate
K = 14  # steps drawn per pixel of the plate

# x, y, radius, turn. Open roses, seen from in front.
roses = [
    (40.7, 6, 9.6, 0.4), (55, 1.5, 7.6, 2.0), (35.7, 100, 11.2, 1.1), (8, 101, 8.8, 2.7), (22.5, 88.5, 6.6, 0.2),
    (32.7, 28, 7.2, 1.9), (129.5, 140, 8.6, 0.9), (110, 52, 9.6, 2.4),
]  # fmt: skip
# Roses half open, seen from the side, with the way they look.
buds = [
    (19.5, 5, 5.2, -1.2), (49, 30, 5.0, -0.5), (51, 59, 5.8, -0.7), (46.5, 75.5, 6.6, -1.5), (124, 22, 5.0, -1.9),
    (110, 104, 5.0, -1.0), (97, 128, 5.6, -2.2),
]  # fmt: skip
# Heads of many small florets: x, y, half width, half height, lean.
heads = [(19.5, 44, 14.5, 11, 0.5), (80.5, 17.5, 10.5, 12.5, -0.3)]
# White bells on a stalk, drooping tassels, a spray of pale leaves.
bells = [(52, 113, 2.6), (55, 117.5, 2.8), (51.5, 119.5, 2.2), (57, 122, 2.4)]
tassels = [(66, 60, -8, 42), (69, 58, -2, 46), (73, 58, 4, 43), (77, 60, 9, 36), (80, 63, 13, 27)]
fan = (76, 118, 12)
# Stalks that carry the garland, from bloom to bloom.
stalks = [
    [(40, 10), (37, 20), (32, 28), (25, 38), (20, 44)], [(49, 30), (42, 24), (39, 14)], [(20, 48), (30, 56), (42, 60), (51, 59)],
    [(46, 75), (42, 84), (38, 94), (35, 100)], [(22, 88), (28, 94), (35, 100)], [(8, 101), (20, 104), (35, 101)], [(51, 60), (49, 68), (46, 75)],
    [(36, 102), (44, 108), (52, 113), (57, 122)], [(84, 24), (82, 40), (76, 52), (69, 58)], [(74, 54), (92, 50), (110, 52)], [(110, 54), (113, 78), (110, 104)],
    [(110, 104), (104, 118), (97, 128)], [(97, 128), (112, 136), (129, 140)], [(76, 118), (88, 122), (97, 128)], [(129, 140), (138, 153), (149, 166)], [(124, 22), (120, 36), (110, 50)], [(55, 1), (68, 8), (80, 16)],
]  # fmt: skip


class Cloth:
    """A sheet of numbered inks that wraps round at its edges."""

    def __init__(self):
        self.ink = np.zeros((H * K, W * K), np.uint8)

    def fill(self, p, ink):
        p = np.float32(p)
        lo, hi = p.min(0), p.max(0)
        for dx in (-W, 0, W):
            for dy in (-H, 0, H):
                if hi[0] + dx < 0 or lo[0] + dx > W or hi[1] + dy < 0 or lo[1] + dy > H:
                    continue
                cv2.fillPoly(self.ink, [np.int32((p + (dx, dy)) * K * 16)], int(ink), cv2.LINE_8, 4)


def curve(p, n=10):
    """A smooth line through the points."""
    p = np.float32(p)
    q = np.vstack([2 * p[0] - p[1], p, 2 * p[-1] - p[-2]])
    out = []
    for i in range(1, len(q) - 2):
        for t in np.linspace(0, 1, n, endpoint=False):
            a, b, c, d = q[i - 1 : i + 3]
            out.append(0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t**3))
    return np.float32([*out, p[-1]])


def ribbon(p, w0, w1=None):
    p = np.float32(p)
    d = np.gradient(p, axis=0)
    n = np.stack([-d[:, 1], d[:, 0]], 1) / np.maximum(np.hypot(*d.T), 1e-6)[:, None]
    w = np.linspace(w0, w0 if w1 is None else w1, len(p))[:, None] / 2
    return np.vstack([p + n * w, (p - n * w)[::-1]])


# Inks by number: ground, then leaves from deep to pale, then blooms from deep to pale.
G, L0, L1, L2, L3, R0, R1, R2, R3, R4 = range(10)


def leaf(c, x, y, a, l, rng, pale=0, wide=0.36):
    """Pointed, toothed, one half in light, with its veins."""
    bend = rng.uniform(-0.5, 0.5)
    t = np.linspace(0, 1, 19)
    spine = np.stack([x + l * t * np.cos(a + bend * t), y + l * t * np.sin(a + bend * t)], 1)
    d = np.gradient(spine, axis=0)
    n = np.stack([-d[:, 1], d[:, 0]], 1) / np.hypot(*d.T)[:, None]
    body = l * wide * 0.5 * np.sin(pi * t**0.8) ** 0.9 * (1 + 0.16 * ((np.arange(19) % 3) / 2 - 0.5))
    one, two = spine + n * body[:, None], spine - n * body[:, None]
    lit = 1 if sin(a) * 0.6 - cos(a) < 0 else -1
    dark, light = (L0, L1) if not pale else (L2, L3)
    c.fill(np.vstack([one, two[::-1]]), dark)
    side = two if lit > 0 else one
    c.fill(np.vstack([spine + (side - spine) * 0.1, (spine + (side - spine) * 0.86)[::-1]]), light)
    c.fill(ribbon(spine[:-1], l * 0.035, 0.05), L2 if not pale else L0)
    for i in range(4, 15, 3):
        for q in (one, two):
            j = min(18, i + 3)
            c.fill(ribbon([spine[i], spine[i] * 0.3 + q[j] * 0.7], l * 0.02, 0.03), L2 if not pale else L1)


def petal(c, x, y, a, r0, r1, spread, rng, tones):
    """One petal from the heart outward: shade at its foot, light on its rim."""
    t = np.linspace(-1, 1, 15)
    wave = 1 + 0.045 * np.sin(t * rng.uniform(3, 6) + rng.uniform(0, 6)) - 0.05 * np.exp(-((t - rng.uniform(-0.3, 0.3)) / 0.16) ** 2)
    rim = lambda k: np.stack([x + np.cos(a + t * spread) * r1 * k * wave * (1 - 0.2 * np.abs(t) ** 3), y + np.sin(a + t * spread) * r1 * k * wave * (1 - 0.2 * np.abs(t) ** 3)], 1)
    foot = np.stack([x + np.cos(a + t[::-1] * spread * 0.8) * r0, y + np.sin(a + t[::-1] * spread * 0.8) * r0], 1)
    deep, mid, light, bright = tones
    c.fill(np.vstack([rim(1.035), foot]), deep)
    c.fill(np.vstack([rim(1), foot]), light)
    c.fill(np.vstack([rim(0.8), foot]), mid)
    # Strokes of the lighter ink run down into the shade.
    for s in np.linspace(-0.75, 0.75, 6):
        b = a + s * spread + rng.uniform(-0.05, 0.05)
        c.fill(ribbon([(x + cos(b) * r1 * 0.84, y + sin(b) * r1 * 0.84), (x + cos(b) * (r0 + (r1 - r0) * 0.25), y + sin(b) * (r0 + (r1 - r0) * 0.25))], r1 * 0.07, 0.05), light)
    k = (t > -0.6) & (t < 0.5)
    c.fill(np.vstack([rim(0.985)[k], rim(0.9)[k][::-1]]), bright)


def rose(c, x, y, r, turn, rng):
    c.fill([(x + r * 0.7 * cos(a), y + r * 0.7 * sin(a)) for a in np.linspace(0, 2 * pi, 20)], R0)
    for k, (n, r0, r1, spread) in enumerate([(6, 0.35, 1, 0.62), (5, 0.25, 0.74, 0.68), (4, 0.14, 0.5, 0.8), (3, 0.05, 0.3, 0.95)]):
        tones = [(R0, R2, R3, R4), (R0, R2, R3, R4), (R0, R1, R3, R4), (R0, R1, R2, R3)][k]
        for i in rng.permutation(n):
            petal(c, x + 0.05 * r * k * cos(turn), y + 0.05 * r * k * sin(turn), turn + k * 0.55 + 2 * pi * i / n + rng.uniform(-0.12, 0.12), r * r0, r * r1 * rng.uniform(0.9, 1.08), spread, rng, tones)
    t = np.linspace(0, 1, 24)
    c.fill(ribbon(np.stack([x + 0.05 * r + r * 0.17 * t * np.cos(turn + 9 * t), y + r * 0.17 * t * np.sin(turn + 9 * t)], 1), r * 0.05), R0)


def bud(c, x, y, r, a, rng):
    """A cup of folded petals on its green calyx."""
    back = (x - cos(a) * r * 0.6, y - sin(a) * r * 0.6)
    for s, l in ((0, 1.7), (0.34, 1.6), (-0.34, 1.6)):
        petal(c, *back, a + s, 0, r * l, 0.42, rng, (R0, R2, R3, R4))
    for s in (0.62, -0.62):
        petal(c, *back, a + s, 0, r * 1.35, 0.42, rng, (R0, R1, R2, R4))
    petal(c, *back, a, 0, r * 1.1, 0.5, rng, (R0, R2, R3, R4))
    for s in (-0.9, -0.3, 0.3, 0.9):
        leaf(c, back[0] - cos(a) * r * 0.1, back[1] - sin(a) * r * 0.1, a + s, r * 0.8, rng, wide=0.3)


def floret(c, x, y, r, rng, dim=False):
    a = rng.uniform(0, pi)
    for i in range(4):
        b = a + i * pi / 2
        p = [(x + cos(b) * r * 0.5 + r * 0.5 * cos(t), y + sin(b) * r * 0.5 + r * 0.5 * sin(t)) for t in np.linspace(0, 2 * pi, 12)]
        c.fill([(x + (u - x) * 1.12, y + (v - y) * 1.12) for u, v in p], R0)
        c.fill(p, R2 if dim else R4 if i % 2 else R3)
    c.fill([(x + r * 0.17 * cos(t), y + r * 0.17 * sin(t)) for t in np.linspace(0, 2 * pi, 8)], R0)


def spray(c, x, y, a, l, rng):
    b = rng.choice((-1, 1)) * rng.uniform(0.3, 0.8)
    p = curve([(x, y), (x + cos(a) * l * 0.5, y + sin(a) * l * 0.5), (x + cos(a) * l * 0.5 + cos(a + b) * l * 0.5, y + sin(a) * l * 0.5 + sin(a + b) * l * 0.5)], 12)
    c.fill(ribbon(p, 0.7, 0.35), L1)
    for i, k in enumerate(range(7, len(p) - 2, 3)):
        d = p[k + 1] - p[k - 1]
        t = k / len(p)
        leaf(c, *p[k], np.arctan2(d[1], d[0]) + (0.8 if i % 2 else -0.8), (8.5 - 4 * t) * rng.uniform(0.8, 1.15), rng, pale=rng.random() < 0.22, wide=0.44)
    if rng.random() < 0.5:
        blossom(c, *p[-1], rng.uniform(2, 3), rng)
    else:
        leaf(c, *p[-1], a + b, 5.5, rng, wide=0.42)


def blossom(c, x, y, r, rng):
    a = rng.uniform(0, pi)
    for i in range(5):
        petal(c, x, y, a + i * 2 * pi / 5, r * 0.15, r, 0.6, rng, (R0, R2, R3, R4))
    c.fill([(x + r * 0.2 * cos(t), y + r * 0.2 * sin(t)) for t in np.linspace(0, 2 * pi, 9)], R0)


def chintz(seed=7):
    """The whole repeat as a sheet of ink numbers."""
    rng = np.random.default_rng(seed)
    c = Cloth()
    for s in stalks:
        p = curve(s)
        c.fill(ribbon(p, 0.9), L1)
        # Small leaves stand by turns along the stalk.
        for i, k in enumerate(range(5, len(p) - 4, 5)):
            d = p[k + 1] - p[k - 1]
            leaf(c, *p[k], np.arctan2(d[1], d[0]) + (0.9 if i % 2 else -0.9), rng.uniform(5, 8.5), rng)
    # Sprays of foliage and small blossoms fill out the garland round every bloom.
    for x, y, r in [(q[0], q[1], q[2]) for q in roses + buds] + [(q[0], q[1], q[2]) for q in heads]:
        first = rng.uniform(0, 2 * pi)
        for i in range(8 if r > 7 else 6):
            spray(c, x, y, first + 2.4 * i, r * 0.7 + rng.uniform(9, 17), rng)
    for x, y, a in ((33, 138, 0.3), (33, 138, -2.4), (50, 141, 1.2), (50, 141, -0.8), (50, 141, 2.9), (31, 130, -1.4), (92, 90, 1.0)):
        spray(c, x, y, a, 11, rng)
    # Larger leaves spread from under every bloom.
    for x, y, r, turn in roses:
        for i in range(9):
            a = turn + 2 * pi * i / 7 + rng.uniform(-0.25, 0.25)
            leaf(c, x + cos(a) * r * 0.6, y + sin(a) * r * 0.6, a, r * rng.uniform(0.95, 1.5), rng, wide=0.46)
    for x, y, w, h, lean in heads:
        for i in range(9):
            a = 2 * pi * i / 9 + rng.uniform(-0.2, 0.2)
            leaf(c, x + cos(a) * w * 0.75, y + sin(a) * h * 0.75, a, rng.uniform(6.5, 10), rng, wide=0.44)
    for x, y, r, a in buds:
        for s in (2.3, -2.3, 2.9):
            leaf(c, x - cos(a) * r * 0.5, y - sin(a) * r * 0.5, a + s, r * rng.uniform(1.1, 1.5), rng, wide=0.42)
    x, y, r = fan
    for a in np.linspace(-2.9, 0.5, 7):
        leaf(c, x, y, a, r * rng.uniform(0.85, 1.1), rng, pale=1, wide=0.34)
    # Tassels of beads, thinner toward the tip.
    for x, y, dx, l in tassels:
        t = np.linspace(0, 1, 32)
        p = np.stack([x + dx * t**0.6 - 5 * t**2, y + l * (0.12 * t + 0.88 * t**1.3)], 1)
        c.fill(ribbon(p, 0.5), L1)
        for i, (u, v) in enumerate(p):
            for side in (-1, 1):
                q = 0.95 * (1 - 0.6 * i / 32)
                ring = np.float32([(cos(a), sin(a)) for a in np.linspace(0, 2 * pi, 9)])
                c.fill(ring * q * 1.15 + (u + side * q * 0.75, v), R0)
                c.fill(ring * q * 0.85 + (u + side * q * 0.75, v - 0.15), R4 if (i + side) % 3 else R2)
    for x, y, w, h, lean in heads:
        c.fill([(x + w * 0.86 * cos(a), y + h * 0.86 * sin(a)) for a in np.linspace(0, 2 * pi, 24)], L0)
        spots = []
        for _ in range(4000):
            u, v = rng.uniform(-1, 1, 2)
            q = (u * w, v * h + lean * u * 3)
            if u * u + v * v < 1 and all((q[0] - a) ** 2 + (q[1] - b) ** 2 > 3.1**2 for a, b in spots):
                spots.append(q)
        for a, b in spots:
            floret(c, x + a, y + b, rng.uniform(1.75, 2.25), rng, dim=b > h * 0.35 and rng.random() < 0.6)
    for x, y, r in bells:
        petal(c, x, y, 1.3, 0, r, 0.7, rng, (R0, R3, R4, R4))
        petal(c, x, y, 0.5, 0, r * 0.9, 0.5, rng, (R0, R3, R4, R4))
    for b in buds:
        bud(c, *b, rng)
    for q in sorted(roses, key=lambda q: q[2]):
        rose(c, *q, rng)
    # Loose sprigs in the open ground, three or five leaves on a thread.
    for x, y, a, n in ((66, 34, -1.2, 5), (94, 72, 2.2, 5), (88, 98, -2.6, 3), (62, 88, 0.4, 5), (100, 8, 0.8, 3), (74, 146, -0.6, 5), (25, 134, 2.6, 5), (30, 72, -2.7, 3), (4, 70, 1.2, 5), (46, 140, -1.0, 3), (12, 122, 0.3, 3)):
        l = 2.6 * n
        p = curve([(x, y), (x + cos(a) * l * 0.5 + 0.6, y + sin(a) * l * 0.5), (x + cos(a + 0.3) * l, y + sin(a + 0.3) * l)])
        c.fill(ribbon(p, 0.45), L1)
        leaf(c, *p[-1], a + 0.3, 4.4, rng, wide=0.42)
        for i in range(n - 1):
            leaf(c, *p[(i + 1) * len(p) // n], a + (0.95 if i % 2 else -0.95), rng.uniform(3, 4.6), rng, wide=0.42)
    return c.ink


def printed(sheet, inks, w, h):
    """The sheet in its colours at the size of the atlas, wrapped."""
    out = np.zeros((h, w, 3), np.float32)
    big = np.float32(inks)[sheet]
    pad = np.pad(big, ((K * 4, K * 4), (K * 4, K * 4), (0, 0)), mode='wrap')
    pad = cv2.GaussianBlur(pad, (0, 0), 0.28 * K * W / w)[K * 4 : -K * 4, K * 4 : -K * 4]
    out[:] = cv2.resize(pad, (w, h), interpolation=cv2.INTER_AREA)
    return out
