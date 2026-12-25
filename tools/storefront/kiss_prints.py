"""Draw the finishes of Paul Kiss's shop as one atlas.

Writes src/places/bridge/shops/kiss.webp and tools/storefront/kiss.json (regions). The plates are
black and white, so hues are inferred: iron as in the surviving grille, marble,
oak and velvet from their tone. Usage: python3 tools/storefront/kiss_prints.py
"""

import json
from pathlib import Path

import cv2
import numpy as np

root = Path(__file__).resolve().parents[2]
S = 2048
atlas = np.full((S, S, 3), 90, np.uint8)
rects = {}
rng = np.random.default_rng(15)


def noise(h, w, x, y=None):
    n = cv2.GaussianBlur(rng.normal(size=(h + 80, w + 80)).astype(np.float32), (0, 0), x, sigmaY=y or x)
    n = n[40:-40, 40:-40]
    return n / n.std()


def place(name, im, x, y):
    h, w = im.shape[:2]
    atlas[y : y + h, x : x + w] = np.clip(im, 0, 255).astype(np.uint8)
    rects[name] = [x / S, y / S, w / S, h / S]


def tone(rgb, h, w, *layers):
    f = 1 + sum(a * noise(h, w, *s) for a, *s in layers)
    return np.float32(rgb) * f[..., None]


def hammered(rgb, h, w, step, deep):
    """Overlapping hammer marks: each is a shallow dish that glints on one side."""
    y, x = np.mgrid[0:h, 0:w].astype(np.float32)
    n = int(1.3 * h * w / step**2)
    px, py = rng.uniform(0, w, n), rng.uniform(0, h, n)
    size = rng.uniform(0.7, 1.3, n)
    near, own = np.full((h, w), 1e9, np.float32), np.zeros((h, w), np.int32)
    for i in range(n):
        d = ((x - px[i]) ** 2 + (y - py[i]) ** 2) / size[i] ** 2
        own[d < near] = i
        near = np.minimum(near, d)
    a = rng.normal(-1.9, 0.6, n)
    side = (np.cos(a)[own] * (x - px[own]) + np.sin(a)[own] * (y - py[own])) / step
    glint = np.clip(side * 1.6 + 0.25 * rng.normal(size=n)[own], -1, 1)
    f = 1 + deep * (0.8 * glint + 1.5 * np.clip(glint, 0, 1) ** 3) + 0.05 * noise(h, w, 0.8) + 0.03 * noise(h, w, 24)
    return np.float32(rgb) * cv2.GaussianBlur(f, (0, 0), 0.6)[..., None]


# Iron: dark and waxed for the ornament, scraped bright on the flat bars.
place("wrought", hammered((122, 116, 106), 252, 252, 24, 0.12), 512, 1024)
place("iron", hammered((78, 73, 67), 252, 252, 24, 0.12), 0, 0)
place("steel", hammered((140, 134, 124), 508, 508, 34, 0.13), 0, 1024)
place("letter", hammered((46, 43, 41), 252, 252, 20, 0.14), 0, 256)
# The colour plate shows the clusters beside the name as orange brown and cream.
place("copper", hammered((146, 84, 52), 124, 124, 14, 0.2), 512, 0)
place("rose", hammered((178, 116, 78), 124, 124, 14, 0.18), 640, 0)
place("brass", hammered((178, 150, 92), 124, 124, 12, 0.16), 768, 0)


def veined(ground, vein, h, w, count, wide):
    im = tone(ground, h, w, (0.06, 18), (0.03, 3))
    mask = np.zeros((h, w), np.float32)
    for _ in range(count):
        p, a = rng.uniform(0, [w, h]), rng.uniform(0, 6.28)
        pts = [p]
        for _ in range(26):
            a += rng.normal() * 0.42
            pts.append(pts[-1] + 9 * np.array([np.cos(a), np.sin(a)]))
        cv2.polylines(mask, [np.int32(pts)], False, float(rng.uniform(0.3, 1)), int(rng.integers(1, wide)), cv2.LINE_AA)
    mask = cv2.GaussianBlur(mask, (0, 0), 0.8)[..., None]
    return im * (1 - mask) + np.float32(vein) * mask


place("marble", veined((214, 205, 188), (150, 138, 122), 252, 252, 16, 3), 512, 128)
place("portor", veined((34, 31, 31), (176, 142, 84), 252, 252, 12, 3), 768, 128)
place("grey", veined((140, 134, 126), (196, 190, 178), 124, 252, 9, 3), 512, 384)
glow = tone((250, 226, 184), 124, 252, (0.06, 14, 20), (0.02, 4))
place("alabaster", glow, 768, 384)

yy, xx = np.mgrid[0:764, 0:1020].astype(np.float32)
figure = 2.2 * noise(764, 1020, 150, 16) + 0.5 * noise(764, 1020, 40, 5)
grain = 0.055 * np.sin(yy / 6 + figure) + 0.03 * np.sin(yy / 2.1 + 2 * figure)
pores = np.clip(noise(764, 1020, 9, 0.7) - 1.1, 0, 1) * 0.16
place("oak", np.float32((156, 118, 78)) * (1 + grain - pores + 0.03 * noise(764, 1020, 70, 14) + 0.015 * noise(764, 1020, 1))[..., None], 1024, 0)
place("velvet", tone((88, 78, 60), 252, 252, (0.03, 26), (0.03, 0.7), (0.02, 3)), 512, 512)
place("wall", tone((228, 217, 192), 252, 252, (0.012, 30), (0.01, 2)), 768, 512)

# Thick mottled glass with a darker trail of leaves, as on the 1925 plate.
h, w = 508, 1020
v = np.linspace(0, 1, h)[:, None]
g = np.float32((168, 146, 104)) * v[..., None] + np.float32((88, 70, 54)) * (1 - v)[..., None]
g = g * (1 + 0.08 * noise(h, w, 18, 7) + 0.07 * noise(h, w, 4.8, 2) + 0.05 * noise(h, w, 1.6, 0.8))[..., None]
for i in range(95):
    x, y, a = rng.uniform(0, w), rng.uniform(80, 430), rng.uniform(0, 3.14)
    q = np.linspace(0, 2 * np.pi, 20)
    long, wide = rng.uniform(22, 40), rng.uniform(6, 12)
    turn = np.array([[np.cos(a), np.sin(a)], [-np.sin(a), np.cos(a)]])
    sprig = np.stack([long * np.cos(q), wide * np.sin(q)], 1) @ turn
    ink = np.zeros((h, w), np.float32)
    for lap in (-w, 0, w):
        cv2.fillPoly(ink, [np.int32(sprig * [1, 0.42] + [x + lap, y])], 1, cv2.LINE_AA)
    g = g * (1 - 0.34 * cv2.GaussianBlur(ink, (0, 0), 0.9)[..., None])
place("glass", g, 1024, 768)
place("floor", tone((112, 88, 66), 252, 252, (0.05, 1, 1), (0.05, 20)), 512, 768)
place("mirror", tone((150, 152, 150), 124, 124, (0.05, 30)), 768, 768)

cv2.imwrite(str(root / "src/places/bridge/shops/kiss.webp"), cv2.cvtColor(atlas, cv2.COLOR_RGB2BGR), [cv2.IMWRITE_WEBP_QUALITY, 90])
(root / "tools/storefront/kiss.json").write_text(json.dumps({k: [round(x, 5) for x in r] for k, r in rects.items()}, indent=2) + "\n")
print(len(rects), "regions")
