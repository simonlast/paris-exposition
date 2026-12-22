"""Draw the finishes of the Hébrard window as one atlas.

Writes tools/storefront/hebrard/hebrard.webp and tools/storefront/hebrard.json. The vase band follows
plate XXXI of the 1925 report, volume V. The relief is the Metropolitan Museum's
own CC0 photograph of a bronze Hébrard cast in 1920 (29.100.422), with a brown
patina laid over its greys. Usage: python3 tools/storefront/hebrard_prints.py relief.jpg
"""

import json
import sys
from pathlib import Path

import cv2
import numpy as np

root = Path(__file__).resolve().parents[2]
S = 2048
atlas = np.full((S, S, 3), 90, np.uint8)
rects = {}
rng = np.random.default_rng(1925)


def noise(h, w, x, y=None):
    n = cv2.GaussianBlur(rng.normal(size=(h + 160, w + 160)).astype(np.float32), (0, 0), x, sigmaY=y or x)[80:-80, 80:-80]
    return n / n.std()


def place(name, im, x, y):
    h, w = im.shape[:2]
    atlas[y : y + h, x : x + w] = np.clip(im, 0, 255).astype(np.uint8)
    # Keep clear of the rim, where smaller sizes of the atlas mix neighbours.
    rects[name] = [(x + 8) / S, (y + 8) / S, (w - 16) / S, (h - 16) / S]


def tone(rgb, h, w, *layers):
    return np.float32(rgb) * (1 + sum(a * noise(h, w, *s) for a, *s in layers))[..., None]


def dimples(h, w, step):
    """Light on fine hammer marks, each a shallow dish."""
    y, x = np.mgrid[0:h, 0:w].astype(np.float32)
    f = np.zeros((h, w), np.float32)
    near = np.full((h, w), 1e9, np.float32)
    for _ in range(int(1.4 * h * w / step**2)):
        px, py, r = rng.uniform(0, w), rng.uniform(0, h), step * rng.uniform(0.8, 1.3)
        a, b, c, d = int(max(0, px - 2 * r)), int(min(w, px + 2 * r)), int(max(0, py - 2 * r)), int(min(h, py + 2 * r))
        dx, dy = x[c:d, a:b] - px, y[c:d, a:b] - py
        q = (dx**2 + dy**2) / r**2
        win = q < near[c:d, a:b]
        near[c:d, a:b][win] = q[win]
        f[c:d, a:b][win] = ((-0.4 * dx - 0.9 * dy) / r)[win]
    return cv2.GaussianBlur(np.clip(f, -1, 1), (0, 0), 1)


H = dimples(508, 508, 15)
copper = np.float32((236, 184, 152)) * (1 + 0.13 * H + 0.16 * noise(508, 508, 34) + 0.05 * noise(508, 508, 2.5))[..., None]
place("copper", copper, 0, 0)
place("silver", np.float32((244, 240, 230)) * (1 + 0.1 * H[::-1] + 0.06 * noise(508, 508, 26) + 0.02 * noise(508, 508, 1))[..., None], 512, 0)
place("patina", np.float32((186, 138, 114)) * (1 + 0.13 * H[:, ::-1] + 0.12 * noise(508, 508, 22) + 0.05 * noise(508, 508, 2))[..., None], 1024, 0)
place("bronze", tone((96, 74, 46), 508, 508, (0.09, 20), (0.05, 2, 9)), 1536, 0)

# Shoulder of the vase, unrolled: two silver ribbons that cross eight times,
# with three upright bars between every other crossing.
h, w = 252, 2044
x = np.arange(w, dtype=np.float32)[None] / w * 4
y = np.linspace(0, 1, h, dtype=np.float32)[:, None]
base = np.float32((222, 166, 134)) * (1 + 0.07 * noise(h, w, 14) + 0.06 * noise(h, w, 3))[..., None]
ink = np.zeros((h, w, 1), np.float32)
edge = np.zeros((h, w, 1), np.float32)
silver = np.float32((244, 239, 226)) * (1 + 0.09 * noise(h, w, 18) + 0.06 * noise(h, w, 3))[..., None]
wide = 0.165
for side in (1, -1):
    c = 0.5 + side * 0.32 * np.sin(2 * np.pi * (x + 0.125) - np.pi / 4)
    slope = np.sqrt(1 + (0.32 * 2 * np.pi * np.cos(2 * np.pi * (x + 0.125) - np.pi / 4) * h / (w / 4)) ** 2)
    d = np.abs(y - c) / slope
    s = np.clip((wide - d) * 90, 0, 1)[..., None]
    e = np.exp(-(((d - wide) * 60) ** 2))[..., None]
    ink = np.maximum(ink * (1 - e * 0.9), s)
    edge = np.maximum(edge * (1 - s), e)
for k in range(4):
    for off in (-0.046, 0, 0.046):
        d = np.abs(((x - k - 0.25 - off + 2) % 4) - 2)
        s = np.clip((0.015 - d) * 260, 0, 1)[..., None] * np.ones((h, 1, 1), np.float32)
        e = np.exp(-(((d - 0.016) * 260) ** 2))[..., None] * np.ones((h, 1, 1), np.float32)
        ink, edge = np.maximum(ink * (1 - e), s), np.maximum(edge * (1 - s), e)
place("ribbon", (base * (1 - ink) + silver * ink) * (1 - 0.72 * edge), 0, 512)

# The band below it: copper with raised wandering lines.
line = np.zeros((h, w), np.float32)
for i in range(26):
    c = (i + 0.5) * w / 26 + rng.normal() * 9
    yy = np.arange(h)
    path = c + np.cumsum(cv2.GaussianBlur(rng.normal(size=(h, 1)).astype(np.float32), (0, 0), 9)[:, 0]) * 1.1
    cv2.polylines(line, [np.int32(np.stack([path, yy], 1) * 16)], False, 1.0, int(rng.integers(3, 6)), cv2.LINE_AA, 4)
glow = cv2.GaussianBlur(line, (0, 0), 1.2)
shade = cv2.GaussianBlur(np.roll(line, 4, 1), (0, 0), 2)
band = np.float32((214, 154, 124)) * (1 + 0.1 * noise(h, w, 12) + 0.08 * noise(h, w, 3) - 0.35 * shade)[..., None]
place("wander", band * (1 - glow[..., None] * 0.8) + np.float32((248, 214, 186)) * glow[..., None] * 0.8, 0, 768)

# A footed copper bowl by the same maker carries a silver zigzag.
h2 = 124
xx, yy = np.mgrid[0:h2, 0:w].astype(np.float32)[::-1]
tooth = np.abs(((xx / w * 14) % 1) - 0.5) * 2
s = np.clip((0.16 + 0.62 * tooth - yy / h2) * 22, 0, 1)[..., None]
dark = np.exp(-(((0.24 + 0.66 * tooth - yy / h2) * 9) ** 2))[..., None]
zig = np.float32((224, 166, 134)) * (1 + 0.08 * noise(h2, w, 12) + 0.05 * noise(h2, w, 2))[..., None] * (1 - 0.7 * dark)
place("zigzag", zig * (1 - s) + np.float32((244, 239, 228)) * (1 + 0.08 * noise(h2, w, 8))[..., None] * s, 0, 1024)


def seeds(rgb, dark, h, w, count, size, cloud=0.08, streak=0):
    """Glass with metal flecks and trapped air drawn through its thickness."""
    im = tone(rgb, h, w, (cloud, 26), (cloud * 0.6, 7, 7 + streak))
    m = np.zeros((h, w), np.float32)
    lit = np.zeros((h, w), np.float32)
    for _ in range(count):
        p = (int(rng.uniform(0, w)), int(rng.uniform(0, h)))
        r = max(1, int(rng.exponential(size)))
        cv2.ellipse(m, p, (r, r + int(rng.uniform(0, streak + 1))), 0, 0, 360, float(rng.uniform(0.3, 1)), -1, cv2.LINE_AA)
        if r > 1:
            cv2.circle(lit, (p[0] - r // 2, p[1] - r // 2), 1, 1.0, -1, cv2.LINE_AA)
    m = cv2.GaussianBlur(m, (0, 0), 0.7)[..., None]
    return im * (1 - m) + np.float32(dark) * m + 60 * lit[..., None]


place("ruby", seeds((112, 30, 26), (26, 16, 16), 380, 380, 1500, 2.2, 0.16, 12), 0, 1152)
place("smoke", seeds((206, 204, 190), (138, 126, 104), 380, 380, 2600, 0.9, 0.04), 384, 1152)
place("lilac", seeds((186, 184, 204), (150, 148, 172), 380, 380, 160, 1.4, 0.04), 768, 1152)
place("moss", seeds((104, 116, 62), (40, 46, 30), 380, 380, 1100, 1.6, 0.14, 4), 1152, 1152)
place("amber", seeds((170, 98, 38), (96, 40, 18), 380, 380, 420, 5, 0.2), 1536, 1152)
# Crackle: the hot skin was plunged in water and healed again.
c = np.full((380, 380), 0, np.float32)
for _ in range(210):
    p, a = rng.uniform(0, 380, 2), rng.uniform(0, 6.28)
    pts = [p]
    for _ in range(int(rng.integers(3, 9))):
        a += rng.normal() * 0.7
        pts.append(pts[-1] + 9 * np.array([np.cos(a), np.sin(a)]))
    cv2.polylines(c, [np.int32(pts)], False, float(rng.uniform(0.3, 1)), 1, cv2.LINE_AA)
crack = tone((204, 204, 210), 380, 380, (0.05, 14), (0.04, 3)) * (1 - 0.35 * c[..., None]) + 34 * np.roll(c, 1, 0)[..., None]
place("crackle", crack, 0, 1536)
# Brown and red ribbons wound over flecked glass, as on the bottle of 1926.
wound = seeds((190, 182, 160), (92, 70, 48), 380, 380, 2300, 1.4, 0.05)
gy, gx = np.mgrid[0:380, 0:380].astype(np.float32)
v = gy + 16 * np.sin(gx / 380 * 2 * np.pi) + 6 * noise(380, 380, 60, 12)
for lo, hi, col in ((0, 88, (70, 52, 38)), (88, 104, (124, 32, 26)), (104, 132, (60, 40, 32)), (132, 148, (136, 36, 28)), (148, 190, (56, 30, 28)), (190, 202, (150, 60, 40))):
    s = (np.clip((v - lo) / 2, 0, 1) * np.clip((hi - v) / 2, 0, 1))[..., None]
    wound = wound * (1 - s) + tone(col, 380, 380, (0.12, 9, 2), (0.08, 1)) * s
place("wound", wound, 384, 1536)

# Interior: ribbed silk, ebony veneer and a thick carpet.
yy, xx = np.mgrid[0:508, 0:508].astype(np.float32)
rib = 0.035 * np.sin(yy * np.pi / 2) + 0.03 * noise(508, 508, 12, 0.8) + 0.02 * noise(508, 508, 0.8, 5)
place("silk", np.float32((156, 149, 126)) * (1 + rib + 0.012 * noise(508, 508, 60))[..., None], 1152, 1536)
fig = 2.4 * noise(508, 380, 14, 120)
wood = 0.13 * np.sin(np.mgrid[0:508, 0:380][1] / 5 + 1.6 * fig) + 0.06 * noise(508, 380, 1, 18)
place("ebony", np.float32((62, 45, 36)) * (1 + wood)[:, :188, None], 1664, 1536)
# Quartered walnut: close straight pores over a slow change of tone.
pore = 0.09 * noise(508, 188, 1.1, 40) + 0.05 * noise(508, 188, 0.6, 7) + 0.1 * noise(508, 188, 11, 120)
place("walnut", np.float32((122, 86, 60)) * (1 + pore)[..., None], 1856, 1536)

# The relief, cut from its photograph along the edge of the bronze.
photo = cv2.cvtColor(cv2.imread(sys.argv[1]), cv2.COLOR_BGR2RGB)
k = photo.shape[1] / 1100
quad = np.float32([[28, 24], [1062, 22], [1068, 1034], [28, 1012]]) * k
size = 380
flat = cv2.warpPerspective(photo, cv2.getPerspectiveTransform(quad, np.float32([[0, 0], [size, 0], [size, size], [0, size]])), (size, size), flags=cv2.INTER_AREA)
g = np.float32(cv2.cvtColor(flat, cv2.COLOR_RGB2GRAY)) / 255
# Its greys hold the shadows of the modelling; brown and gold follow them.
warm = np.float32((46, 30, 20)) * (1 - g[..., None]) + np.float32((226, 176, 116)) * g[..., None] ** 1.25
place("relief", warm, 768, 1536)
place("shell", tone((226, 232, 228), 124, 508, (0.02, 30)), 0, 1920)

pile = 0.1 * noise(124, 508, 30, 9) + 0.07 * noise(124, 508, 0.7, 2)
place("velvet", np.float32((33, 62, 64)) * (1 + pile)[..., None], 512, 1920)
place("gilt", tone((226, 190, 118), 380, 124, (0.05, 14), (0.03, 2)), 1920, 1152)
place("card", tone((226, 217, 196), 124, 124, (0.02, 9)), 1024, 1920)

out = root / "tools/storefront/hebrard/hebrard.webp"
cv2.imwrite(str(out), cv2.cvtColor(atlas, cv2.COLOR_RGB2BGR), [cv2.IMWRITE_WEBP_QUALITY, 88])
(root / "tools/storefront/hebrard.json").write_text(json.dumps(rects, indent=2) + "\n")
# The same greys raise the modelling, as a grid of heights from 0 to 1.
low = cv2.resize(cv2.GaussianBlur(g, (0, 0), 3), (96, 96), interpolation=cv2.INTER_AREA)
(root / "tools/storefront/hebrard-relief.json").write_text(json.dumps([[round(float(v), 2) for v in r] for r in low]) + "\n")
