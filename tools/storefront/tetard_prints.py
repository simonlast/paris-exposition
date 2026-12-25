"""Print the surfaces of Tétard Frères into src/places/bridge/shops/tetard.webp and tetard.json.

Plain metals and grounds, and the little trade diamond on the door, redrawn from
MAD EALP 0 221. No photograph is copied. The colours are inferred.
"""

import json
from pathlib import Path

import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFont

here = Path(__file__).resolve().parent
S, used = 1024, 540
atlas = np.zeros((used, S, 3), np.uint8)
rects = {}
rng = np.random.default_rng(21)


def ground(w, h, colour, *grains):
    im = np.ones((h, w, 1), np.float32) * np.float32(colour)
    for amount, size, along in grains:
        n = rng.normal(0, 1, (h, w)).astype(np.float32)
        n = cv2.GaussianBlur(n, (0, 0), size, sigmaY=along or size, borderType=cv2.BORDER_REFLECT)
        im *= 1 + amount * (n / n.std())[..., None]
    return im


def place(name, im, x, y):
    h, w = im.shape[:2]
    # Two pixels of bleed keep the neighbours out of the smaller sizes.
    atlas[y : y + h, x : x + w] = np.clip(im, 0, 255)
    rects[name] = (x + 2, y + 2, w - 4, h - 4)


plain = {
    "iron": ((100, 98, 95), (0.07, 1.6, 2), (0.06, 0.8, None)),
    "bark": ((94, 92, 89), (0.2, 1.3, 2.4), (0.12, 0.8, None)),
    "silver": ((214, 211, 203), (0.012, 9, None)),
    "white": ((232, 228, 217), (0.03, 5, None), (0.02, 1, 6)),
    "crystal": ((232, 238, 238), (0.01, 9, None)),
    "lacquer": ((26, 23, 22), (0.06, 9, None)),
    "ivory": ((228, 216, 190), (0.02, 9, None)),
    "leaf": ((66, 84, 48), (0.2, 4, None)),
    "petal": ((226, 214, 206), (0.06, 4, None)),
    "steel": ((84, 83, 80), (0.05, 6, None), (0.04, 0.8, None)),
}
for i, (name, (colour, *grains)) in enumerate(plain.items()):
    place(name, ground(124, 124, colour, *grains), 2 + 128 * (i % 5), 2 + 128 * (i // 5))
# Canvas stretched behind the ironwork.
weave = ground(380, 380, (214, 206, 190), (0.02, 40, None), (0.014, 0.8, None))
weave *= (1 + 0.004 * np.sin(np.arange(380) * np.pi / 1.5))[:, None, None]
place("canvas", weave, 642, 2)


def diamond():
    k = 4
    w, h = 100 * k, 70 * k
    im = Image.new("RGB", (w, h), (18, 17, 16))
    d = ImageDraw.Draw(im)
    white = (232, 226, 210)
    # The plate, in its own pixels round the middle of the diamond (1003, 994).
    p = lambda x, y: ((x + 50) * k, (y + 35) * k)
    d.line([p(-49, 0), p(0, -33), p(49, 0), p(0, 33), p(-49, 0), p(0, -33)], white, int(1.4 * k), joint="curve")
    d.polygon([p(*q) for q in [(-15, -5), (15, -5), (13, 1), (8, 5), (-8, 5), (-13, 1)]], white)
    d.polygon([p(*q) for q in [(-14, -6.4), (14, -6.4), (9, -10.5), (3, -12.5), (-3, -12.5), (-9, -10.5)]], white)
    d.ellipse([*p(-2, -16.5), *p(2, -12.5)], white)
    d.rectangle([*p(-7, 5.4), *p(7, 7)], white)
    for s in (-1, 1):
        d.line([p(s * 14, -4), p(s * 20, -7), p(s * 23, -5), p(s * 20, -2.6), p(s * 14, -1)], white, int(1.5 * k), joint="curve")
    font = lambda n: ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", n)

    def write(text, start, end, size):
        # One letter after another down or up the edge, each turned with it.
        a = np.degrees(np.arctan2(end[1] - start[1], end[0] - start[0]))
        n = len(text)
        for i, c in enumerate(text):
            t = i / (n - 1)
            small = c.islower()
            tile = Image.new("L", (40, 40))
            ImageDraw.Draw(tile).text((20, 20), c, 255, font(int(size * (0.8 if small else 1))), anchor="mm")
            tile = tile.rotate(-a, resample=Image.BICUBIC)
            x, y = p(start[0] + (end[0] - start[0]) * t, start[1] + (end[1] - start[1]) * t - (1.5 if small else 0))
            im.paste(white, (int(x) - 20, int(y) - 20), tile)

    write("ORFEVrie", (-36, 2.5), (-4, 23), 6.4 * k)
    write("ARGENT", (6, 22), (36, 2.5), 6.4 * k)
    return np.float32(im)


place("diamond", diamond(), 2, 256)
Image.fromarray(atlas).save(here.parents[1] / "src/places/bridge/shops/tetard.webp", quality=88, method=6)
at = {n: [round(x / S, 6), round(y / used, 6), round(w / S, 6), round(h / used, 6)] for n, (x, y, w, h) in rects.items()}
(here / "tetard.json").write_text(json.dumps(at, indent=1) + "\n")
