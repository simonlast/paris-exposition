"""Draw the furs, cloths, papers and the painted panel of plots 7 and 9 as one atlas.

Writes src/places/bridge/shops/reine.webp and tools/storefront/reine.json (regions). Everything is
redrawn from Maciet 309-19-15, a link only: the couple on the panel is traced
tone by tone from the plate laid flat, the leopard skin and the leafy
curtain follow its scale. No colour photograph of this front is known, so all
hues are inferred. Face, skin, hair and shoes come from the atlas of Fourrures MAX.
Usage: python tools/storefront/reine_prints.py
"""
import json
from pathlib import Path

import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFont

root = Path(__file__).resolve().parents[2]
S = 2048
atlas = np.zeros((S, S, 4), np.uint8)
atlas[:] = (60, 50, 42, 255)
rects = {}
rng = np.random.default_rng(1925)
rgb = lambda *c: np.float32(c)[None, None]


def noise(h, w, x, y=None):
    n = cv2.GaussianBlur(rng.normal(size=(h, w)).astype(np.float32), (0, 0), x, sigmaY=y or x)
    return n / n.std()


# Prints that repeat keep off the border, so that no neighbour shows.
inset = {'wood', 'cream', 'plain', 'iron', 'brass', 'carpet', 'white', 'curtain', 'leopard', 'ceiling', 'gilt'}


def place(name, im, x, y):
    h, w = im.shape[:2]
    if x + w > S or y + h > S:
        raise ValueError(name)
    for k, (a, b, c, d) in rects.items():
        e = 4 if k in inset else 0
        if x < a + c + e and a - e < x + w and y < b + d + e and b - e < y + h:
            raise ValueError(f'{name} covers {k}')
    if im.shape[2] == 3:
        im = np.dstack([im, np.full((h, w), 255.0)])
    atlas[y : y + h, x : x + w] = np.clip(im, 0, 255).astype(np.uint8)
    e = 4 if name in inset else 0
    rects[name] = [x + e, y + e, w - 2 * e, h - 2 * e]


def over(im, mask, colour):
    a = mask[..., None].astype(np.float32) / 255
    return im * (1 - a) + np.float32(colour) * a


# ---- Fur in shells: the same hairs thin out from the skin to the tips. ---------
def fur(name, base, tip, x, y, long, lock, skins=0, n=5, w=200, tuft=0.55):
    hair = rng.random((w, w))
    field = noise(w, w, 0.7, long) + noise(w, w, *lock) * tuft
    rank = np.argsort(np.argsort(field.ravel())).reshape(w, w) / (w * w)
    stripe = np.ones((w, w))
    if skins:
        # Skins let out in narrow strips: dark along the back, pale at the seam.
        xx = np.arange(w)[None] + 1.2 * np.sin(np.arange(w)[:, None] / 31.83)
        t = np.abs(((xx / w * skins) % 1) - 0.5) * 2
        stripe = 0.62 + 0.8 * t * t * (3 - 2 * t)
    for i in range(n):
        s = i / (n - 1)
        alpha = np.clip((rank - (0.0 if i == 0 else 0.12 + 0.62 * s)) * 9 + 0.5, 0, 1)
        c = np.float32(base) * (1 - s) + np.float32(tip) * s
        tone = (0.9 + 0.2 * hair) * (0.9 + 0.1 * np.clip(field, -1.5, 1.5)) * stripe
        a = np.full((w, w), 255.0) if i == 0 else alpha * 255
        place(f'{name}{i}', np.dstack([c[None, None] * tone[..., None], a]), x + (w + 4) * i, y)


fur('mink', (46, 37, 32), (80, 66, 56), 0, 0, 13, (9, 50), skins=2, tuft=0.02)
fur('sable', (38, 28, 24), (80, 60, 47), 1024, 0, 11, (5, 34), tuft=0.2)
fur('fox', (222, 211, 190), (238, 230, 213), 0, 204, 16, (9, 40), tuft=0.35)
fur('grey', (92, 84, 76), (170, 158, 142), 1024, 204, 9, (4, 24))

# ---- Leopard: the wall round the window, 512 pixels to the metre ----------------
k = 3
w = 512
# Large and small spots as the plate shows them: round, lobed, almost closed over a
# browner heart, with small dark dots between and light hair around every one.
base = rgb(140, 112, 78) * (1 + 0.05 * noise(w, w, 0.8, 3) + 0.05 * noise(w, w, 40))[..., None]
spots = []
for r0, r1, tries in ((12, 16.5, 5000), (7, 10, 4000), (3, 5, 5000)):
    for _ in range(tries):
        x, y, r = *rng.uniform(0, w, 2), rng.uniform(r0, r1)
        if all(np.hypot((x - u + w / 2) % w - w / 2, (y - v + w / 2) % w - w / 2) > r + q + 4.5 for u, v, q in spots):
            spots.append((x, y, r))
s, heart = np.zeros((w * k, w * k), np.uint8), np.zeros((w * k, w * k), np.uint8)
for x, y, r in spots:
    a = np.linspace(0, 2 * np.pi, 48, endpoint=False)
    lobes, turn, long = rng.integers(5, 8), rng.uniform(0, 6.3), rng.uniform(1, 1.18)
    edge = r * (1 + (0.05 if r > 6 else 0.03) * np.sin(lobes * a + turn) + 0.045 * np.sin(2 * a + 2 * turn))
    form = np.stack([edge / long * np.cos(a), edge * long * np.sin(a)], 1)
    lean = rng.uniform(-0.6, 0.6)
    form = form @ np.float32([[np.cos(lean), np.sin(lean)], [-np.sin(lean), np.cos(lean)]])
    off = rng.uniform(-0.12, 0.12, 2) * r
    for ox in (-w, 0, w):
        for oy in (-w, 0, w):
            at = np.float32([x + ox, y + oy])
            cv2.fillPoly(s, [np.int32((at + form) * k * 16)], 255, cv2.LINE_AA, 4)
            if r > 10:
                cv2.fillPoly(heart, [np.int32((at + off + form * 0.5) * k * 16)], 255, cv2.LINE_AA, 4)
soft = lambda m, q: cv2.GaussianBlur(cv2.resize(m, (w, w), interpolation=cv2.INTER_AREA), (0, 0), q)
leopard = over(base, soft(s, 0.9) * 0.94, (30, 22, 18))
leopard = over(leopard, soft(heart, 2) * 0.55, (84, 60, 40))
leopard = leopard * (1 + 0.06 * noise(w, w, 0.6, 2.5))[..., None]
place('leopard', leopard, 0, 408)

# ---- Curtain behind the perfumes ------------------------------------------------
# Read through the door, where the plate shows it best: daisies in rings of small
# petals, about 6 cm across and 16 cm apart, in a dense ground of feathered plumes.
im = rgb(54, 44, 39) * (1 + 0.05 * noise(w, w, 0.7, 2) + 0.06 * noise(w, w, 40))[..., None]
ground, plumes, rings = (np.zeros((w * k, w * k), np.uint8) for _ in range(3))


def blade(layer, x, y, a, long, wide, tone=255):
    """One pointed leaf from (x, y) along a, drawn again across each edge of the repeat."""
    d, n = np.float32([np.cos(a), np.sin(a)]), np.float32([-np.sin(a), np.cos(a)])
    leaf = [(0, 0), (0.35, 1), (0.7, 0.75), (1, 0), (0.7, -0.55), (0.35, -0.8)]
    form = np.float32([[x, y] + d * u * long + n * v * wide for u, v in leaf])
    for ox in (-w, 0, w):
        for oy in (-w, 0, w):
            q = form + (ox, oy)
            if q.max() > 0 and q.min() < w:
                cv2.fillPoly(layer, [np.int32(q * k * 16)], tone, cv2.LINE_AA, 4)


def plume(x, y, a, long, bend):
    """A curling stem with leaflets on both sides, longest in the middle."""
    for i in range(9):
        t = i / 8
        size = long * (0.13 + 0.26 * np.sin(np.pi * min(1, 0.2 + t)))
        for side in (-1, 1):
            blade(plumes, x, y, a + side * (0.95 - 0.5 * t) + rng.uniform(-0.12, 0.12), size, 2.2, int(rng.uniform(150, 255)))
        x, y, a = x + np.cos(a) * long / 9, y + np.sin(a) * long / 9, a + bend / 9


for _ in range(4200):
    x, y = rng.uniform(0, w, 2)
    a = 2 * np.pi * (np.sin(2 * np.pi * x / w) + np.cos(2 * np.pi * y / w)) + rng.uniform(-0.5, 0.5)
    blade(ground, x, y, a, rng.uniform(13, 24), 2.6)
for gx in range(3):
    for gy in range(4):
        x, y = np.float32([(gx + 0.5 * (gy % 2)) * w / 3, gy * w / 4]) + rng.uniform(-9, 9, 2)
        turned, way = rng.uniform(0, 2 * np.pi), 1 if (gx + gy) % 2 else -1
        for i in range(6):
            a = turned + i * np.pi / 3
            plume(x + 34 * np.cos(a), y + 34 * np.sin(a), a + way * 0.5, rng.uniform(62, 84), way * rng.uniform(1.4, 2.4))
        for ox in (-w, 0, w):
            for oy in (-w, 0, w):
                c = (round((x + ox) * k), round((y + oy) * k))
                for layer in (ground, plumes):
                    cv2.circle(layer, c, round(32 * k), 0, -1, cv2.LINE_AA)
                cv2.circle(rings, c, round(5 * k), 120, -1, cv2.LINE_AA)
        for i in range(11):
            a = turned + i * 2 * np.pi / 11
            blade(rings, x + 12 * np.cos(a), y + 12 * np.sin(a), a + 0.25 * way, 18, 5, int(rng.uniform(190, 255)))
shrink = lambda m: cv2.resize(m, (w, w), interpolation=cv2.INTER_AREA)
im = over(im, shrink(ground) * 0.6, (100, 85, 72))
im = over(im, shrink(plumes) * 0.8, (126, 108, 91))
place('curtain', over(im, shrink(rings) * 0.85, (140, 121, 102)), 516, 408)

# ---- The painted panel over the door --------------------------------------------
# reine_panel.json holds its tones as traced outlines at ten depths, on the
# plate laid flat. Each part of the picture then has its own dark and light
# colour. The rod of the awning hides a strip at the right, which stays plain.
W, H = 700, 684
flat = cv2.getPerspectiveTransform(np.float32([(138, 150), (1193, 103), (1193, 1167), (140, 1192)]), np.float32([(0, 0), (W * k, 0), (W * k, H * k), (0, H * k)]))
traced = json.loads((root / 'tools/storefront/reine_panel.json').read_text())
tone = np.zeros((H, W), np.float32)
steps = [0.06, *traced['levels'], 1.0]
for i, rings in enumerate(traced['rings']):
    m = np.zeros((H * k, W * k), np.uint8)
    cv2.fillPoly(m, [np.int32(np.float32(r).reshape(-1, 2) * k * 16) for r in rings], 255, cv2.LINE_AA, 4)
    tone += cv2.resize(m, (W, H), interpolation=cv2.INTER_AREA).astype(np.float32) / 255 * (steps[i + 2] - steps[i]) / 2
tone = cv2.GaussianBlur(tone + 0.08, (0, 0), 0.9)


def bend(p, closed=True):
    """A smooth line through traced points."""
    p = np.float32(p)
    n = len(p)
    out = []
    for i in range(n if closed else n - 1):
        a, b, c, d = (p[(i + j) % n] if closed else p[min(max(i + j, 0), n - 1)] for j in (-1, 0, 1, 2))
        for t in np.linspace(0, 1, 8, endpoint=False):
            out.append(0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t**3))
    if not closed:
        out.append(p[-1])
    return np.float32(out)


def to(p):
    return np.int32(cv2.perspectiveTransform(np.float32(p)[None], flat)[0] * 16)


def cover(points, smooth=True, soft=1.2):
    m = np.zeros((H * k, W * k), np.uint8)
    cv2.fillPoly(m, [to(bend(points) if smooth else points)], 255, cv2.LINE_AA, 4)
    return cv2.GaussianBlur(cv2.resize(m, (W, H), interpolation=cv2.INTER_AREA), (0, 0), soft)


dark, light = (np.ones((H, W, 3), np.float32) * np.float32(c) for c in ((56, 78, 46), (206, 202, 178)))
span = np.ones((H, W, 3), np.float32) * np.float32((0.36, 0.8, 0))


def hue(points, a, b, smooth=True, soft=1.2, tones=(0.1, 0.96)):
    global dark, light, span
    m = cover(points, smooth, soft)
    dark, light = over(dark, m, a), over(light, m, b)
    span = over(span, m, (*tones, 0))


# House, street, the shop window with its crinoline, carriage and round tree.
hue([(100, 200), (180, 240), (660, 530), (640, 760), (560, 980), (100, 1010)], (112, 84, 62), (250, 226, 184), False, 4, (0.3, 0.9))
hue([(100, 985), (420, 950), (700, 965), (1200, 1000), (1230, 1230), (100, 1230)], (112, 92, 72), (250, 236, 208), False, 4, (0.35, 0.95))
hue([(217, 490), (262, 482), (318, 500), (345, 560), (345, 688), (222, 676)], (66, 48, 48), (252, 246, 232), False)
hue([(330, 735), (420, 700), (440, 672), (490, 655), (530, 680), (570, 745), (575, 800), (480, 755), (400, 762)], (64, 46, 46), (196, 170, 150))
hue([(355, 800), (480, 780), (575, 808), (590, 900), (520, 940), (420, 938), (375, 880)], (78, 26, 24), (214, 112, 84), tones=(0.25, 0.75))
hue([(1000, 560), (1040, 480), (1075, 430), (1130, 380), (1230, 360), (1230, 900), (1110, 880), (1060, 790), (1010, 660)], (58, 70, 56), (176, 178, 140), tones=(0.2, 0.7))
hue([(1035, 715), (1060, 690), (1085, 715), (1060, 724)], (150, 90, 70), (240, 214, 180))
hue([(1100, 850), (1110, 790), (1150, 770), (1200, 850)], (120, 90, 80), (232, 206, 180))
# The lamp on its scroll.
hue([(960, 120), (1130, 120), (1130, 270), (1075, 290), (1070, 400), (1000, 400), (1000, 290), (960, 270)], (54, 50, 50), (238, 232, 208), False, 5, (0.32, 0.72))
# The gentleman, the lady, their faces and her hat.
hue([(655, 468), (718, 466), (716, 540), (765, 600), (795, 650), (775, 740), (740, 820), (704, 960), (694, 1080), (632, 1140), (660, 1080), (655, 965), (600, 940), (578, 830), (572, 720), (590, 650), (640, 570)], (30, 28, 40), (130, 122, 146), False, tones=(0.08, 0.5))
hue([(668, 540), (700, 540), (700, 575), (684, 592), (668, 575)], (120, 72, 56), (244, 206, 176))
hue([(612, 648), (630, 642), (636, 662), (618, 672)], (120, 72, 56), (250, 214, 186))
hue([(838, 540), (900, 530), (940, 590), (1000, 670), (1050, 790), (1095, 870), (1120, 960), (1145, 1050), (1120, 1100), (1000, 1155), (860, 1158), (740, 1142), (684, 1080), (694, 990), (706, 900), (740, 815), (770, 710), (822, 640)], (88, 86, 116), (255, 251, 242), tones=(0.42, 0.93))
hue([(846, 560), (892, 562), (900, 578), (876, 604), (852, 598)], (74, 46, 44), (250, 214, 186))
hue([(840, 520), (870, 495), (930, 490), (958, 520), (950, 560), (915, 540), (880, 528)], (40, 72, 54), (150, 186, 140))
edge = cv2.GaussianBlur(tone[:, 618:634].mean(1, keepdims=True), (0, 0), 9)
fade = np.clip((np.arange(W) - 622) / 16, 0, 1)[None]
t = tone * (1 - fade) + edge * fade
t = np.clip((t - span[..., 0]) / (span[..., 1] - span[..., 0]), 0, 1)[..., None]
art = dark * (1 - t) + light * t
art = art * (1 + 0.012 * noise(H, W, 1.2) + 0.02 * noise(H, W, 7))[..., None]
place('panel', art, 0, 924)

# ---- Papers ----------------------------------------------------------------------
serif = ImageFont.truetype(str(next(Path('/usr/share/fonts').rglob('DejaVuSerif.ttf'))), 46)
sans = ImageFont.truetype(str(next(Path('/usr/share/fonts').rglob('DejaVuSans-Bold.ttf'))), 58)
im = Image.new('RGB', (300, 150), (206, 188, 152))
ImageDraw.Draw(im).text((150, 78), 'SIEGEL', (74, 58, 46), sans, anchor='mm', spacing=8)
place('siegel', np.asarray(im).astype(np.float32) * (1 + 0.02 * noise(150, 300, 3))[..., None], 1032, 408)
# The warrant in the oval frame. Its text cannot be read, so the lines of script
# are kept as fine strokes of the right length, under the painted arms.
im = np.full((560, 400, 3), 1, np.float32) * np.float32((242, 234, 214))
im *= (1 + 0.012 * noise(560, 400, 8))[..., None]
s = np.zeros((560 * k, 400 * k), np.uint8)
rows = [(196, 150, 5), (232, 100, 4), (262, 210, 6), (296, 90, 4), (330, 230, 4), (366, 120, 6), (404, 180, 4), (430, 200, 4), (456, 170, 4), (484, 120, 4)]
for y, long, tall in rows:
    x = 200 - long / 2
    while x < 200 + long / 2:
        word = rng.uniform(12, 34)
        # Written with a pen: small loops of uneven height, now and then a tall one.
        q = np.linspace(0, 1, int(word) * 4)
        turn = np.cumsum(0.42 + 0.1 * cv2.GaussianBlur(rng.normal(size=(1, len(q))), (0, 0), 6)[0] * 6)
        high = 0.62 + 0.5 * np.abs(cv2.GaussianBlur(rng.normal(size=(1, len(q))), (0, 0), 9)[0]) * 6
        pts = np.stack([x + word * q + 0.32 * tall * np.sin(turn + 1.1), y - tall * high * np.sin(turn) * 0.8], 1)
        cv2.polylines(s, [np.int32(pts * k * 16)], False, 255, 2, cv2.LINE_AA, 4)
        x += word + 8
im = over(im, cv2.resize(s, (400, 560), interpolation=cv2.INTER_AREA) * 0.85, (92, 76, 70))
# Only two dark shapes with something round them can be read, so they stay grey.
for cx, c in ((182, (112, 104, 96)), (212, (112, 104, 96))):
    m = np.zeros((560 * k, 400 * k), np.uint8)
    cv2.fillPoly(m, [np.int32(np.float32([(cx - 14, 108), (cx + 14, 108), (cx + 13, 134), (cx, 150), (cx - 13, 134)]) * k)], 255, cv2.LINE_AA)
    im = over(im, cv2.resize(m, (400, 560), interpolation=cv2.INTER_AREA), c)
m = np.zeros((560 * k, 400 * k), np.uint8)
for d in (-1, 1):
    for i in range(9):
        a = i / 8
        cv2.ellipse(m, (round((197 + d * (34 + 44 * a)) * k), round((150 - 46 * a + 26 * a * a) * k)), (8 * k, 4 * k), d * (-50 + 50 * a), 0, 360, 255, -1, cv2.LINE_AA)
im = over(im, cv2.resize(m, (400, 560), interpolation=cv2.INTER_AREA) * 0.5, (150, 144, 130))
place('warrant', im, 704, 924)
im = np.full((130, 200, 3), 1, np.float32) * np.float32((244, 240, 228))
s = np.zeros((130 * k, 200 * k), np.uint8)
for y, a, b in ((38, 60, 140), (66, 40, 160), (88, 52, 148)):
    cv2.line(s, (a * k, y * k), (b * k, y * k), 255, 4, cv2.LINE_AA)
place('ticket', over(im, cv2.resize(s, (200, 130), interpolation=cv2.INTER_AREA) * 0.5, (90, 80, 76)), 1340, 408)

# ---- Plain grounds ---------------------------------------------------------------
def ground(name, colour, x, y, w=120, h=120, grain=(0.02, 1, 1), cloud=0.03):
    a, gx, gy = grain
    place(name, rgb(*colour) * (1 + a * noise(h, w, gx, gy) + cloud * noise(h, w, 26))[..., None], x, y)


def cloth(h, w, dark, light, sharp=1.6, wide=7):
    n = 0.62 * noise(h, w, wide, 90) + 0.38 * noise(h, w, 1.6, 60)
    t = 1 / (1 + np.exp(-sharp * n))
    return (rgb(*dark) * (1 - t)[..., None] + rgb(*light) * t[..., None]) * (1 + 0.03 * noise(h, w, 0.6))[..., None]


ground('wood', (64, 45, 35), 1032, 562, 256, 256, (0.1, 2.2, 60), 0.05)
ground('cream', (246, 239, 222), 1292, 562, 256, 256, (0.012, 2, 2), 0.02)
ground('carpet', (206, 190, 160), 1552, 562, 256, 256, (0.05, 0.8, 0.8), 0.03)
ground('plain', (84, 60, 46), 1812, 562, 232, 256, (0.03, 1, 20), 0.03)
ground('iron', (64, 58, 54), 1108, 924)
ground('brass', (186, 148, 88), 1232, 924)
ground('gilt', (206, 166, 96), 1356, 924)
ground('white', (246, 242, 232), 1480, 924)
ground('ceiling', (120, 98, 78), 1604, 924)
ground('silver', (198, 196, 190), 1728, 924)
ground('moss', (70, 76, 65), 1976, 1048, 64, 200, (0.03, 1, 20), 0.03)
ground('sole', (150, 112, 78), 1976, 924, 64, 120)
ground('porcelain', (250, 240, 228), 1852, 924, cloud=0.012)
place('rose', cloth(200, 120, (150, 84, 84), (240, 196, 184)), 1108, 1048)
place('gold', cloth(200, 120, (134, 100, 46), (240, 214, 150)), 1232, 1048)
place('blue', cloth(200, 120, (56, 78, 104), (170, 196, 210)), 1356, 1048)
place('lilac', cloth(200, 120, (104, 80, 116), (208, 188, 214)), 1480, 1048)
place('satin', cloth(200, 120, (170, 152, 128), (250, 240, 222)), 1604, 1048)
place('robe', cloth(200, 120, (150, 142, 124), (212, 204, 186), 1.1, 12), 1728, 1048)
place('night', cloth(200, 120, (28, 26, 32), (58, 54, 64), 1.2, 9), 1852, 1048)
# Coloured glass is deep in the middle and bright at its edges, with cut flutes,
# a gilt line at foot and shoulder and a row of enamel dots between.
for i, (name, c) in enumerate((('topaz', (176, 104, 44)), ('emerald', (44, 104, 80)), ('sapphire', (54, 72, 126)), ('ruby', (132, 40, 48)), ('crystal', (164, 176, 174)), ('smoke', (72, 66, 66)))):
    x = np.linspace(-1, 1, 100)[None]
    y = np.linspace(0, 1, 100)[:, None]
    flute = 0.12 * np.cos(x * np.pi * 9) * ((y > 0.34) & (y < 0.6)) + 0.1 * np.cos((x * 9 + y * 6) * np.pi) * (y > 0.72)
    im = rgb(*c) * ((0.5 + 0.7 * np.abs(x) ** 2.2 + flute) * (1.18 - 0.32 * y))[..., None]
    gilt = np.exp(-(((y - 0.3) / 0.016) ** 2)) + np.exp(-(((y - 0.64) / 0.012) ** 2))
    dots = np.exp(-((np.mod(x * 6, 1) - 0.5) ** 2 / 0.03 + ((y - 0.47) / 0.03) ** 2))
    im = over(im, np.broadcast_to(np.clip(gilt, 0, 1), (100, 100)) * 230, (206, 166, 92))
    im = over(im, dots * 200, (244, 236, 214))
    place(name, im, 1108 + 104 * i, 1252)

# The cloth of the coat: dark, with small sprays of oval leaves that hardly show. The
# plate gives the kind and size of leaf at the hem and the hip. Their order is inferred.
def leaf(s, x, y, a, l, w):
    for oy in (-s.shape[0] / k, 0, s.shape[0] / k):
        for ox in (-s.shape[1] / k, 0, s.shape[1] / k):
            c = (round((x + ox + l * 0.5 * np.cos(a)) * k * 16), round((y + oy + l * 0.5 * np.sin(a)) * k * 16))
            cv2.ellipse(s, c, (round(l * 0.5 * k * 16), round(w * 0.5 * k * 16)), np.degrees(a), 0, 360, 255, -1, cv2.LINE_AA, 4)


h, w = 480, 146
im = rgb(33, 27, 27) * (1 + 0.06 * noise(h, w, 0.7, 2) + 0.05 * noise(h, w, 30))[..., None]
s = np.zeros((h * k, w * k), np.uint8)
for phase, x0 in ((0.4, 38), (2.9, 108)):
    # A stem that sways up the cloth, with single leaves of uneven size on either side.
    for i in range(17):
        y = h * (i + 0.5) / 17 + rng.uniform(-5, 5)
        x = x0 + 20 * np.sin(2 * np.pi * y / h * 2 + phase)
        d = 1 if i % 2 else -1
        turn = -np.pi / 2 + d * rng.uniform(0.7, 1.25)
        l = rng.uniform(22, 34)
        leaf(s, x + 3 * np.cos(turn), y + 3 * np.sin(turn), turn, l, l * rng.uniform(0.3, 0.42))
        for oy in (-h, 0, h):
            q = (np.float32([x, y + oy]) * k, np.float32([x + 0.8 * l * np.cos(turn), y + oy + 0.8 * l * np.sin(turn)]) * k)
            cv2.line(s, *(tuple(int(v) for v in e) for e in q), 90, max(1, round(0.7 * k)), cv2.LINE_AA)
place('embroidery', over(im, cv2.resize(s, (w, h), interpolation=cv2.INTER_AREA) * (0.3 + 0.12 * noise(h, w, 9)).clip(0.05, 0.5), (92, 80, 70)), 704, 1488)

# The figured cloth in the bay behind her, in the order the plate shows: a coil 52 cm high
# with an edge of short hairs, tangles of small leaves beside it, bunches of broad leaves
# above. Points are read on the plate, enlarged, and carried to the wall by the fitted
# camera. What she hides is left plain.
h, w = 480, 230
im = rgb(38, 28, 25) * (1 + 0.06 * noise(h, w, 0.8, 3) + 0.16 * noise(h, w, 20))[..., None]
K = 6
s = np.zeros((h * K, w * K), np.float32)


def wall(x, y):
    X, Y = 430 + 0.4247 * x, 440 + 0.4272 * y
    u = 0.28 + 0.00235 * (X - 570)
    return np.float32([u / 0.76 * w, (1.79 - (1.28 - 0.00189 * (Y - 975) * (1 + 0.0003 * (655 - X)))) / 1.3 * h])


def mark(points, width, tone):
    q = np.zeros_like(s)
    cv2.polylines(q, [np.int32([wall(*p) * K for p in points])], False, tone, max(1, round(width * K)), cv2.LINE_AA)
    np.maximum(s, q, out=s)


def ring(cx, cy, rx, ry, a0, a1, width, tone, wave=0.0):
    a = np.linspace(a0, a1, 40)
    t = [1 + wave * np.sin(9 * v) for v in a]
    pts = [(cx + rx * m * np.cos(v), cy + ry * m * np.sin(v)) for v, m in zip(a, t)]
    # The thread catches the light unevenly along its way.
    for i in range(0, 39):
        mark(pts[i : i + 2], width * rng.uniform(0.7, 1.25), tone * rng.uniform(0.6, 1.0))


pi = np.pi
ring(545, 1545, 205, 300, 0.42 * pi, 1.62 * pi, 1.5, 0.85, 0.003)
ring(550, 1545, 172, 262, 0.5 * pi, 1.66 * pi, 1.0, 0.5, 0.004)
for a in np.linspace(0.5 * pi, 1.55 * pi, 52):
    r = rng.uniform(1.0, 1.08)
    c, d = np.cos(a), np.sin(a)
    mark([(545 + 205 * r * c, 1545 + 300 * r * d), (545 + 205 * (r + 0.13) * c, 1545 + 300 * (r + 0.09) * d + 8)], 0.8, rng.uniform(0.2, 0.75))
ring(510, 1555, 86, 145, 0.1 * pi, 1.75 * pi, 1.9, 1.0)
ring(512, 1555, 66, 118, -0.35 * pi, 0.5 * pi, 0.9, 0.5)
mark([(430, 1888), (490, 1880), (560, 1862)], 1.7, 0.9)
# Tangles: short stalks set with small pointed leaves.
for cx, cy, sx, sy, n in ((90, 1420, 38, 60, 30), (150, 1530, 45, 60, 14), (190, 1690, 55, 50, 30), (280, 1800, 60, 70, 46), (340, 1870, 40, 40, 14), (240, 1910, 60, 30, 14)):
    for _ in range(n):
        q = np.float32([cx + sx * rng.normal() * 0.7, cy + sy * rng.normal() * 0.7])
        a, l, tone = rng.uniform(0, 2 * pi), rng.uniform(16, 40), rng.uniform(0.25, 1.0)
        d = np.float32([np.cos(a), np.sin(a)])
        side = np.float32([-d[1], d[0]])
        c = np.zeros_like(s)
        leaf_ = [q, q + 0.35 * l * d + 0.17 * l * side, q + l * d, q + 0.35 * l * d - 0.17 * l * side]
        cv2.fillPoly(c, [np.int32([wall(*p) * K for p in leaf_])], tone, cv2.LINE_AA)
        np.maximum(s, c, out=s)
# Broad leaves lie over one another, each lit along one half.
for x, y, a, l, tone in ((200, 680, 0.1, 95, 0.55), (150, 740, 0.5, 130, 0.35), (190, 790, 0.35, 100, 0.4), (330, 700, 1.3, 130, 0.75), (400, 720, 0.7, 130, 0.85), (440, 800, 0.4, 100, 0.6), (220, 890, 0.9, 150, 0.45), (260, 960, 0.2, 95, 0.5), (390, 930, 0.75, 170, 0.5), (520, 1000, -0.6, 90, 0.6), (560, 1040, 0.4, 90, 0.4), (120, 610, 2.4, 90, 0.25), (60, 760, 2.0, 80, 0.25)):
    d = np.float32([np.cos(a), np.sin(a)])
    side = np.float32([-d[1], d[0]])
    t = np.linspace(0, 1, 14)
    prof = 0.23 * l * np.sin(pi * t**0.8)
    for half, m in ((1, 1.0), (-1, 0.55)):
        q = [np.float32([x, y]) + l * v * d + half * o * side for v, o in zip(t, prof)] + [np.float32([x, y]) + l * v * d for v in t[::-1]]
        c = np.zeros_like(s)
        cv2.fillPoly(c, [np.int32([wall(*p) * K for p in q])], tone * m, cv2.LINE_AA)
        np.maximum(s, c, out=s)
s = cv2.GaussianBlur(cv2.resize(s, (w, h), interpolation=cv2.INTER_AREA), (0, 0), 0.6)
s *= (0.85 + 0.2 * noise(h, w, 1.2) + 0.15 * noise(h, w, 14)).clip(0.3, 1.15)
place('panelcloth', over(im, (s * 215).clip(0, 235), (142, 124, 104)), 852, 1488)

# Face, skin, hair and shoes of Fourrures MAX.
old = np.asarray(Image.open(root / 'src/places/bridge/shops/max.webp').convert('RGB'))
regions = json.loads((root / 'tools/storefront/max.json').read_text())
for name, x, y, colour in (('face', 1108, 1356, None), ('wax', 1352, 1356, None), ('hose', 1476, 1356, None), ('shoe', 1600, 1356, (70, 58, 54)), ('kid', 1724, 1356, (214, 206, 192)), ('hair', 1108, 1690, (96, 66, 46)), ('dark', 1352, 1690, (60, 43, 35))):
    a, b, c, d = (round(q * S) for q in regions[{'kid': 'shoe', 'dark': 'hair'}.get(name, name)])
    im = old[b : b + d, a : a + c].astype(np.float32)
    if colour:
        tone = im.mean(2, keepdims=True)
        im = rgb(*colour) * np.clip(0.5 + 0.5 * tone / tone.mean(), 0.45, 1.35)
    place(name, im, x, y)

Image.fromarray(atlas).save(root / 'src/places/bridge/shops/reine.webp', quality=90, method=6, exact=True)
(root / 'tools/storefront/reine.json').write_text(json.dumps({k: [round(q / S, 6) for q in v] for k, v in rects.items()}, indent=1) + '\n')


# ---- Cut letters ------------------------------------------------------------------
# The strokes of each sign are joined into one outline, so that no seam shows
# where they meet. 5 pixels to the millimetre, in metres in the result.
def strip(p, w):
    """Outline of one stroke, mitred. Steep ends are sawn level."""
    p = np.float64(p)
    n = len(p)
    closed = np.hypot(*(p[0] - p[-1])) < 1e-4
    d = np.diff(p, axis=0)
    d /= np.maximum(np.hypot(*d.T), 1e-9)[:, None]
    sides = []
    for i in range(n):
        a = d[i - 1] if i else (d[-1] if closed else d[0])
        b = d[i] if i < n - 1 else (d[0] if closed else a)
        if not closed and i in (0, n - 1) and abs(a[1]) > 0.5:
            sides.append((-np.sign(a[1]) / abs(a[1]), 0))
            continue
        m = np.float64((-(a[1] + b[1]), a[0] + b[0]))
        m /= max(np.hypot(*m), 1e-9)
        sides.append(m / max(0.35, m @ (-b[1], b[0])))
    q = np.float64(sides) * w / 2
    return [np.stack([p[i] + q[i], p[i + 1] + q[i + 1], p[i + 1] - q[i + 1], p[i] - q[i]]) for i in range(n - 1)]


def rounded(p, n=6):
    """A bowl is traced with 7 to 10 points. Run a smooth curve through them."""
    if not 7 <= len(p) <= 10:
        return p
    q = np.float64([p[0], *p, p[-1]])
    out = []
    for a, b, c, d in zip(q, q[1:], q[2:], q[3:]):
        for t in np.arange(n) / n:
            out.append(0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t**3))
    return [*out, q[-1]]


def joined(strokes, res=5000):
    quads = [q for s in strokes for q in strip(rounded(s['p']), s['w'])]
    low = np.min([q.min(0) for q in quads], 0) - 0.01
    high = np.max([q.max(0) for q in quads], 0) + 0.01
    m = np.zeros([round(v * res) for v in (high - low)[::-1]], np.uint8)
    for q in quads:
        cv2.fillConvexPoly(m, np.int32(np.round((q - low) * res * 16)), 255, cv2.LINE_8, 4)
    m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8))
    rings, tree = cv2.findContours(m, cv2.RETR_CCOMP, cv2.CHAIN_APPROX_NONE)
    shapes = {}
    for i, r in enumerate(rings):
        r = cv2.approxPolyDP(r, 1.6, True)[:, 0]
        if cv2.contourArea(r) < 400:
            continue
        ring = [[round(float(v), 4) for v in q / res + low] for q in r]
        up = tree[0][i][3]
        shapes.setdefault(i if up < 0 else up, []).append(ring) if up >= 0 else shapes.setdefault(i, []).insert(0, ring)
    return list(shapes.values())


trace = json.loads((root / 'tools/storefront/reine_trace.json').read_text())
cut = {k: joined(trace[k]) for k in ('letters', 'florina')}
(root / 'tools/storefront/reine_letters.json').write_text(json.dumps(cut, separators=(',', ':')) + '\n')
