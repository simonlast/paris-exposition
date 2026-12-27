"""Draw the hide, paint, glass and leathers of Chaussures Cécil as one atlas.

Writes src/places/bridge/shops/cecil.webp and tools/storefront/cecil.json (regions). Tones follow the
report plate XXI. Hues are inferred, since the plate is grey.
Usage: python tools/storefront/cecil_prints.py
"""
import json
from pathlib import Path

import cv2
import numpy as np
from PIL import Image

root = Path(__file__).resolve().parents[2]
S = 2048
atlas = np.zeros((S, S, 3), np.uint8)
atlas[:] = (60, 48, 42)
rects = {}
rng = np.random.default_rng(1925)


def blur(a, x, y=None):
    return cv2.GaussianBlur(a.astype(np.float32), (0, 0), x, sigmaY=y or x)


def noise(h, w, x, y=None):
    n = blur(rng.normal(size=(h, w)), x, y)
    return (n / n.std())[..., None]


def place(name, im, x, y):
    h, w = im.shape[:2]
    if x + w > S or y + h > S:
        raise ValueError(name)
    for k, (a, b, c, d) in rects.items():
        if x < a + c and a < x + w and y < b + d and b < y + h:
            raise ValueError(f'{name} covers {k}')
    atlas[y : y + h, x : x + w] = np.clip(im, 0, 255).astype(np.uint8)
    rects[name] = [x, y, w, h]


def tone(h, w, colour, *grain):
    im = np.ones((h, w, 1), np.float32)
    for depth, *spread in grain:
        im = im + depth * noise(h, w, *spread)
    return np.float32(colour) * im


# The wall. The plate shows a dark skin with fine pale flecks and soft clouds,
# such as stained and waxed leather. One metre to the tile.
def hide(n=1000):
    im = tone(n, n, (47, 35, 32), (0.07, 0.8), (0.07, 5), (0.09, 34), (0.07, 110))
    pores = np.clip(noise(n, n, 1.1) - 2.0, 0, 1) * np.clip(1 + 0.6 * noise(n, n, 26), 0, 2)
    im += np.float32((58, 48, 42)) * pores
    dark = np.clip(noise(n, n, 1.3) - 2.1, 0, 1)
    return im * (1 - 0.6 * dark)


place('hide', hide(), 0, 0)
# Acid-ground glass: pale, very even, with a breath of cloud.
place('frost', tone(500, 500, (196, 193, 182), (0.012, 0.7), (0.012, 40)), 1004, 0)
place('cream', tone(500, 500, (224, 212, 186), (0.02, 0.7), (0.02, 6, 30), (0.025, 60)), 1508, 0)
place('frame', tone(500, 200, (50, 37, 31), (0.06, 0.7), (0.16, 1.2, 40), (0.05, 30)), 1004, 504)
place('deal', tone(500, 300, (186, 166, 134), (0.025, 0.7), (0.05, 1.6, 90), (0.05, 14, 160), (0.03, 50)), 1208, 504)
place('bronze', tone(300, 300, (56, 46, 37), (0.07, 0.8), (0.12, 6), (0.1, 30)), 1512, 504)
place('gilt', tone(200, 200, (158, 138, 104), (0.05, 0.8), (0.08, 8)), 1816, 504)
place('dark', tone(200, 200, (15, 12, 11), (0.08, 1), (0.08, 20)), 1816, 708)


# Back of the case: a lamp shines down on the right of a grey felt.
def felt(h, w):
    y, x = np.mgrid[0:h, 0:w].astype(np.float32)
    x, y = x / w, y / h
    glow = np.exp(-(((x - 0.76) / 0.2) ** 2 + ((y - 0.72) / 0.3) ** 2)) + 0.5 * np.exp(
        -(((x - 0.72) / 0.36) ** 2 + ((y - 0.8) / 0.42) ** 2)
    )
    shade = 0.34 + 0.72 * np.clip(glow, 0, 1.1)
    # The upper right corner stays dark behind the shade of the lamp.
    shade *= 1 - 0.62 * np.exp(-(((x - 0.72) / 0.3) ** 2 + ((y - 0.18) / 0.26) ** 2))
    return tone(h, w, (206, 192, 164), (0.03, 0.7), (0.02, 20)) * shade[..., None]


place('felt', felt(640, 480), 0, 1004)
place('board', tone(300, 300, (170, 156, 130), (0.03, 0.7), (0.03, 24)), 484, 1008)
place('kid', tone(300, 300, (222, 208, 180), (0.02, 0.7), (0.03, 9), (0.03, 40)), 788, 1008)
place('calf', tone(300, 300, (62, 38, 29), (0.05, 0.7), (0.1, 9), (0.08, 40)), 1092, 1008)
place('sole', tone(200, 200, (150, 112, 74), (0.05, 0.7), (0.08, 1.4, 30)), 1396, 1008)
place('opal', tone(200, 200, (255, 243, 214), (0.01, 9)), 1600, 1008)


# Dark kid with small pale stones, as the plate shows on the low evening shoe.
def beaded(n=300):
    im = tone(n, n, (34, 25, 27), (0.12, 0.8), (0.1, 12))
    m = np.zeros((n, n), np.uint8)
    for r in range(15):
        for q in range(15):
            at = (int(10 + 20 * q + 10 * (r % 2) + rng.normal(0, 1)), int(10 + 20 * r + rng.normal(0, 1)))
            cv2.circle(m, at, int(rng.integers(3, 5)), 255, -1, cv2.LINE_AA)
    k = m[..., None].astype(np.float32) / 255
    return im * (1 - k) + np.float32((206, 192, 166)) * k


place('beaded', beaded(), 484, 1312)

# The card. Its writing is too fine to read in the plate, so it stays a blank
# sheet with a faint grey line.
card = tone(280, 160, (238, 231, 214), (0.01, 0.8))
card[92:95, 40:120] *= 0.82
place('card', card, 788, 1312)

Image.fromarray(atlas).save(root / 'src/places/bridge/shops/cecil.webp', quality=90, method=6)
(root / 'tools/storefront/cecil.json').write_text(
    json.dumps({k: [round(q / S, 6) for q in v] for k, v in rects.items()}, indent=1) + '\n'
)
