"""Draw the gloves, bags, cards and room of Gants Alexandre, plot 25.

Writes src/alexandre.webp, tools/storefront/alexandre.json (regions) and
tools/storefront/alexandre_mesh.json (the swell of every piece). All of it is
drawn from the outlines in alexandre_trace.json. Nothing is cut from a plate.
Tones follow the plate, every hue is inferred.
Usage: python tools/storefront/alexandre_prints.py
"""
import json
from pathlib import Path

import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFont
from scipy.spatial import Delaunay

from alexandre_pieces import frieze as painted, frieze_box, looks, pieces

here = Path(__file__).resolve().parent
root = here.parents[1]
S = 2048
k = 1.58  # texels to a pixel of the plate, about 0.85 mm each
Q = 3
trace = json.loads((here / 'alexandre_trace.json').read_text())
traced = trace['pieces']
atlas = np.zeros((S, S, 3), np.uint8)
atlas[:] = (70, 60, 50)
rects = {}
rng = np.random.default_rng(1925)
rgb = lambda c: np.float32(c)[None, None]


def noise(h, w, x, y=None):
    n = cv2.GaussianBlur(rng.normal(size=(h, w)).astype(np.float32), (0, 0), x, sigmaY=y or x)
    return n / (n.std() + 1e-9)


def place(name, im, x, y, e=3):
    h, w = im.shape[:2]
    if x + w > S or y + h > S:
        raise ValueError(f'{name} leaves the sheet: {x} {y} {w} {h}')
    for q, (a, b, c, d) in rects.items():
        if x < a + c + 4 and a - 4 < x + w and y < b + d + 4 and b - 4 < y + h:
            raise ValueError(f'{name} covers {q}')
    atlas[y : y + h, x : x + w] = np.clip(im, 0, 255).astype(np.uint8)
    rects[name] = [x + e, y + e, w - 2 * e, h - 2 * e]


def rings(list_, x, y, w, h, s):
    """Even-odd filled outlines, smooth to a fraction of a texel."""
    m = np.zeros((h * Q, w * Q), np.uint8)
    pts = [np.int32((np.float32(r) - (x, y)) * s * Q * 16) for r in list_]
    if pts:
        cv2.fillPoly(m, pts, 255, cv2.LINE_AA, 4)
    return cv2.resize(m, (w, h), interpolation=cv2.INTER_AREA).astype(np.float32) / 255


def lift(m, s):
    """Light from the upper left on a raised line."""
    g = cv2.GaussianBlur(m, (0, 0), s)
    return (g - np.roll(g, (-1, -1), (0, 1))) * -1


satin = {'black ribbon', 'black silks', 'steel beads', 'black calf'}


def skin(name):
    t = traced[name]
    look = pieces[name][3]
    ground, light, dark = (rgb(c) for c in looks[look])
    e = np.float32(t['edge'])
    x0, y0 = e.min(0) - 4 / k
    w, h = (np.ceil((e.max(0) - e.min(0)) * k).astype(int) + 8).tolist()
    # Ground tone runs past the edge, so no rim of the sheet shows.
    grain = noise(h, w, 0.8) * 0.5 + noise(h, w, 2.4) * 0.35 + noise(h, w, 14) * 0.6
    im = ground * (1 + 0.022 * grain)[..., None]
    soft = lambda a, b: rings(t[a], x0, y0, w, h, k) * 0.55 + rings(t[b], x0, y0, w, h, k) * 0.45
    lines, inks = soft('light', 'bright'), soft('dark', 'black')
    folds = cv2.GaussianBlur(rings(t['fold'], x0, y0, w, h, k), (0, 0), 3.2)
    deeps = cv2.GaussianBlur(rings(t['deep'], x0, y0, w, h, k), (0, 0), 2.6)
    plain = look in ('white', 'tan', 'grey kid', 'brown', 'black', 'fur')
    a, b = (0.5, 0.75) if plain else (0.97, 0.85)
    im = im * (1 - lines[..., None] * a) + light * lines[..., None] * a
    im = im * (1 - inks[..., None] * b) + dark * inks[..., None] * b
    if 'solid' in t:
        m = rings(t['solid'], x0, y0, w, h, k)[..., None] * 0.9
        im = im * (1 - m) + dark * m
    # Thread lies over the kid, a cut lies in it.
    relief = lift(lines, 0.8) * 0.5 - lift(inks, 0.8) * 0.4
    im = im * (1 + (0.35 if plain else 0.7) * np.clip(relief, -0.5, 0.5))[..., None]
    im = im * (1 - 0.3 * folds)[..., None] * (1 - 0.34 * deeps)[..., None]
    rim = cv2.GaussianBlur(rings([t['edge']], x0, y0, w, h, k), (0, 0), 1.6)
    return im * (0.8 + 0.2 * np.clip(rim * 2 - 1, 0, 1))[..., None], (x0, y0)


def mesh(name):
    """Points across a piece with the height of its swell, in plate pixels."""
    t = traced[name]
    e = np.float32(t['edge'])
    x0, y0 = e.min(0) - 3
    w, h = (np.ceil(e.max(0) - e.min(0)).astype(int) + 6).tolist()
    Z = 3
    m = np.zeros((h * Z, w * Z), np.uint8)
    cv2.fillPoly(m, [np.int32((e - (x0, y0)) * Z)], 255)
    d = cv2.distanceTransform(m, cv2.DIST_L2, 5) / Z
    wide = max(3.0, min(13.0, float(d.max()) * 0.8))
    round_ = np.sqrt(np.clip(1 - (1 - np.clip(d / wide, 0, 1)) ** 2, 0, 1))
    sink = np.zeros_like(d, np.float32)
    for q, v, s in (('fold', 0.26, 3.0), ('deep', 0.4, 2.4), ('dark', 0.35, 0.9)):
        f = np.zeros_like(m)
        if q == 'fold' and pieces[name][3] == 'white':
            v = 0.12
        if t[q] and not (q == 'dark' and pieces[name][3] not in ('white', 'tan', 'grey kid', 'brown', 'black')):
            cv2.fillPoly(f, [np.int32((np.float32(r) - (x0, y0)) * Z) for r in t[q]], 255)
        sink += v * cv2.GaussianBlur(f.astype(np.float32) / 255, (0, 0), s * Z)
    high = np.clip(round_ * (1 - np.clip(sink, 0, 0.8)), 0, 1)
    # Edge points at most five pixels apart, then a staggered net inside.
    ring = []
    for a, b in zip(e, np.roll(e, -1, 0)):
        n = max(1, int(np.ceil(np.linalg.norm(b - a) / 5)))
        ring += [a + (b - a) * i / n for i in range(n)]
    thin = [ring[0]]
    for p in ring[1:]:
        if np.linalg.norm(p - thin[-1]) > 1.6:
            thin.append(p)
    ring = np.float32(thin)
    step = 4.6 if e.max(0)[0] - e.min(0)[0] < 130 else 5.4
    inner = []
    for j in range(int(h / (step * 0.87)) + 1):
        for i in range(int(w / step) + 1):
            x, y = (i + (j % 2) / 2) * step, j * step * 0.87
            u, v = int(x * Z), int(y * Z)
            if 0 <= u < w * Z and 0 <= v < h * Z and d[v, u] > 1.9:
                inner.append((x + x0, y + y0))
    p = np.concatenate([ring, np.float32(inner).reshape(-1, 2)])
    keep = []
    for a, b, c in Delaunay(p).simplices:
        q = (p[a] + p[b] + p[c]) / 3
        u, v = ((q - (x0, y0)) * Z).astype(int)
        if m[min(v, h * Z - 1), min(u, w * Z - 1)]:
            r, q = p[b] - p[a], p[c] - p[a]
            area = r[0] * q[1] - r[1] * q[0]
            keep.append([int(a), int(b), int(c)] if area < 0 else [int(a), int(c), int(b)])
    H = []
    for i, (x, y) in enumerate(p):
        u, v = int((x - x0) * Z), int((y - y0) * Z)
        H.append(0.0 if i < len(ring) else float(high[v, u]))
    return dict(rim=len(ring), p=[[round(float(x), 1), round(float(y), 1), round(z, 2)] for (x, y), z in zip(p, H)], f=keep)


skins, meshes = {}, {}
for name in pieces:
    im, o = skin(name)
    skins[name] = im
    meshes[name] = {**mesh(name), 'at': [round(float(v), 2) for v in o], 'size': [im.shape[1] / k, im.shape[0] / k], 'inset': 3 / k}
x = y = row = 0
for name in sorted(skins, key=lambda n: -skins[n].shape[0]):
    h, w = skins[name].shape[:2]
    if x + w > S:
        x, y, row = 0, y + row + 7, 0
    place(name, skins[name], x, y)
    x += w + 7
    row = max(row, h)
Y = y + row + 8
print('pieces end at', Y)


# ---- Cards ---------------------------------------------------------------------------
serif = '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'


def pen(size, path='LiberationSans-Regular'):
    for f in (f'/usr/share/fonts/truetype/liberation/{path}.ttf', serif):
        if Path(f).exists():
            return ImageFont.truetype(f, size)


def card(w, h, rows, ink=(86, 80, 72), rule=None, base=(216, 210, 196)):
    """rows: text, height of the capitals, centre x, base line, ink, spread."""
    q = 4
    im = Image.new('RGB', (w * q, h * q), base)
    d = ImageDraw.Draw(im)
    for text, cap, cx, by, colour, wide in rows:
        f = pen(round(cap * q / 0.69), 'LiberationSans-Bold' if colour else 'LiberationSans-Regular')
        t = Image.new('L', (round(f.getlength(text)) + 8, round(cap * q * 2)), 0)
        ImageDraw.Draw(t).text((4, cap * q * 1.45), text, fill=255, font=f, anchor='ls')
        t = t.resize((max(1, round(wide * q)), t.height), Image.LANCZOS)
        im.paste(colour or ink, (round((cx - wide / 2) * q), round((by - cap * 1.45) * q)), t)
    if rule:
        for a, b, c in rule:
            d.line([(a * q, c * q), (b * q, c * q)], fill=ink, width=q)
    im = np.float32(im.resize((w, h), Image.LANCZOS))
    return im * (1 + 0.012 * noise(h, w, 1.2) + 0.01 * noise(h, w, 20))[..., None]


gold = (120, 90, 42)
cards = {
    # Capitals taller at the head of each word, as printed.
    'card prix': card(300, 118, [('G', 40, 34, 74, gold, 30), ('RAND', 31, 98, 74, gold, 94), ('P', 40, 178, 74, gold, 25), ('RIX', 31, 224, 74, gold, 62)], rule=[(26, 274, 88)]),
    'card detail': card(214, 118, [('MANUFACTURE DES GANTS ALEXANDRE', 9, 107, 22, None, 190), ('Vente au', 12, 66, 48, None, 56), ('DETAIL', 15, 140, 49, (58, 52, 46), 76), ('pendant l’Exposition', 11, 107, 72, None, 130), ('SEULEMENT', 13, 107, 98, None, 100)], rule=[(14, 200, 29)]),
    'card retail': card(214, 118, [('ALEXANDRE GLOVES FACTORY', 9, 107, 22, None, 180), ('Our Gloves are sold', 12, 96, 48, None, 146), ('at', 11, 66, 70, None, 14), ('RETAIL', 14, 118, 71, (58, 52, 46), 74), ('during the Exhibition', 11, 118, 90, None, 140), ('ONLY', 14, 38, 108, (58, 52, 46), 50)], rule=[(14, 200, 29)]),
    'card paris': card(196, 96, [('Pas de', 17, 98, 30, (74, 67, 57), 64), ('Maison de Détail', 18, 98, 60, (74, 67, 57), 168), ('dans Paris', 17, 98, 88, (74, 67, 57), 100)]),
    'card number': card(34, 26, [('32', 15, 17, 20, None, 16)]),
}
x = 0
for name, im in cards.items():
    place(name, im, x, Y)
    x += im.shape[1] + 8


def modeles(w=330, h=214):
    """The bag maker's card: a script between two sprigs. The name is read as Simone Gans."""
    q = 3
    im = Image.new('RGB', (w * q, h * q), (218, 212, 198))
    d = ImageDraw.Draw(im)
    script = lambda s: ImageFont.truetype(str(next(Path('/usr/share/fonts').rglob('*Serif-Italic.ttf'))), s * q)
    ink = (80, 73, 64)
    for text, s, cy in (('Les Modèles', 23, 34), ('de', 18, 58), ('Simone Gans', 40, 98), ('Sacs à Main · Colifichets', 15, 134), ('175, rue St Honoré, Paris', 21, 184)):
        d.text((w * q / 2, cy * q), text, fill=ink, font=script(s), anchor='mm')
    for s in (-1, 1):
        x = (w / 2 + s * w * 0.4) * q
        for j in range(24):
            y = (14 + j * 8) * q
            if j % 2:
                d.line([(x, y), (x, y + 5 * q)], fill=ink, width=q)
        for a, b in ((26, 1), (188, -1)):
            for j in range(3):
                c = (w / 2 + s * (w * 0.445 - j * 5)) * q
                d.ellipse([c - 4 * q, (a + b * j * 9 - 6) * q, c + 4 * q, (a + b * j * 9 + 6) * q], outline=ink, width=q)
    im = np.float32(im.resize((w, h), Image.LANCZOS))
    return im * (1 + 0.012 * noise(h, w, 1.2))[..., None]


place('card modeles', modeles(), 1300, Y)

# ---- Iron, cloth, wood, glass ----------------------------------------------------------


def iron(w=256, h=128):
    """Black iron rubbed bright on its blows, brown in the lee."""
    n = noise(h, w, 1.1) * 0.4 + noise(h, w, 4) * 0.6 + noise(h, w, 22) * 0.5
    im = rgb((86, 80, 73)) * (1 + 0.1 * n)[..., None]
    return im + np.clip(noise(h, w, 2, 1.2) - 1.3, 0, 1)[..., None] * rgb((26, 18, 10))


def cloth(w=300, h=200):
    y, x = np.mgrid[:h, :w]
    t = np.where((x + y) % 2, 1, -1) * 0.4 + noise(h, w, 0.4, 5) * 0.6 + noise(h, w, 5, 0.4) * 0.6
    return rgb((226, 214, 188)) * (1 + 0.02 * t + 0.02 * noise(h, w, 30))[..., None]


def mosaic(w=512, h=48):
    """Bars of mirror and gilt glass across every stroke of the names."""
    im = np.zeros((h, w, 3), np.float32)
    x = 0
    tones = [(240, 232, 208), (186, 170, 140), (228, 216, 186), (132, 116, 92), (246, 240, 222), (168, 150, 118)]
    i = 0
    while x < w:
        n = int(rng.integers(5, 11))
        c = np.float32(tones[i % 6]) * rng.uniform(0.86, 1.06)
        im[:, x : x + n] = c * (1 + 0.12 * np.linspace(1, -1, h))[:, None, None]
        im[:, x : x + 1] *= 0.72
        x += n
        i += 1
    # Hand cut, so no joint runs quite true.
    slip = np.int32(np.round(noise(h, w, 2.5, 5) * 1.2))
    im = np.take_along_axis(im, np.clip(np.arange(w)[None] + slip, 0, w - 1)[..., None].repeat(3, 2), 1)
    return im * (1 + 0.07 * noise(h, w, 1.5))[..., None]


def wood(w=256, h=256, tone=(70, 44, 30)):
    v = noise(h, w, 0.8, 60) * 0.6 + noise(h, w, 2.4, 90) * 0.5
    return rgb(tone) * (1 + 0.075 * v)[..., None]


def plain(tone, w=96, h=96, amount=0.02):
    return rgb(tone) * (1 + amount * noise(h, w, 1) + amount * noise(h, w, 16))[..., None]


def chequer(w=200, h=200):
    y, x = np.mgrid[:h, :w]
    on = ((x // 50 + y // 50) % 2).astype(np.float32)[..., None]
    straw = 1 + 0.05 * noise(h, w, 0.5, 4) + 0.05 * noise(h, w, 4, 0.5)
    return (rgb((206, 184, 140)) * on + rgb((70, 50, 38)) * (1 - on)) * straw[..., None]


def marbled(n=296):
    """Printed paper: rings of every size touch, with a pale line between."""
    im = np.full((n, n), 0.0, np.float32)
    c = rng.uniform(0, n, (420, 2))
    r = rng.gamma(2.0, 3.6, 420) + 2.5
    y, x = np.mgrid[:n, :n].astype(np.float32)
    first = np.full((n, n), 1e6, np.float32)
    second = first.copy()
    own = np.zeros((n, n), np.int32)
    for i in range(len(c)):
        dx = np.abs(x - c[i, 0])
        dy = np.abs(y - c[i, 1])
        d = np.hypot(np.minimum(dx, n - dx), np.minimum(dy, n - dy)) - r[i]
        near = d < first
        second = np.where(near, first, np.minimum(second, d))
        own = np.where(near, i, own)
        first = np.minimum(first, d)
    gap = second - first
    ring = np.exp(-((gap - 1.0) / 1.1) ** 2) + 0.35 * np.exp(-((first + 3.2) / 0.9) ** 2)
    tone = rng.uniform(0.82, 1.18, len(c))[own]
    im = rgb((58, 52, 56)) * tone[..., None]
    return im * (1 - 0.75 * np.clip(ring, 0, 1))[..., None] + rgb((158, 146, 120)) * 0.75 * np.clip(ring, 0, 1)[..., None]


def mirror(w=300, h=360):
    """A soft street in the mirror: pale sky and paving between dark uprights. Inferred."""
    im = np.zeros((h, w, 3), np.float32)
    t = np.linspace(0, 1, h)[:, None, None]
    im[:] = rgb((206, 210, 206)) * (1 - 0.25 * t) + rgb((150, 140, 124)) * 0.25 * t
    for a, b, c in ((0.0, 0.1, 40), (0.24, 0.29, 60), (0.34, 0.66, 74), (0.72, 0.8, 48), (0.93, 1.0, 38)):
        im[:, int(a * w) : int(b * w)] = c
    im[int(h * 0.7) :] = im[int(h * 0.7) :] * 0.45 + 48
    return cv2.GaussianBlur(im, (0, 0), 5)


def bead(w=128, h=64):
    y, x = np.mgrid[:h, :w]
    c = np.hypot((x % 8) - 3.5, (y % 8) - 3.5)
    return rgb((188, 186, 176)) * np.clip(1.15 - 0.16 * c, 0.4, 1.2)[..., None]


x = 0
for name, im in (('iron', iron(256, 92)), ('cloth', cloth(300, 92)), ('mosaic', mosaic()), ('white', plain((238, 230, 210), 180, 60, 0.014))):
    place(name, im, x, Y + 126)
    x += im.shape[1] + 8
x = 1640
for name, im in (('pole', plain((206, 200, 184))), ('brass', plain((168, 130, 74), 64, 64)), ('dark', plain((46, 38, 34), 64, 64, 0.05)), ('chain', bead())):
    place(name, im, x, Y)
    x += im.shape[1] + 8
place('chequer', chequer(200, 112), 1640, Y + 104)
Y += 226


def marble(t):
    """Black marble with white and grey veins, on the outlines of the plate."""
    w, h = t['size']
    s = 0.72
    W, H = round(w * s), round(h * s)
    im = rgb((38, 36, 36)) * (1 + 0.12 * noise(H, W, 5) + 0.1 * noise(H, W, 30))[..., None]
    for tone, soft, r in zip(((52, 49, 47), (112, 105, 96), (230, 224, 210)), (1.3, 0.8, 0.5), t['rings']):
        m = cv2.GaussianBlur(rings(r, 0, 0, W, H, s), (0, 0), soft)[..., None]
        im = im * (1 - m) + rgb(tone) * m
    return im * (1 + 0.02 * noise(H, W, 1))[..., None]


a, b = (marble(t) for t in trace['marble'])
place('marble left', a, 0, Y)
place('marble right', b, a.shape[1] + 8, Y)
x = a.shape[1] + b.shape[1] + 16
place('marbled', marbled(), x, Y)
place('mirror', mirror(230, 296), x + 308, Y)
Y += a.shape[0] + 8


# ---- The painted frieze ----------------------------------------------------------------
def frieze():
    """Great dark hands on pale boards. Only what the plate shows is drawn."""
    x0, y0, x1, y1 = frieze_box
    s = 0.79
    W, H = round((x1 - x0) * s), round((y1 - y0) * s)
    im = rgb((178, 164, 138)) * (1 + 0.03 * noise(H, W, 1, 30) + 0.03 * noise(H, W, 24))[..., None]

    def soft(p, closed):
        """A brush rounds the corners."""
        p = np.float32(p)
        for _ in range(2):
            q = np.roll(p, -1, 0) if closed else p[1:]
            a = p if closed else p[:-1]
            p = np.stack([a * 0.88 + q * 0.12, a * 0.12 + q * 0.88], 1).reshape(-1, 2)
        return p

    lines = np.zeros((H * Q, W * Q), np.uint8)
    at = lambda p: np.int32((np.float32(p) - (x0, y0)) * s * Q * 16)
    for p in painted['lines']:
        cv2.polylines(lines, [at(p if len(p) == 2 else soft(p, False))], False, 255, 5, cv2.LINE_AA, 4)
    for x, y, r in painted['ring']:
        cv2.circle(lines, at([(x, y)])[0].tolist(), int(r * s * Q * 16), 255, 5, cv2.LINE_AA, 4)
    for key, tone in (('mid', (104, 84, 66)), ('dark', (48, 36, 34)), ('pale', (150, 134, 108)), (None, (52, 40, 36))):
        if key:
            m = rings([soft(p, True) for p in painted[key]], x0, y0, W, H, s)
        else:
            m = cv2.resize(lines, (W, H), interpolation=cv2.INTER_AREA).astype(np.float32) / 255
        im = im * (1 - m[..., None]) + rgb(tone) * m[..., None] * (1 + 0.05 * noise(H, W, 8))[..., None]
    return im


place('frieze', frieze(), 0, Y)


def notice(w=520, h=250, s=0.76):
    """Boxed notice below the frieze. The plate gives every word."""
    pale = (222, 214, 192)
    rows = [('ALEXANDRE', 27, 260, 40, pale, 430), ('KID GLOVES', 13, 260, 74, pale, 200), ('GRAND PRIX PARIS 1900', 17, 260, 114, pale, 336), ('MARSHALL FIELD & Cº', 27, 260, 194, pale, 438), ('CHICAGO · NEW YORK', 13, 260, 219, pale, 270), ('SOLE AGENTS for U.S.A', 14, 260, 243, pale, 300)]
    im = card(w, h, rows, base=(96, 88, 76))
    im[142:146, 215:305] = pale
    im[150:154, 215:305] = pale
    return cv2.resize(im, None, fx=s, fy=s, interpolation=cv2.INTER_AREA)


place('notice', notice(), 996, Y)
x = 1400
for name, im in (('wood', wood(130, 190)), ('boards', wood(180, 190, (118, 100, 78))), ('panel', plain((176, 166, 146), 140, 190, 0.007)), ('floor', wood(170, 190, (120, 100, 76)))):
    place(name, im, x, Y)
    x += im.shape[1] + 6
Y += 194


def lit_name(w=420, h=86):
    """White letters on the lit glass over the door, broad and close."""
    q = 4
    m = np.zeros((h * q, w * q), np.uint8)
    glyphs = {
        'A': [[(0, 1), (0.36, 0), (0.64, 0), (1, 1)], [(0.16, 0.66), (0.84, 0.66)]],
        'L': [[(0, 0), (0, 1), (1, 1)]],
        'E': [[(1, 0), (0, 0), (0, 1), (1, 1)], [(0, 0.52), (0.84, 0.52)]],
        'X': [[(0, 0), (1, 1)], [(1, 0), (0, 1)]],
        'N': [[(0, 1), (0, 0), (0.3, 0), (0.9, 1), (1, 1), (1, 0)]],
        'D': [[(0, 0), (0, 1), (0.62, 1), (1, 0.8), (1, 0.2), (0.62, 0), (0, 0)]],
        'R': [[(0, 1), (0, 0), (0.74, 0), (1, 0.14), (1, 0.42), (0.74, 0.56), (0, 0.56)], [(0.46, 0.56), (1, 1)]],
    }
    wide = [1.05, 0.66, 0.72, 1, 1.05, 0.92, 0.95, 0.94, 0.72]
    unit = (w - 26 - 8 * 11) / sum(wide)
    x = 13.0
    for c, v in zip('ALEXANDRE', wide):
        for p in glyphs[c]:
            pts = np.float32([(x + a * v * unit, 16 + b * (h - 32)) for a, b in p])
            cv2.polylines(m, [np.int32(pts * q * 16)], False, 255, 6 * q, cv2.LINE_AA, 4)
        x += v * unit + 11
    m = cv2.resize(m, (w, h), interpolation=cv2.INTER_AREA)[..., None].astype(np.float32) / 255
    return (rgb((214, 190, 142)) * (1 - m) + rgb((255, 250, 236)) * m) * (1 + 0.012 * noise(h, w, 12))[..., None]


place('lit name', lit_name(), 0, Y)
place('pebble', iron(400, 86), 430, Y)


def blind(w=1190, h=52):
    """The blind rolled up in its frame: split cane, bound at even steps."""
    q = 4
    im = np.zeros((h * q, w * q, 3), np.float32)
    n = 13
    for i in range(n):
        a, b = round(i * h * q / n), round((i + 1) * h * q / n)
        t = noise(b - a, w * q, 40, 1.2)
        curve = 1 - 0.42 * np.abs(np.linspace(-1, 1, b - a)) ** 3
        im[a:b] = rgb((136, 114, 78)) * (rng.uniform(0.9, 1.06) * curve[:, None] * (1 + 0.1 * t))[..., None]
    for x in np.linspace(12, w - 12, 33):
        im[:, int(x * q) : int((x + 1.4) * q)] *= 0.72
    pic = Image.fromarray(np.clip(im, 0, 255).astype(np.uint8))
    d = ImageDraw.Draw(pic)

    def word(t, x0, x1, cap, fill, edge=None):
        f = pen(round(cap * q / 0.69), 'LiberationSans-Bold')
        step = (x1 - x0) * q / len(t)
        for i, c in enumerate(t):
            d.text((x0 * q + (i + 0.5) * step, h * q * 0.52), c, font=f, fill=fill, anchor='mm', stroke_width=q if edge else 0, stroke_fill=edge)

    word('DÉTAIL', 24, 148, 17, (250, 246, 232))
    word('RETAIL', 1040, 1164, 17, (250, 246, 232))
    word('GANTS', 318, 492, 29, (78, 62, 44), (236, 226, 200))
    word('ALEXANDRE', 548, 866, 29, (78, 62, 44), (236, 226, 200))
    return np.float32(pic.resize((w, h), Image.LANCZOS))


place('blind', blind(), 838, Y)
print('ends at', Y + 86)

Image.fromarray(atlas).save(root / 'src/alexandre.webp', quality=88, method=6)
(here / 'alexandre.json').write_text(json.dumps({q: [round(v / S, 6) for v in r] for q, r in rects.items()}, indent=1) + '\n')
(here / 'alexandre_mesh.json').write_text(json.dumps(meshes, separators=(',', ':')) + '\n')
print(sum(len(m['p']) for m in meshes.values()), 'points', sum(m['rim'] for m in meshes.values()), 'on edges')
# The baker needs where each piece belongs, without the outlines.
(here / 'alexandre_look.mjs').write_text(
    '// Written by alexandre_prints.py: set, depth behind the glass, swell, look.\n// prettier-ignore\nexport const pieces = '
    + json.dumps({n: v[:4] for n, v in pieces.items()}, ensure_ascii=False) + '\n'
)
