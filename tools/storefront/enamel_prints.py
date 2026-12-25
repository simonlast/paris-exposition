"""Draw the enamelled pots, ironwork and cloths of Fers émaillés as one atlas.

Writes src/places/bridge/shops/enamel.webp and tools/storefront/enamel.json (regions). Every pot
gets its own wrap: across is once round with the side facing the photographer
in the middle, down is lip to foot along the measured outline. Bands, panels,
ribs, dots and rings follow the plate. It is black and white, so the hues are
inferred from their relative tone. Usage: python tools/storefront/enamel_prints.py
"""
import json
from pathlib import Path

import cv2
import numpy as np

root = Path(__file__).resolve().parents[2]
ware = json.loads((root / 'tools/storefront/enamel-ware.json').read_text())
S, W, H, K = 2048, 508, 252, 3
atlas = np.zeros((S, S, 3), np.uint8)
rects = {}
rng = np.random.default_rng(1925)

cream, black = (240, 230, 206), (15, 13, 14)
blue, green = (19, 25, 40), (21, 36, 30)
ochre, grey, celadon = (150, 106, 58), (138, 140, 130), (212, 206, 180)


def noise(h, w, x, y=None):
    n = cv2.GaussianBlur(rng.normal(size=(h, w)).astype(np.float32), (0, 0), x, sigmaY=y or x)
    return n / n.std()


def place(name, im, x, y):
    h, w = im.shape[:2]
    atlas[y : y + h, x : x + w] = np.clip(im, 0, 255).astype(np.uint8)
    rects[name] = [x, y, w, h]


class Pot:
    """Draws in turns (0 faces the camera) and metres above the foot."""

    def __init__(self, name, ground):
        self.name = name
        p = ware[name]['prof']
        s = np.r_[0, np.cumsum(np.hypot(*np.diff(np.float64(p), axis=0).T))]
        self.h, self.s = np.float64([q[1] for q in p]), s / s[-1]
        self.im = np.zeros((H * K, W * K, 3), np.uint8)
        self.im[:] = ground

    def v(self, y):
        return (1 - np.interp(y, self.h, self.s)) * H * K

    def u(self, turn):
        return (turn + 0.5) * W * K

    def poly(self, pts, colour):
        q = []
        for (a, b), (c, d) in zip(pts, pts[1:] + pts[:1]):
            for t in np.linspace(0, 1, 9)[:-1]:
                q.append([self.u(a + (c - a) * t), self.v(b + (d - b) * t)])
        for lap in (-1, 0, 1):
            cv2.fillPoly(self.im, [np.int32(np.float64(q) + [lap * W * K, 0])], colour, cv2.LINE_AA)

    def band(self, y0, y1, colour):
        self.poly([(-0.5, y0), (0.5, y0), (0.5, y1), (-0.5, y1)], colour)

    def panel(self, turn, half, y0, y1, colour, top=None):
        t = half if top is None else top
        self.poly([(turn - half, y0), (turn + half, y0), (turn + t, y1), (turn - t, y1)], colour)

    def spot(self, turn, y, r, colour, hole=None):
        """A round spot, r in metres, measured on the surface."""
        R = np.interp(y, self.h, [q[0] for q in ware[self.name]['prof']])
        for q, c in ((r, colour), *(((hole[0], hole[1]),) if hole else ())):
            a = np.linspace(0, 2 * np.pi, 28)[:-1]
            self.poly([(turn + q * np.cos(t) / (2 * np.pi * R), y + q * np.sin(t)) for t in a], c)

    def done(self, x, y, wear=1.0):
        im = cv2.resize(self.im, (W, H), interpolation=cv2.INTER_AREA).astype(np.float32)
        # Enamel pools a little unevenly and thins to the iron on the arrises.
        im *= 1 + 0.022 * noise(H, W, 14)[..., None] + 0.012 * noise(H, W, 1.2)[..., None]
        chip = noise(H, W, 1.6) > 4.1 - 0.35 * wear
        im[chip] = im[chip] * 0.35 + np.float32((40, 32, 28)) * 0.65
        place(self.name, im, x, y)


pots = {}


def pot(name, ground):
    pots[name] = Pot(name, ground)
    return pots[name]


eight = [i / 8 for i in range(-4, 4)]
# 1. Dark flared urn, one pale band with a small dark figure on each side.
p = pot('urn', blue)
p.band(0.137, 0.192, cream)
for t in eight:
    p.poly([(t - 0.012, 0.187), (t + 0.02, 0.17), (t + 0.012, 0.162), (t + 0.004, 0.168), (t + 0.004, 0.139), (t - 0.012, 0.139)], black)
# 2. Plain dark jug on the opposite shelf.
p = pot('ewer', (32, 13, 11))
p.band(0.25, 0.27, black)
# 3 and 4. Small pots with pale ribs round square dark panels.
p = pot('sugarL', cream)
p.band(0.095, 0.104, black)
for t in np.arange(-6, 6) / 12 + 1 / 24:
    p.panel(t, 0.029, 0.05, 0.084, black)
    p.panel(t, 0.016, 0.006, 0.047, (150, 156, 144), 0.028)
p = pot('sugarR', cream)
p.band(0.093, 0.102, black)
for i, t in enumerate(eight):
    if i % 2:
        continue
    p.panel(t, 0.098, 0.012, 0.086, blue, 0.108)
    for k in range(5):
        a = 2 * np.pi * k / 5
        p.spot(t + 0.026 * np.cos(a), 0.05 + 0.012 * np.sin(a), 0.0085, celadon)
    p.spot(t, 0.05, 0.005, ochre)
    for s in (-1, 1):
        p.poly([(t + s * 0.045, 0.02), (t + s * 0.07, 0.03), (t + s * 0.062, 0.05), (t + s * 0.042, 0.036)], celadon)
        p.spot(t + s * 0.055, 0.073, 0.006, celadon)
# 5. Dark bowl scattered with pale rings.
p = pot('dots', green)
for i in range(9):
    p.spot(-0.035 + i / 9, (0.045, 0.082)[i % 2], 0.0185, cream, (0.0078, green))
# 6. Eight upright facets, one in two paler.
p = pot('dark', black)
for t in eight[::2]:
    p.panel(t + 0.125 * 1.42, 0.0625, 0, 0.222, (92, 96, 72))
p.band(0.222, 0.27, black)
# 7. Pale bowl, a dark line under the rim and an open square on each face.
p = pot('cream', cream)
p.band(0.082, 0.087, black)
for t in np.arange(-3, 3) / 6 + 0.01:
    p.panel(t, 0.047, 0.018, 0.06, black, 0.043)
    p.panel(t, 0.038, 0.022, 0.056, (208, 208, 190), 0.035)
# 8. The same shape as 6 in pale and dark, with a fine pale line on the dark.
p = pot('stripe', black)
for t in eight[::2]:
    p.panel(t - 0.05, 0.066, 0.006, 0.226, cream)
    p.panel(t + 0.078, 0.0045, 0.03, 0.2, cream)
p.band(0.253, 0.265, cream)
# 9. Tureen: broad pale ribs, grey fields and a dark shoulder.
p = pot('tureen', cream)
p.band(0.096, 0.122, black)
for t in eight:
    p.panel(t - 0.045, 0.04, 0, 0.09, grey, 0.043)
    p.panel(t + 0.014, 0.017, 0.085, 0.108, cream)
# 10. The jug: dark panels with three spots between pale ribs.
p = pot('jug', cream)
p.band(0.206, 0.216, black)
for i, t in enumerate(np.arange(-3, 3) / 6):
    p.panel(t + 1 / 12 - 0.012, 0.055, 0.036, 0.148, blue, 0.058)
    for dx, y, r in ((0.014, 0.12, 0.0105), (-0.022, 0.085, 0.0095), (0.02, 0.055, 0.009)):
        p.spot(t + 1 / 12 - 0.012 + (dx if i % 2 else -dx), y, r, cream)
# 11 to 13. The three low dishes in front.
p = pot('octo', black)
p.band(0.03, 0.038, (118, 104, 80))
p = pot('tazza', (17, 20, 19))
p.band(0.146, 0.165, (92, 98, 84))
p = pot('rings', black)
for i in range(16):
    p.spot(-0.5 + (i + 0.4) / 16, 0.047, 0.0165, cream)
# 14. The largest canister carries a short word that the plate leaves
# unreadable, so its strokes are copied as four worn marks.
p = pot('label', celadon)
p.band(0.1035, 0.112, black)
p.band(0.128, 0.135, black)
for i, strokes in enumerate((
    [(0, 1, 1, 0.8), (0.6, 0.8, 1, 0.45), (0, 0.2, 1, 0)],
    [(0, 1, 0.25, 0), (0.25, 1, 1, 0.8), (0.25, 0.6, 0.8, 0.42), (0.25, 0.2, 1, 0)],
    [(0, 1, 1, 0.8), (0.55, 0.8, 0.9, 0.2), (0, 0.2, 1, 0)],
    [(0, 1, 0.25, 0), (0.7, 1, 1, 0), (0.25, 0.2, 0.7, 0)],
)):
    for a, b, c, d in strokes:
        t = -0.128 + 0.033 * i
        p.poly([(t + 0.024 * a, 0.054 + 0.019 * b), (t + 0.024 * c, 0.054 + 0.019 * b), (t + 0.024 * c, 0.054 + 0.019 * d), (t + 0.024 * a, 0.054 + 0.019 * d)], (52, 46, 44))
# 15. Six-sided jar with a pale shoulder that runs down every second side.
p = pot('boot', (36, 24, 18))
p.band(0.147, 0.197, (198, 186, 156))
p.band(0.197, 0.26, black)
for t in (-1 / 3, 0, 1 / 3):
    p.panel(t - 0.045, 0.046, 0, 0.16, (198, 186, 156), 0.05)
# 16 to 21. A set of ribbed canisters in rising sizes.
for k in range(1, 7):
    p = pot(f'c{k}', (104, 103, 92))
    top = ware[f'c{k}']['prof'][1][1]
    p.band(top * 0.98, top * 1.12, black)
    p.band(0, top * 0.09, (188, 186, 164))
    for t in (np.arange(20) - 10) / 20:
        p.panel(t, 0.0125, 0, top * 0.78, (188, 186, 164), 0.007)
for i, p in enumerate(pots.values()):
    p.done((i % 4) * 512, (i // 4) * 256)

y = 1540
# Paint over rolled iron, a pale stove enamel and a black one.
place('iron', np.float32((168, 160, 140)) * (1 + 0.03 * noise(500, 250, 20)[..., None] + 0.02 * noise(500, 250, 1.4, 5)[..., None]), 0, y)
place('white', np.float32((240, 234, 214)) * (1 + 0.012 * noise(500, 250, 40)[..., None] + 0.006 * noise(500, 250, 2)[..., None]), 254, y)
place('black', np.float32((24, 23, 24)) * (1 + 0.05 * noise(500, 120, 12)[..., None]), 508, y)
place('nickel', np.float32((176, 174, 164)) * (1 + 0.04 * noise(500, 120, 1.2, 20)[..., None]), 632, y)
place('inside', np.float32((222, 214, 192)) * (1 + 0.03 * noise(500, 120, 16)[..., None]), 756, y)


def weave(h, w, base, depth, slub):
    yy, xx = np.mgrid[0:h, 0:w]
    t = depth * (np.sin(xx * np.pi / 1.5) * 0.5 + np.sin(yy * np.pi / 1.5) * 0.5)
    t = t + slub * noise(h, w, 0.8, 9) + slub * noise(h, w, 9, 0.8)
    return np.float32(base) * (1 + t[..., None])


place('linen', weave(500, 500, (238, 232, 216), 0.02, 0.014), 880, y)
place('curtain', weave(500, 500, (172, 157, 134), 0.03, 0.04), 1384, y)

atlas_image = cv2.cvtColor(atlas, cv2.COLOR_RGB2BGR)
cv2.imwrite(str(root / 'src/places/bridge/shops/enamel.webp'), atlas_image, [cv2.IMWRITE_WEBP_QUALITY, 90])
flat = {k: [round(q / S, 6) for q in r] for k, r in rects.items()}
(root / 'tools/storefront/enamel.json').write_text(json.dumps(flat) + '\n')
