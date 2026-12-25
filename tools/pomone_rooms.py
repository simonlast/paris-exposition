"""Draw the mosaic floor of Pomone's hall and the carpets and papers of its rooms.

python3 tools/pomone_rooms.py writes src/places/pomone/floor.webp and rooms.webp.
Patterns are redrawn, by eye, from the hall photograph and from plates XXX and
XXXI of the official report. The photographs have no colour: every hue is a
guess. The painting is a small crop of plate XXX (CNUM), tinted.
Usage with the painting: python3 tools/pomone_rooms.py <plate XXX>
"""
import sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy.ndimage import gaussian_filter, map_coordinates
from scipy.spatial import cKDTree

out = Path('src/places/pomone/pomone')
out.mkdir(exist_ok=True)
rng = np.random.default_rng(1925)


def rgb(h):
    return np.array([(h >> 16) & 255, (h >> 8) & 255, h & 255], float)


# ---------------------------------------------------------------- floor
# One repeat is 2.5 m. Pale slabs, about half a metre a side, lie among small
# dark chips, with paired lines of pale chips winding between them.
N = 1536
cells = 4
tri = Image.new('L', (N, N))
pen = ImageDraw.Draw(tri)
turns = [[0, 95, 35, 180], [150, 20, 200, 65], [30, 110, 5, 125], [185, 50, 95, 20]]
step = N / cells
for j in range(cells):
    for i in range(cells):
        cx = (i + 0.5 + (0.24 if j % 2 else -0.1) + rng.uniform(-0.05, 0.05)) * step
        cy = (j + 0.5 + rng.uniform(-0.06, 0.06)) * step
        a = np.radians(turns[j][i] + rng.uniform(-9, 9))
        r = 0.315 / 2.5 * N
        pts = [(cx + r * np.sin(a + k * 2.0944), cy - r * np.cos(a + k * 2.0944)) for k in range(3)]
        for ox in (-N, 0, N):
            for oy in (-N, 0, N):
                pen.polygon([(x + ox, y + oy) for x, y in pts], fill=255)
slab = np.asarray(tri) > 127


def noise(size, blur):
    n = gaussian_filter(rng.normal(size=(size, size)), blur, mode='wrap')
    return n / n.std()


warp = noise(N, 60) * 26
y, x = np.mgrid[0:N, 0:N].astype(float)
w = 2 * np.pi / N


def vein(phase):
    # Two winding families of lines, periodic over the repeat.
    a = np.sin(2 * w * (x + warp) + 1.3 * np.sin(w * y * 2 + phase) + phase)
    b = np.sin(2 * w * (y + warp.T) + 1.5 * np.sin(w * x + 2 * phase) + 2.1 * phase)
    return np.minimum(np.abs(a), np.abs(b)), a * b


line, zone = vein(0.7)
grid = N / 9.6
g = int(round(grid))
gx, gy = np.meshgrid(np.arange(g), np.arange(g))
pts = (np.stack([gx, gy], -1).reshape(-1, 2) + 0.5 + rng.uniform(-0.33, 0.33, (g * g, 2))) * N / g
wrap = np.concatenate([pts + [ox, oy] for ox in (-N, 0, N) for oy in (-N, 0, N)])
owner = np.tile(np.arange(g * g), 9)
near = (np.abs(wrap - N / 2) < N / 2 + 40).all(1)
tree = cKDTree(wrap[near])
d, k = tree.query(np.stack([x, y], -1).reshape(-1, 2), k=2)
who = owner[near][k[:, 0]].reshape(N, N)
joint = ((d[:, 1] - d[:, 0]).reshape(N, N)) < 1.5
at = np.clip(pts.astype(int), 0, N - 1)
deep = np.array([rgb(h) for h in (0x67655A, 0x5A5E56, 0x736C5E, 0x63564A, 0x52574F)])
light = np.array([rgb(h) for h in (0x7F7660, 0x8A7C62, 0x6F6B58, 0x93835F, 0x75694F)])
pale = np.array([rgb(h) for h in (0xCDBF9E, 0xD9CCAC, 0xC2B08A)])
pick = rng.integers(0, 60, g * g)
inzone = zone[at[:, 1], at[:, 0]] > 0.06
chip = np.where(inzone[:, None], light[pick % 5], deep[pick % 5])
onvein = line[at[:, 1], at[:, 0]]
chip = np.where((onvein < 0.085)[:, None], pale[pick % 3], chip)
chip *= rng.uniform(0.84, 1.13, (g * g, 1))
floor = chip[who]
floor[joint] = floor[joint] * 0.45 + rgb(0x3A352C) * 0.55
marble = rgb(0xDDD3BD) * (1 + 0.035 * noise(N, 40) + 0.02 * noise(N, 6) + 0.012 * noise(N, 0.8))[..., None]
floor = np.where(slab[..., None], marble, floor)
edge = np.asarray(tri.filter(ImageFilter.FIND_EDGES)) > 30
floor[edge] = floor[edge] * 0.6
Image.fromarray(np.clip(floor, 0, 255).astype('u1')).save(out / 'floor.webp', quality=84, method=6)

# ---------------------------------------------------------------- rooms
# Left to right and top to bottom, in pixels: dining carpet 0,0 720x1100,
# salon carpet 720,0 1328x880, leaf paper 0,1100 512x948, damask 512,1100
# 512x512, painting 1024,900 540x580, study carpet 1024,1500 1000x540.
S = 2
page = Image.new('RGB', (2048 * S, 2048 * S), (90, 70, 50))


def put(im, px, py):
    page.paste(im, (px * S, py * S))


def leafpoly(cx, cy, length, wide, a, bend=0.0):
    t = np.linspace(0, 1, 14)
    half = wide * np.sin(np.pi * t**0.8) * 0.5
    mid = np.stack([t * length, bend * length * t * t], 1)
    up = mid + np.stack([0 * t, half], 1)
    dn = (mid - np.stack([0 * t, half], 1))[::-1]
    p = np.concatenate([up, dn])
    c, s = np.cos(a), np.sin(a)
    return [(cx + u * c - v * s, cy + u * s + v * c) for u, v in p]


def blossom(d, x, y, r, tone, heart, dark, lobes):
    a0 = rng.uniform(0, 6.3)
    t = np.linspace(0, 2 * np.pi, 80)
    q = r * (0.84 + 0.16 * np.abs(np.cos(lobes * t / 2 + a0)) ** 0.6)
    squash = rng.uniform(0.7, 1)
    tilt = rng.uniform(0, 3.1)
    u, v = q * np.cos(t), q * np.sin(t) * squash
    d.polygon(list(zip(x + u * np.cos(tilt) - v * np.sin(tilt), y + u * np.sin(tilt) + v * np.cos(tilt))), fill=tone)
    for k in range(lobes):
        a = a0 + k * 2 * np.pi / lobes + tilt
        d.line([(x + 0.3 * r * np.cos(a), y + 0.3 * r * np.sin(a)), (x + 0.72 * r * np.cos(a), y + 0.72 * r * np.sin(a) * squash)], fill=dark, width=max(2, int(r * 0.05)))
    d.ellipse([x - 0.27 * r, y - 0.25 * r, x + 0.27 * r, y + 0.25 * r], fill=heart)
    d.arc([x - 0.55 * r, y - 0.52 * r, x + 0.5 * r, y + 0.5 * r], a0 * 57, a0 * 57 + 190, fill=dark, width=max(2, int(r * 0.05)))


def garden(size, ground, tones, hearts, dark, leaves, count, r0, r1, gap):
    im = Image.new('RGB', size, ground)
    d = ImageDraw.Draw(im)
    placed = []
    for _ in range(count * 60):
        r = rng.uniform(r0, r1)
        px, py = rng.uniform(0, size[0]), rng.uniform(0, size[1])
        if all((px - a) ** 2 + (py - b) ** 2 > (gap * (r + c)) ** 2 for a, b, c in placed):
            placed.append((px, py, r))
        if len(placed) >= count:
            break
    for px, py, r in placed:
        for _ in range(4):
            a = rng.uniform(0, 6.3)
            d.polygon(leafpoly(px + 0.7 * r * np.cos(a), py + 0.7 * r * np.sin(a), r * rng.uniform(0.9, 1.4), r * 0.42, a + rng.uniform(-0.7, 0.7), rng.uniform(-0.3, 0.3)), fill=leaves[rng.integers(len(leaves))])
    for px, py, r in placed:
        blossom(d, px, py, r, tones[rng.integers(len(tones))], hearts[rng.integers(len(hearts))], dark, rng.integers(5, 8))
    return im


def pile(im, amount=9):
    a = np.asarray(im).astype(float)
    n = rng.normal(size=a.shape[:2]) * amount
    n += gaussian_filter(rng.normal(size=a.shape[:2]), (1, 14)) * 60
    return Image.fromarray(np.clip(a + n[..., None], 0, 255).astype('u1'))


# Dining room: big pale blooms packed on a dark ground, a pale border and a line.
w0, h0 = 720 * S, 1100 * S
im = Image.new('RGB', (w0, h0), (196, 176, 138))
d = ImageDraw.Draw(im)
m = 60 * S
d.rectangle([m * 0.55, m * 0.55, w0 - m * 0.55, h0 - m * 0.55], outline=(52, 40, 34), width=9 * S)
inner = garden((w0 - 2 * m, h0 - 2 * m), (48, 36, 34), [(214, 192, 150), (203, 164, 124), (222, 206, 172), (190, 138, 104)], [(150, 92, 62), (120, 70, 52)], (112, 78, 56), [(140, 132, 88), (110, 112, 80), (168, 152, 104)], 210, 30 * S, 56 * S, 0.86)
im.paste(inner, (m, m))
put(pile(im), 0, 0)

# Salon: a pale field with a dense oval garland and scattered sprays.
w0, h0 = 1328 * S, 880 * S
field = Image.new('RGB', (w0, h0), (204, 186, 150))
d = ImageDraw.Draw(field)
for i in range(0, w0, 26 * S):
    for j in range(0, h0, 26 * S):
        d.rectangle([i, j, i + 12 * S, j + 12 * S], outline=(192, 172, 136), width=S)
for n in range(620):
    a = rng.uniform(0, 6.283)
    q = 0.80 + rng.normal() * 0.075
    px, py = w0 / 2 + q * w0 * 0.43 * np.cos(a), h0 / 2 + q * h0 * 0.43 * np.sin(a)
    if n < 380:
        d.polygon(leafpoly(px, py, rng.uniform(20, 38) * S, 12 * S, rng.uniform(0, 6.3), 0.2), fill=[(128, 118, 82), (150, 134, 92), (98, 88, 66)][n % 3])
    else:
        blossom(d, px, py, rng.uniform(9, 21) * S, [(186, 118, 98), (214, 168, 132), (150, 78, 74), (224, 204, 170)][n % 4], (120, 66, 50), (118, 74, 60), 6)
for n in range(150):
    px, py = rng.uniform(0.05, 0.95) * w0, rng.uniform(0.05, 0.95) * h0
    d.polygon(leafpoly(px, py, 24 * S, 9 * S, rng.uniform(0, 6.3), 0.3), fill=(150, 126, 96))
d.rectangle([10 * S, 10 * S, w0 - 10 * S, h0 - 10 * S], outline=(120, 82, 62), width=10 * S)
put(pile(field, 7), 720, 0)

# Dining room paper: climbing sprigs of three to five leaves on a warm ground.
w0, h0 = 512 * S, 948 * S
im = Image.new('RGB', (w0, h0), (188, 166, 128))
d = ImageDraw.Draw(im)
for col in range(3):
    for row in range(6):
        px = (col + 0.5 + rng.uniform(-0.12, 0.12)) * w0 / 3
        py = (row + (0.25 if col % 2 else 0.75)) * h0 / 6
        lean = rng.uniform(-0.35, 0.35)
        for ox, oy in ((0, 0), (0, h0), (0, -h0)):
            tip = (px + 70 * S * np.sin(lean) + ox, py - 70 * S * np.cos(lean) + oy)
            root = (px + ox, py + 40 * S + oy)
            d.line([root, (px + ox, py + oy), tip], fill=(92, 70, 48), width=2 * S)
            for q, side in ((0.0, 1), (0.25, -1), (0.5, 1), (0.75, -1), (1, 0)):
                bx, by = root[0] + (tip[0] - root[0]) * q, root[1] + (tip[1] - root[1]) * q
                a = -np.pi / 2 + lean + side * 0.95
                d.polygon(leafpoly(bx, by, 34 * S, 17 * S, a, 0.18 * side), fill=[(104, 80, 58), (120, 78, 60), (92, 88, 64)][(col + row) % 3])
put(pile(im, 5), 0, 1100)

# Salon wall silk: a small tone-on-tone damask.
w0 = h0 = 512 * S
im = Image.new('RGB', (w0, h0), (122, 92, 62))
d = ImageDraw.Draw(im)
for i in range(5):
    for j in range(4):
        px, py = (i + 0.5 * (j % 2)) * w0 / 4, (j + 0.5) * h0 / 4
        for k in range(9):
            a = k * 2 * np.pi / 9
            d.polygon(leafpoly(px, py, 52 * S, 20 * S, a, 0.35), fill=(131, 100, 68) if k % 2 else (136, 105, 72))
        d.ellipse([px - 12 * S, py - 12 * S, px + 12 * S, py + 12 * S], fill=(144, 112, 78))
put(pile(im, 6), 512, 1100)

# Study: plain dark field, two borders.
w0, h0 = 1000 * S, 540 * S
im = garden((w0, h0), (66, 58, 44), [(96, 84, 60), (84, 66, 50)], [(120, 98, 64)], (58, 48, 38), [(78, 74, 52)], 60, 24 * S, 44 * S, 1.05)
d = ImageDraw.Draw(im)
d.rectangle([0, 0, w0, h0], outline=(142, 116, 76), width=26 * S)
d.rectangle([36 * S, 36 * S, w0 - 36 * S, h0 - 36 * S], outline=(40, 32, 26), width=10 * S)
put(pile(im), 1024, 1500)

# The painting by Henri Robert fils, squared up from the plate.
if len(sys.argv) > 1:
    plate = np.asarray(Image.open(sys.argv[1]).convert('L')).astype(float)
    soft = gaussian_filter(plate, 1.1)
    corners = np.array([[907, 325], [1086, 283], [1083, 533], [905, 523]], float)
    v, u = np.mgrid[0:1:580j, 0:1:540j]
    p = [
        (1 - v) * ((1 - u) * corners[0][k] + u * corners[1][k]) + v * ((1 - u) * corners[3][k] + u * corners[2][k])
        for k in (0, 1)
    ]
    grey = map_coordinates(soft, [p[1], p[0]], order=3)
    grey = np.clip((grey - 70) / 165, 0, 1)
    stops = np.array([rgb(h) for h in (0x33301F, 0x6E6A45, 0xB69A6C, 0xECD9B4)])
    t = grey * 3
    i = np.clip(t.astype(int), 0, 2)
    paint = stops[i] + (stops[i + 1] - stops[i]) * (t - i)[..., None]
    put(Image.fromarray(paint.astype('u1')).resize((540 * S, 580 * S), Image.LANCZOS), 1024, 900)
page = page.resize((2048, 2048), Image.LANCZOS)
page.save(out / 'rooms.webp', quality=82, method=6)
