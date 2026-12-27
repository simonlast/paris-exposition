"""Draw the wallpaper, veneers and cards of the Pleyel shop as one atlas.

Writes src/places/bridge/shops/pleyel.webp, tools/storefront/pleyel.json (regions) and
tools/storefront/pleyel_plates.json (the sign, cut along its grooves). The
wallpaper, letters and discs were traced from Maciet 309-20-39. Hues are
inferred, since the plate is grey.
Usage: python tools/storefront/pleyel_prints.py
"""
import json
from pathlib import Path

import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFont

root = Path(__file__).resolve().parents[2]
trace = json.loads((root / 'tools/storefront/pleyel_trace.json').read_text())
S = 2048
atlas = np.zeros((S, S, 3), np.uint8)
atlas[:] = (90, 80, 70)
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


# A traced outline. After "c" the points follow a smooth curve, null ends it.
def outline(points):
    runs, run, smooth = [], [], False
    for p in points:
        if p == 'c' or p is None:
            if run:
                runs.append((run, smooth))
            run, smooth = [run[-1]] if run else [], p == 'c'
        else:
            run.append(p)
    if smooth:
        run = [*run, points[0]]
    runs.append((run, smooth))
    out = []
    for run, smooth in runs:
        q = np.float32(run)
        if not smooth or len(q) < 3:
            out.extend(q.tolist())
            continue
        for i in range(len(q) - 1):
            a, b, c, d = (q[max(0, min(len(q) - 1, i + k))] for k in (-1, 0, 1, 2))
            for t in np.arange(8) / 8:
                out.append((0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t**3)).tolist())  # fmt: skip
        out.append(q[-1].tolist())
    return np.float32(out)


# One full repeat of the paper, 0.61 by 0.62 m: blocks A and B, then B and A.
def paper(w=1220, h=1240, over=2):
    im = np.zeros((h * over, w * over, 3), np.uint8)
    im[:] = (56, 43, 42)
    tones = {'mid': (112, 93, 79), 'deep': (40, 30, 32), 'leaf': (212, 194, 158)}
    for name, colour in tones.items():
        for j in (-1, 0, 1, 2):
            for i in (-1, 0, 1, 2):
                for p in trace['paper']['A' if (i + j) % 2 == 0 else 'B'][name]:
                    q = (outline(p) + [610 * i, 620 * j]) * over * 16
                    cv2.fillPoly(im, [np.int32(np.round(q))], colour, cv2.LINE_AA, 4)
    im = cv2.resize(im, (w, h), interpolation=cv2.INTER_AREA).astype(np.float32)
    # Block-printed colour lies a little unevenly on a laid paper.
    im *= 1 + 0.02 * noise(h, w, 0.8) + 0.022 * noise(h, w, 3, 1.2) + 0.03 * noise(h, w, 40)
    for y in (0, 620):
        im[max(0, y - 1) : y + 2] *= 0.72
    return im


place('paper', paper(), 0, 0)


# Rosewood, waxed: dark veins that wander along the grain. The grain runs up.
def rosewood(h, w, waves, seed):
    r = np.random.default_rng(seed)
    y, x = np.mgrid[0:h, 0:w].astype(np.float32)
    drift = blur(r.normal(size=(h, w)), 26, 170)
    drift = drift / drift.std() * 20
    arch = 34 * np.exp(-(((x - w * 0.55) / (w * 0.26)) ** 2)) * np.sin(y / h * 2.4 + seed)
    u = (x + drift + arch) / w * waves
    veins = 0.5 + 0.5 * np.sin(2 * np.pi * u + 1.7 * np.sin(2 * np.pi * u * 0.37 + seed))
    broad = blur(r.normal(size=(h, w)), 14, 260)
    broad /= broad.std()
    im = np.float32((128, 66, 42)) * (0.62 + 0.42 * veins**1.6 + 0.09 * broad)[..., None]
    pores = blur(r.normal(size=(h, w)), 0.7, 9)
    pores = np.clip(pores / pores.std() - 1.1, 0, 1)
    return im * (1 - 0.42 * pores[..., None]) * (1 + 0.03 * noise(h, w, 0.7, 2))


for i in range(3):
    place(f'veneer{i}', rosewood(780, 256, 7 + 2 * i, 3 + 5 * i), 1224 + 260 * i, 0)
place('crossed', np.rot90(rosewood(780, 250, 8, 21)).copy(), 1224, 784)
# Lozenges of the key cover: the same wood cut paler, laid across.
place('lozenge', np.rot90(rosewood(236, 236, 9, 33) * np.float32((1.5, 1.7, 1.75))).copy(), 764, 1808)
place('oak', tone(780, 250, (164, 130, 92), (0.04, 0.7), (0.07, 1.6, 90), (0.05, 14, 160)), 1224, 1040)
place('walnut', tone(500, 250, (62, 41, 30), (0.05, 0.7), (0.16, 1.4, 80), (0.06, 24)), 1478, 1040)
place('plaster', tone(250, 250, (222, 212, 190), (0.008, 0.8), (0.012, 40)), 1732, 1040)
place('white', tone(250, 250, (250, 246, 234), (0.006, 0.8), (0.01, 50)), 1732, 1294)
place('ivory', tone(250, 250, (226, 217, 196), (0.012, 0.8), (0.015, 30)), 1478, 1544)
place('lacquer', tone(250, 250, (24, 21, 21), (0.06, 0.8), (0.08, 50)), 1732, 1548)
place('metal', tone(250, 250, (214, 208, 194), (0.03, 0.6, 14), (0.03, 30)), 0, 1244)
place('brass', tone(250, 250, (216, 184, 118), (0.03, 0.6, 14), (0.03, 30)), 254, 1244)
place('iron', tone(250, 250, (38, 33, 31), (0.05, 0.8), (0.05, 30)), 508, 1244)
place('grey', tone(250, 250, (58, 50, 46), (0.03, 0.8), (0.03, 30)), 762, 1244)
place('sheet', tone(200, 200, (234, 226, 206), (0.012, 0.8), (0.02, 30)), 1016, 1244)

fonts = '/usr/share/fonts/truetype/'


# Hand-drawn capitals of the card, one stroke wide. Boxes of 100 by 100.
strokes = {
    'P': ['0 100 0 0', 'arc 0 0 78 52'],
    'I': ['0 100 0 0'],
    'A': ['0 100 42 0 84 100', '15 66 69 66'],
    'N': ['0 100 0 0 76 100 76 0'],
    'O': ['ring 0 0 96 100'],
    'L': ['0 0 0 100 58 100'],
    'E': ['58 0 0 0 0 100 58 100', '0 48 50 48'],
    'Y': ['0 0 40 48 80 0', '40 48 40 100'],
    'R': ['0 100 0 0', 'arc 0 0 74 50', '30 50 74 100'],
    'U': ['0 0 0 62', 'bowl 0 24 74 100', '74 62 74 0'],
    'H': ['0 0 0 100', '76 0 76 100', '0 48 76 48'],
    'M': ['0 100 10 0 50 78 90 0 100 100'],
}


def write(mask, text, x, y, h, gap, thick, slim):
    for c in text:
        width = 0
        for s in strokes[c]:
            kind, *v = s.split() if s[0].isalpha() else ['line', *s.split()]
            v = np.float32([float(k) for k in v]).reshape(-1, 2) * h / 100
            width = max(width, v[:, 0].max())
            if kind == 'line':
                q = v
            else:
                (l, t), (r, b) = v
                a = {'arc': (-90, 90), 'ring': (0, 360), 'bowl': (180, 0)}[kind]
                k = np.radians(np.linspace(*a, 60))
                rx, ry = (r - l) / 2, (b - t) / 2
                if kind == 'arc':
                    q = np.float32([[l, t], *zip(l + rx + rx * np.cos(k), t + ry + ry * np.sin(k)), [l, b]])
                else:
                    q = np.stack([l + rx + rx * np.cos(k), t + ry + ry * np.sin(k)], 1)
            q = np.int32((q * [slim, 1] + [x, y]) * 16)
            cv2.polylines(mask, [q], False, 255, thick, cv2.LINE_AA, 4)
        x += width * slim + gap


# The folded card before the piano. Its three lines are plain in the plate.
def card(w=760, h=378):
    im = tone(h, w, (176, 158, 138), (0.012, 0.8), (0.012, 40))
    m = np.zeros((h, w), np.uint8)
    write(m, 'P', 84, 58, 84, 9, 7, 0.82)
    write(m, 'IANO', 152, 86, 56, 11, 7, 0.82)
    write(m, 'PLEYEL', 350, 58, 84, 16, 7, 0.82)
    write(m, 'RUHLMANN', 92, 232, 84, 19, 7, 0.8)
    d = Image.fromarray(m)
    ImageDraw.Draw(d).text((262, 162), 'modèle', font=ImageFont.truetype(fonts + 'dejavu/DejaVuSans.ttf', 46), fill=255)
    k = np.asarray(d, np.float32)[..., None] / 255
    return im * (1 - k) + np.float32((252, 248, 236)) * k


place('card', card(), 0, 1498)


# Label of the roll cabinet: 88 PLEYELA 88 in a round-cornered rule. The first
# line cannot be read letter for letter. It is taken as "rouleaux perforés".
def label(w=450, h=305):
    im = tone(h, w, (44, 34, 32), (0.03, 0.8))
    m = Image.fromarray(np.zeros((h, w), np.uint8))
    d = ImageDraw.Draw(m)
    d.rounded_rectangle((14, 14, w - 15, h - 15), 36, outline=190, width=9)
    f = fonts + 'liberation/LiberationSans-Bold.ttf'
    for text, y, size in (('ROULEAUX PERFORÉS', 54, 35), ('88 PLEYELA 88', 100, 53)):
        font = ImageFont.truetype(f, size)
        d.text(((w - d.textlength(text, font=font)) / 2, y), text, font=font, fill=230)
    k = np.asarray(m, np.float32)[..., None] / 255
    return im * (1 - k) + np.float32((206, 176, 112)) * k


place('label', label(), 764, 1498)


# Decorator's signature at the upper right of the sign.
def signature(w=420, h=150):
    im = Image.fromarray(tone(h, w, (222, 212, 190), (0.008, 0.8)).clip(0, 255).astype(np.uint8))
    d = ImageDraw.Draw(im)
    bold = fonts + 'dejavu/DejaVuSans-Bold.ttf'
    ink = (84, 76, 68)
    d.text((10, 14), 'RENE·HERBST', font=ImageFont.truetype(bold, 52), fill=ink)
    f, small = (ImageFont.truetype(bold, s) for s in (42, 24))
    d.text((40, 86), 'Dec', font=f, fill=ink)
    d.text((128, 84), 'r', font=small, fill=ink)
    d.text((188, 86), 'Arch', font=f, fill=ink)
    d.text((302, 84), 'te', font=small, fill=ink)
    return np.asarray(im, np.float32)


place('signature', signature(), 0, 1880)


# Engraved music and a lithographed cover, without readable titles.
def score(w=190, h=240):
    im = tone(h, w, (232, 224, 204), (0.012, 0.8), (0.02, 30))
    m = np.zeros((h, w), np.uint8)
    for s in range(5):
        y = 26 + s * 42
        for k in range(5):
            cv2.line(m, (22, y + 4 * k), (w - 22, y + 4 * k), 150, 1, cv2.LINE_AA)
        x = 40
        while x < w - 34:
            up = rng.integers(0, 16)
            cv2.ellipse(m, (x, y + up), (3, 2), -20, 0, 360, 255, -1, cv2.LINE_AA)
            cv2.line(m, (x + 3, y + up), (x + 3, y + up - 13), 230, 1, cv2.LINE_AA)
            x += int(rng.integers(8, 19))
    k = m.astype(np.float32)[..., None] / 255
    return im * (1 - k) + np.float32((40, 34, 32)) * k


place('score', score(), 1480, 1804)
place('cover', tone(200, 150, (150, 84, 58), (0.02, 0.8), (0.03, 20)), 1700, 1804)

Image.fromarray(atlas).save(root / 'src/places/bridge/shops/pleyel.webp', quality=90, method=6)
(root / 'tools/storefront/pleyel.json').write_text(
    json.dumps({k: [round(q / S, 6) for q in v] for k, v in rects.items()}, indent=1) + '\n'
)

# The sign: a sheet cut into plates by grooves 2 cm wide. The middle discs lie
# on top, the side discs stop at them and the low pairs stop at both.
over, groove = 4, trace['discs']['groove']
W, H = 3200, 1130  # millimetres, from 190 above the traced corner
shape = (H * over, W * over)


def ring(m, x, y, r, value=255):
    cv2.circle(m, (round(x * over), round((y + 190) * over)), round(r * over), value, -1)


discs = trace['discs']
mirror = lambda q: [[2 * 1597 - x, y, r] for x, y, r in q]
cut = np.zeros(shape, np.uint8)
hidden = np.zeros(shape, np.uint8)
for group in (discs['centre'], discs['right'], mirror(discs['right']), discs['low'], mirror(discs['low'])):
    m = np.zeros(shape, np.uint8)
    for x, y, r in group:
        one = np.zeros(shape, np.uint8)
        ring(one, x, y, r + groove)
        ring(one, x, y, r, 0)
        m |= one
    cut |= m & ~hidden
    x, y, r = group[-1]
    if group is not discs['low']:
        ring(hidden, x, y, r)
plates = []
found, tree = cv2.findContours(255 - cut, cv2.RETR_CCOMP, cv2.CHAIN_APPROX_NONE)
for i, c in enumerate(found):
    if tree[0][i][3] >= 0 or cv2.contourArea(c) < 400 * over * over:
        continue
    rings, k = [c], tree[0][i][2]
    while k >= 0:
        rings.append(found[k])
        k = tree[0][k][0]
    plates.append(
        [
            [[round(float(x) / over, 2), round(float(y) / over - 190, 2)] for x, y in cv2.approxPolyDP(r, 1.6, True)[:, 0]]
            for r in rings
        ]
    )
letters = {k: [[[round(a, 1), round(b, 1)] for a, b in outline(r).tolist()] for r in v] for k, v in trace['letters'].items()}
(root / 'tools/storefront/pleyel_plates.json').write_text(json.dumps({'plates': plates, 'letters': letters}) + '\n')
print(len(plates), 'plates', sum(len(r) for p in plates for r in p), 'points')
