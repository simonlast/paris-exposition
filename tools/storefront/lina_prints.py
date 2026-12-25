"""Draw the cloths of Lina Mouton as one atlas.

Writes src/places/bridge/shops/lina.webp and tools/storefront/lina.json (regions). The autochrome
A47154 gives the hues: ivory white, rose with a lilac shade, a browner mauve, a
grey blue, auburn hair and a dark brown room. Weaves and stitches are inferred.
Face, skin, hair, stockings and shoes come from the atlas of Becker fils.
Usage: python tools/storefront/lina_prints.py
"""
import json
from pathlib import Path

import cv2
import numpy as np
from PIL import Image

root = Path(__file__).resolve().parents[2]
S = 2048
atlas = np.zeros((S, S, 4), np.uint8)
atlas[:] = (60, 50, 44, 255)
rects = {}
rng = np.random.default_rng(1925)
rgb = lambda *c: np.float32(c)[None, None]
k = 3


def noise(h, w, x, y=None):
    n = cv2.GaussianBlur(rng.normal(size=(h, w)).astype(np.float32), (0, 0), x, sigmaY=y or x)
    return n / n.std()


def place(name, im, x, y, alpha=None, inset=0):
    h, w = im.shape[:2]
    if x + w > S or y + h > S:
        raise ValueError(name)
    for q, (a, b, c, d) in rects.items():
        if x < a + c and a < x + w and y < b + d and b < y + h:
            raise ValueError(f'{name} covers {q}')
    atlas[y : y + h, x : x + w, :3] = np.clip(im, 0, 255).astype(np.uint8)
    if alpha is not None:
        atlas[y : y + h, x : x + w, 3] = np.clip(alpha, 0, 255).astype(np.uint8)
    rects[name] = [x + inset, y + inset, w - 2 * inset, h - 2 * inset]


def over(im, mask, colour):
    a = mask[..., None].astype(np.float32) / 255
    return im * (1 - a) + np.float32(colour) * a


def small(m, w, h):
    return cv2.resize(m, (w, h), interpolation=cv2.INTER_AREA)


def silk(h, w, dark, light, sharp=1.2, wide=10):
    """Soft folds of a lustrous cloth, long in the direction of its fall."""
    n = 0.8 * noise(h, w, wide, 120) + 0.2 * noise(h, w, 2, 60)
    t = 1 / (1 + np.exp(-sharp * n))
    im = rgb(*dark) * (1 - t)[..., None] + rgb(*light) * t[..., None]
    return im * (1 + 0.018 * noise(h, w, 0.6))[..., None]


# Crêpe de Chine of the white dress, with rows of drawn thread near its hem.
h, w = 760, 420
im = silk(h, w, (214, 209, 198), (246, 242, 232), 1.0, 9)
s = np.zeros((h * k, w * k), np.uint8)
for y0 in (560, 640):
    for d in (0, 13):
        cv2.line(s, (0, (y0 + d) * k), (w * k, (y0 + d) * k), 120, k, cv2.LINE_AA)
    for x in range(0, w, 7):
        cv2.line(s, (x * k, y0 * k), (round((x + 3.5) * k), (y0 + 13) * k), 170, k, cv2.LINE_AA)
        cv2.line(s, ((x + 7) * k, y0 * k), (round((x + 3.5) * k), (y0 + 13) * k), 170, k, cv2.LINE_AA)
place('white', over(im, small(s, w, h) * 0.6, (168, 162, 152)), 0, 0)
place('satin', silk(420, 240, (190, 184, 172), (252, 248, 238), 1.6, 12), 424, 0)

# Tulle: a fine six-sided net. From a few steps away it closes to a haze.
h, w = 512, 512
yy, xx = np.mgrid[0 : h * k, 0 : w * k].astype(np.float32) / k
p = 2 * np.pi / 8
net = np.maximum.reduce([np.abs(np.cos(p * (xx * np.cos(a) + yy * np.sin(a)) / 2)) for a in (0.0, np.pi / 3, 2 * np.pi / 3)])
thread = cv2.resize(np.clip((net - 0.955) / 0.045, 0, 1) * 255, (w, h), interpolation=cv2.INTER_AREA)
# Alpha is the share of the view it covers, more where it gathers.
cover = np.clip(178 + 0.2 * thread + 17 * noise(h, w, 11, 110), 120, 232)
place('tulle', rgb(247, 245, 238) * (1 + 0.012 * noise(h, w, 3))[..., None], 668, 0, cover, 4)

# Rose taffeta with its lilac shade, and a petal hem edged in silk cord.
place('rose', silk(560, 420, (192, 154, 158), (236, 208, 206), 1.1, 12), 0, 764)
place('petal', silk(300, 256, (200, 162, 165), (242, 216, 211), 1.0, 14), 424, 764)
place('cord', silk(120, 120, (222, 186, 180), (250, 226, 216), 1, 5), 684, 764)
# Browner mauve georgette with a lighter flounce. Its folds are in the cloth, not in the print.
place('mauve', silk(560, 420, (124, 100, 103), (144, 118, 119), 0.8, 9), 0, 1328)
place('flounce', silk(240, 256, (168, 134, 130), (186, 152, 146), 0.8, 8), 424, 1068)
place('ribbon', silk(160, 120, (82, 68, 80), (140, 120, 134), 1.5, 8), 684, 888)
# Grey blue wool crêpe, and a dark velvet band at its hem.
place('grey', silk(560, 420, (112, 118, 126), (128, 134, 142), 0.8, 12), 424, 1328)
place('band', rgb(38, 34, 38) * (1 + 0.1 * noise(160, 160, 0.8, 3) + 0.12 * noise(160, 160, 14))[..., None], 684, 1068)

# The room: brown velvet hangings and a fitted carpet, both plain.
h, w = 640, 512
im = rgb(66, 50, 40) * (1 + 0.07 * noise(h, w, 0.7, 2.4) + 0.1 * noise(h, w, 26, 70))[..., None]
place('hanging', im, 1184, 0, None, 4)
im = rgb(122, 108, 88) * (1 + 0.075 * noise(h, w, 0.9) + 0.035 * noise(h, w, 5) + 0.05 * noise(h, w, 50))[..., None]
place('carpet', im, 1184, 644, None, 4)
place('hatfelt', rgb(40, 36, 42) * (1 + 0.09 * noise(160, 160, 0.9) + 0.06 * noise(160, 160, 12))[..., None], 848, 1068)
place('leaf', rgb(104, 118, 84) * (1 + 0.1 * noise(120, 120, 2, 10))[..., None], 808, 764)
place('blossom', rgb(236, 206, 196) * (1 + 0.05 * noise(120, 120, 3) + 0.05 * noise(120, 120, 18))[..., None], 932, 764)
place('pearl', rgb(240, 232, 214) * (1 + 0.02 * noise(60, 60, 8))[..., None], 1056, 764)
place('sole', rgb(150, 128, 104) * (1 + 0.04 * noise(60, 60, 3))[..., None], 1120, 764)
place('wood', rgb(84, 60, 44) * (1 + 0.12 * noise(160, 160, 40, 1.2))[..., None], 1012, 1068)

old = np.asarray(Image.open(root / 'src/places/bridge/shops/becker.webp').convert('RGB'))
regions = json.loads((root / 'tools/storefront/becker.json').read_text())
tints = {
    # name: source, column, row, colour
    'face': ('face', 1700, 0, None),
    'wax': ('wax', 1700, 334, None),
    'auburn': ('hair', 1700, 458, (98, 62, 44)),
    'brown': ('hair', 1700, 702, (70, 48, 38)),
    'fair': ('hair', 1700, 946, (156, 122, 84)),
    'hose': ('hose', 1700, 1190, (232, 224, 208)),
    'shoe': ('shoe', 1700, 1434, (238, 232, 220)),
    'dark': ('shoe', 1824, 1434, (44, 38, 40)),
}
for name, (source, x, y, to) in tints.items():
    a, b, c, d = (round(q * S) for q in regions[source])
    im = old[b : b + d, a : a + c].astype(np.float32)
    if to:
        tone = im.mean(2, keepdims=True)
        im = rgb(*to) * np.clip(0.5 + 0.5 * tone / tone.mean(), 0.45, 1.35)
    place(name, im, x, y)

Image.fromarray(atlas, 'RGBA').save(root / 'src/places/bridge/shops/lina.webp', quality=90, method=6, exact=True)
(root / 'tools/storefront/lina.json').write_text(
    json.dumps({n: [round(q / S, 6) for q in v] for n, v in rects.items()}, indent=1) + '\n'
)
