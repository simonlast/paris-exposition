"""Draw the boards, cloths and small wares of Siegel, plot 26, as one atlas.

Writes src/siegel.webp and tools/storefront/siegel.json (regions). The plate,
Maciet 309-20-39, is a link only, so nothing is cut from it: the tones of the
little relief are traced as outlines at eight depths. Hues follow the
autochrome A47154 for the painted boards and are inferred for the rest.
Face, skin, hair and shoes come from the atlas of Fourrures MAX.
Usage: python tools/storefront/siegel_prints.py
"""
import json
from pathlib import Path

import cv2
import numpy as np
from PIL import Image

root = Path(__file__).resolve().parents[2]
S = 2048
atlas = np.zeros((S, S, 3), np.uint8)
atlas[:] = (70, 60, 50)
rects = {}
rng = np.random.default_rng(1925)
rgb = lambda *c: np.float32(c)[None, None]


def noise(h, w, x, y=None):
    n = cv2.GaussianBlur(rng.normal(size=(h, w)).astype(np.float32), (0, 0), x, sigmaY=y or x)
    return n / n.std()


# Prints that repeat keep off the border, so that no neighbour shows.
whole = {'face', 'relief', 'card', 'label', 'fan', 'beads'}


def place(name, im, x, y):
    h, w = im.shape[:2]
    if x + w > S or y + h > S:
        raise ValueError(name)
    for k, (a, b, c, d) in rects.items():
        if x < a + c + 4 and a - 4 < x + w and y < b + d + 4 and b - 4 < y + h:
            raise ValueError(f'{name} covers {k}')
    atlas[y : y + h, x : x + w] = np.clip(im, 0, 255).astype(np.uint8)
    e = 0 if name in whole else 4
    rects[name] = [x + e, y + e, w - 2 * e, h - 2 * e]


def over(im, mask, colour):
    a = mask[..., None].astype(np.float32) / 255
    return im * (1 - a) + np.float32(colour) * a


def painted(h, w, colour):
    """Limewash brushed down a board, with drips, scuffs and a dirty foot."""
    t = 1 + 0.012 * noise(h, w, 1.4, 40) + 0.02 * noise(h, w, 9, 120) + 0.016 * noise(h, w, 40) + 0.007 * noise(h, w, 0.6)
    y = np.linspace(0, 1, h)[:, None]
    foot = np.clip((y - 0.95) / 0.05, 0, 1) * (0.1 + 0.05 * noise(h, w, 5, 9))
    im = rgb(*colour) * (t - foot)[..., None]
    m = np.zeros((h, w), np.uint8)
    for _ in range(16):
        x0, y0 = rng.uniform(4, w - 4), rng.uniform(0.35, 0.99) ** 0.6 * h
        cv2.ellipse(m, (round(x0 * 8), round(y0 * 8)), (round(rng.uniform(3, 14)), round(rng.uniform(5, 40))), rng.uniform(-25, 25), 0, 360, 255, -1, cv2.LINE_AA, 3)
    return over(im, m * 0.5, np.float32(colour) * 0.62)


place('pale', painted(1100, 240, (232, 229, 217)), 0, 0)
place('stripe', painted(1100, 240, (170, 157, 136)), 250, 0)
place('grey', painted(1100, 160, (172, 171, 164)), 500, 0)
place('wall', painted(400, 300, (206, 200, 186)), 670, 0)


def ground(name, colour, x, y, w=120, h=120, grain=(0.02, 1, 1), cloud=0.03):
    a, gx, gy = grain
    place(name, rgb(*colour) * (1 + a * noise(h, w, gx, gy) + cloud * noise(h, w, 26))[..., None], x, y)


def cloth(h, w, dark, light, sharp=1.6, wide=7):
    n = 0.62 * noise(h, w, wide, 90) + 0.38 * noise(h, w, 1.6, 60)
    t = 1 / (1 + np.exp(-sharp * n))
    return (rgb(*dark) * (1 - t)[..., None] + rgb(*light) * t[..., None]) * (1 + 0.02 * noise(h, w, 0.6))[..., None]


# Dark cloth on the back wall, in widths with a pale selvedge between them.
place('dark', rgb(46, 40, 43) * (1 + 0.05 * noise(400, 300, 1.1, 5) + 0.08 * noise(400, 300, 24, 90))[..., None], 980, 0)
ground('selvedge', (150, 138, 126), 980, 410, 120, 120, (0.06, 1, 8))
ground('floor', (150, 138, 122), 670, 410, 300, 240, (0.03, 20, 1.2), 0.05)
ground('black', (30, 27, 27), 1110, 410)
ground('morocco', (44, 32, 32), 1240, 410, 160, 120, (0.12, 1.3, 1.3))
# Velvet of the couch: short pile that turns the light in soft clouds.
place('velvet', rgb(78, 69, 68) * (1 + 0.07 * noise(300, 300, 0.7) + 0.09 * noise(300, 300, 16, 34))[..., None], 1290, 0)
ground('piping', (140, 128, 120), 1290, 310, 120, 90, (0.08, 1, 1))
# Crêpe with a fine pebble, and satin that runs from dull to bright.
h, w = 512, 512
place('crepe', rgb(232, 217, 192) * (1 + 0.01 * noise(h, w, 0.8) + 0.006 * noise(h, w, 2, 5) + 0.02 * noise(h, w, 50))[..., None], 0, 1110)
place('satin', cloth(420, 240, (214, 194, 164), (252, 242, 224), 1.3, 14), 520, 1110)
place('band', cloth(160, 300, (40, 30, 38), (112, 88, 96), 1.7, 9), 670, 660)
ground('silver', (204, 203, 198), 980, 540)
ground('kid', (226, 216, 198), 1110, 540)
ground('sole', (150, 112, 78), 1240, 540)
ground('crystal', (184, 188, 180), 1370, 540, cloud=0.05)
ground('opal', (226, 226, 218), 1500, 540, cloud=0.02)
ground('brass', (186, 148, 88), 1410, 410)

# White card with a few lines of writing, and the paper label of a box.
k = 4
for name, x, y, rows in (('card', 1540, 410, 3), ('label', 1700, 410, 2)):
    h, w = 90, 130
    m = np.zeros((h * k, w * k), np.uint8)
    for i in range(rows):
        q, yy = 18.0, 24 + 20 * i
        while q < w - 24:
            e = min(q + rng.uniform(5, 18), w - 18)
            cv2.line(m, (round(q * k), round((yy + rng.uniform(-1, 1)) * k)), (round(e * k), round((yy + rng.uniform(-1, 1)) * k)), 255, 4, cv2.LINE_AA)
            q = e + rng.uniform(3, 6)
    im = rgb(242, 238, 226) * (1 + 0.01 * noise(h, w, 14))[..., None]
    place(name, over(im, cv2.resize(m, (w, h), interpolation=cv2.INTER_AREA) * 0.6, (84, 76, 74)), x, y)

# The little relief in its dark frame, laid flat and traced.
traced = json.loads((root / 'tools/storefront/siegel_relief.json').read_text())
W, H = traced['size']
tone = np.zeros((H, W), np.float32)
steps = [0.0, *traced['levels'], 1.0]
for i, rings in enumerate(traced['rings']):
    m = np.zeros((H * k, W * k), np.uint8)
    cv2.fillPoly(m, [np.int32((np.float32(r).reshape(-1, 2) - 1) * k * 16) for r in rings], 255, cv2.LINE_AA, 4)
    tone += cv2.resize(m, (W, H), interpolation=cv2.INTER_AREA).astype(np.float32) / 255 * (steps[i + 2] - steps[i]) / 2
tone = cv2.GaussianBlur(tone, (0, 0), 3)
beaten = tone + 0.03 * noise(H, W, 2.4) + 0.02 * noise(H, W, 0.8)
place('relief', rgb(52, 47, 44) * (1 - np.clip(beaten, 0, 1))[..., None] + rgb(222, 214, 196) * np.clip(beaten, 0, 1)[..., None], 780, 1110)

def shaded(im):
    """Heavy shadowed lids, half shut, and small quiet lips, as the plate shows."""
    h, w = im.shape[:2]
    old = np.zeros((h, w), np.uint8)
    cv2.rectangle(old, (34, 122), (206, 178), 255, -1)
    cv2.rectangle(old, (88, 196), (152, 254), 255, -1)
    skin = cv2.inpaint(np.uint8(np.clip(im, 0, 255)), old, 5, cv2.INPAINT_TELEA)
    im = cv2.GaussianBlur(skin, (0, 0), 6).astype(np.float32) * (1 + 0.006 * noise(h, w, 1.5))[..., None]
    f = 8

    def layer(draw, soft):
        m = np.zeros((h * f, w * f), np.uint8)
        draw(m)
        return cv2.GaussianBlur(cv2.resize(m, (w, h), interpolation=cv2.INTER_AREA), (0, 0), soft)

    def at(*q):
        return np.int32(np.float32(q) * f)

    for s in (-1, 1):
        def side(*q):
            return at(*[(120 + s * (22 + 1.3 * (a - 22)), b + 0.09 * (a - 22)) for a, b in q])
        im = over(im, layer(lambda m: cv2.fillPoly(m, [side((22, 154), (30, 143), (46, 141), (62, 148), (70, 159), (58, 165), (40, 167), (26, 163))], 255), 3.2) * 0.8, (92, 66, 58))
        im = over(im, layer(lambda m: cv2.fillPoly(m, [side((24, 162), (34, 164.5), (47, 165.5), (60, 163.5), (72, 158), (62, 168), (47, 170.5), (33, 168.5))], 255), 0.7) * 0.95, (38, 28, 28))
        im = over(im, layer(lambda m: cv2.polylines(m, [side((21, 141), (32, 133), (46, 130), (60, 134), (73, 143))], False, 255, 9), 0.6) * 0.8, (74, 52, 44))
        im = over(im, layer(lambda m: cv2.ellipse(m, tuple(int(q) for q in at(120 + s * 52, 200)), (18 * f, 13 * f), 0, 0, 360, 255, -1), 9) * 0.16, (196, 104, 88))
    im = over(im, layer(lambda m: cv2.fillPoly(m, [at((101, 243), (113, 236.5), (120, 238.5), (127, 236.5), (139, 243), (129, 250), (120, 251.5), (111, 250))], 255), 0.9) * 0.8, (168, 74, 66))
    im = over(im, layer(lambda m: cv2.polylines(m, [at((101, 243), (113, 242.5), (120, 243.5), (127, 242.5), (139, 243))], False, 255, 7), 0.5) * 0.8, (92, 34, 34))
    return im


# Face, skin, hair and shoes of Fourrures MAX.
old = np.asarray(Image.open(root / 'src/max.webp').convert('RGB'))
regions = json.loads((root / 'tools/storefront/max.json').read_text())
for name, x, y, colour in (('face', 1108, 1356, None), ('wax', 1362, 1356, None), ('hose', 1496, 1356, None), ('shoe', 1630, 1356, (188, 186, 180)), ('hair', 1108, 1700, (56, 39, 32))):
    a, b, c, d = (round(q * S) for q in regions[name])
    im = old[b : b + d, a : a + c].astype(np.float32)
    if name == 'face':
        im = shaded(im)
    if colour:
        tone = im.mean(2, keepdims=True)
        im = rgb(*colour) * np.clip(0.5 + 0.5 * tone / tone.mean(), 0.45, 1.35)
    place(name, im, x, y)

Image.fromarray(atlas).save(root / 'src/siegel.webp', quality=90, method=6, exact=True)
(root / 'tools/storefront/siegel.json').write_text(json.dumps({k: [round(q / S, 6) for q in v] for k, v in rects.items()}, indent=1) + '\n')
