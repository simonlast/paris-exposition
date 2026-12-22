"""Copy the museum pieces that stand in the empty bridge shops.

Two Lalique vases are unrolled from the Cleveland Museum of Art's CC0 photographs.
The outline in the photograph gives the profile, the ellipse of the rim gives the
height of the camera, and every point of the turned body is then looked up in the
picture. The museum shows one third of each vase squarely, and the moulds repeat,
so that third runs three times round. Broad studio light is divided out. Prints, photographs,
silks and a bronze relief are trimmed from the museums' scans and packed in one
picture. A mat or a frame covers the trimmed edge, never the image.

Writes src/cases-glass.webp, src/cases-relief.webp, src/cases-prints.webp and
src/casesPlan.json. Pictures and links are in research/sources/bridge.json.
Usage: python3 tools/storefront/cases_prints.py <folder with the photographs>
"""

import json
import sys
from pathlib import Path

import cv2
import numpy as np
from scipy.interpolate import PchipInterpolator
from scipy.ndimage import gaussian_filter, gaussian_filter1d

root = Path(__file__).resolve().parents[2]
folder = Path(sys.argv[1])
S = 1024
W = np.array([0.07, 0.72, 0.21], np.float32)

# Rows and radii in a picture 950 rows high. The first group is moved to the
# strongest edge near it. The second was read off an enlargement.
vases = {
    'perruches': {
        'file': '138875_2.jpg', 'axis': 407, 'rim': 230, 'base': 877, 'tilt': 0.14, 'height': 0.254,
        'edge': [(290, 223), (330, 266), (380, 296), (430, 307), (480, 310), (530, 307), (600, 295), (680, 264)],
        'read': [(230, 129), (250, 130), (262, 150), (700, 250), (760, 218), (780, 205), (800, 195), (820, 180),
                 (840, 165), (860, 148), (877, 128)],
        'spread': 62, 'share': 0.85, 'glare': 1.45, 'depth': 1.35, 'foot': 0.955, 'stain': 1.6, 'tint': 1, 'lift': 1,
    },
    'plumes': {
        'file': '118069_0.jpg', 'axis': 377, 'rim': 275, 'base': 865, 'tilt': 0.17, 'height': 0.21,
        'edge': [(385, 127), (445, 197), (510, 257), (560, 286), (600, 293), (640, 283), (690, 262)],
        'read': [(275, 62), (300, 62), (330, 64), (345, 74), (720, 241), (740, 230), (760, 218), (780, 204),
                 (800, 189), (815, 181), (825, 180), (835, 181), (850, 181), (865, 177)],
        'spread': 110, 'share': 0.9, 'glare': 2.4, 'depth': 0.95, 'foot': 0.985, 'stain': 3, 'tint': 0.35, 'lift': 1.4,
    },
}


def unroll(v):
    im = cv2.imread(str(folder / v['file'])).astype(np.float32) / 255
    k = im.shape[0] / 950
    grey = cv2.GaussianBlur(cv2.cvtColor(im, cv2.COLOR_BGR2GRAY), (0, 0), 4)
    flat = (1 - v['tilt'] ** 2) ** 0.5
    points = list(v['read'])
    for y, r in v['edge']:
        found = []
        for s in (-1, 1):
            d = np.arange(-9, 9, 0.25)
            xs = (v['axis'] + s * (r + d)) * k
            line = cv2.remap(grey, xs.astype(np.float32)[None], np.full((1, len(xs)), y * k, np.float32), 1)[0]
            step = np.abs(np.gradient(gaussian_filter1d(line, 2))) * np.exp(-((d / 6) ** 2))
            found.append(r + d[np.argmax(step)])
        points.append((y, sum(found) / 2))
    points = sorted(((v['base'] - y) / flat, r) for y, r in points)
    top = (v['base'] - v['rim']) / flat
    profile = PchipInterpolator(*zip(*points))
    h = np.linspace(top * 0.999, 0, S)
    r = profile(h)
    # Even steps along the wall keep the pattern square.
    run = np.concatenate([[0], np.cumsum(np.hypot(np.diff(h), np.diff(r)))])
    h = np.interp(np.linspace(0, run[-1], S), run, h)
    r = profile(h)
    turn = np.linspace(-np.pi / 2, np.pi / 2, 2 * S)[None]
    x = (v['axis'] + r[:, None] * np.sin(turn)) * k
    y = (v['base'] - h[:, None] * flat + r[:, None] * np.cos(turn) * v['tilt']) * k
    sheet = cv2.remap(im, x.astype(np.float32), y.astype(np.float32), cv2.INTER_CUBIC)
    scale = v['height'] / top
    picked = np.linspace(0, S - 1, 72).round().astype(int)
    return np.clip(sheet, 0, 1), [[round(float(h[i] * scale), 5), round(float(r[i] * scale), 5)] for i in picked]


def tile(sheet, v):
    degree = 2 * S / 180
    a = sheet[:, int(25 * degree) : int(155 * degree)] ** 2.2
    # Divide out the broad light and the colour it carried, row by row.
    broad = gaussian_filter(a, (v['spread'] * 0.6, v['spread'], 0), mode='nearest')
    level = gaussian_filter1d(np.median(broad, axis=1), 30, axis=0)[:, None]
    a = a * np.clip(level / broad, 0.25, 2.4) ** v['share']
    # Where the wall still mirrors the lamp, return to the tone of the row.
    light = a @ W
    row = gaussian_filter1d(np.median(light, axis=1), 25)[:, None]
    over = gaussian_filter(np.clip((light / row - v['glare']) / v['glare'] * 2.5, 0, 1), 3)[..., None]
    tone = gaussian_filter1d(np.median(a, axis=1), 20, axis=0)[:, None]
    a = a * (1 - over) + tone * over
    # Colour from the table and the lamps goes. The tint of each height stays.
    light = np.maximum(a @ W, 1e-4)[..., None]
    tint = tone / (tone @ W)[..., None]
    own = a / light
    local = gaussian_filter(own, (2, 2, 0)) - gaussian_filter(own, (45, 45, 0))
    # The lamp was a little cold on one vase and warm on the other.
    tint = 1 + (tint - 1) * v['tint']
    tint = np.clip(tint + np.clip(local * v['stain'], -0.5, 0.5), 0.2, 2)
    level = gaussian_filter1d(np.median(light[..., 0], axis=1), 25)[:, None, None]
    a = light * (light / level) ** (v['depth'] - 1) * tint * v['lift']
    # The picture falls off towards the table. The glass itself does not.
    row = gaussian_filter1d(np.median(a @ W, axis=1), 25)
    a = a * np.clip(np.median(row) * 0.92 / row, 1, 2.2)[:, None, None]
    # The far sides of the foot show the table. Carry the wall down over it.
    last = int(S * v['foot'])
    a[last:] = gaussian_filter1d(a[last - 12 : last].mean(axis=0), 60, axis=0)[None]
    k = int(10 * degree)
    w = a.shape[1] - k
    f = np.linspace(0, 1, k)[None, :, None]
    f = f * f * (3 - 2 * f)
    out = a[:, :w].copy()
    out[:, :k] = a[:, :k] * f + a[:, w:] * (1 - f)
    out = cv2.resize(out, (S, S), interpolation=cv2.INTER_AREA)
    light = np.log(out @ W + 0.01)
    wrap = ['nearest', 'wrap']
    relief = gaussian_filter(light, 1.2, mode=wrap) - gaussian_filter(light, 18, mode=wrap)
    gx = np.roll(relief, -1, 1) - np.roll(relief, 1, 1)
    gy = np.gradient(relief, axis=0) * 2
    n = np.stack([-gx * 3, gy * 3, np.ones_like(relief)], -1)
    n /= np.linalg.norm(n, axis=-1, keepdims=True)
    return np.clip(out, 0, 1) ** (1 / 2.2), n[..., ::-1] * 0.5 + 0.5


# A name, its file, the crop as left, top, right, bottom in shares of the picture,
# and the height and width of that crop in metres. Pixels a millimetre at the end.
bon_ton = [0.026, 0.026, 0.974, 0.974]
RM, WIDE = (0.233, 0.1815), (0.237, 0.151)
sheets = {
    'belvedere': ('pl/fgeVT', bon_ton, RM, 2.5),
    'infante': ('pl/mfewB', bon_ton, RM, 2.5),
    'matin': ('pl/ZyNDM', bon_ton, RM, 2.5),
    'eros': ('pl/NDaag', bon_ton, RM, 2.5),
    'empire': ('pl/bouoB', bon_ton, RM, 2.5),
    'berger': ('pl/LwKyG', bon_ton, RM, 2.5),
    'cruche': ('pl/SVJjO', bon_ton, WIDE, 2.5),
    'tigre': ('PfyrHh', bon_ton, RM, 2.5),
    'fourrures': ('PEYxTA', bon_ton, RM, 2.5),
    'hermine': ('PwrMmg', bon_ton, RM, 2.5),
    'automne': ('PFRyfE', bon_ton, RM, 2.5),
    'sport': ('PmTtEh', bon_ton, RM, 2.5),
    'hindoustan': ('PBNPAg', bon_ton, RM, 2.5),
    'rosalinde': ('PVXbxo', bon_ton, RM, 2.5),
    'rubinstein': ('PPRcSG', bon_ton, RM, 2.5),
    'chapeau': ('PZSGQe', bon_ton, RM, 2.5),
    'madras': ('PxFmnb', bon_ton, RM, 2.5),
    'toilette': ('PqrqWW', bon_ton, WIDE, 2.5),
    'este': ('PJWoLo', bon_ton, WIDE, 2.5),
    'incantation': ('PLbIHe', bon_ton, WIDE, 2.5),
    'fleurs': ('PKCNEK', bon_ton, WIDE, 2.5),
    'graces': ('PkSGEr', bon_ton, WIDE, 2.5),
    'papillons': ('Pkleiy', bon_ton, WIDE, 2.5),
    'oiseau': ('PGPhjQ', bon_ton, WIDE, 2.5),
    # Measured from the plate mark or the image, whose size is published.
    'balcon': ('CMA108336', [0.012, 0.012, 0.988, 0.988], (0.31, 0.218), 2.5),
    'bistro': ('CMA108339', [0.012, 0.012, 0.988, 0.95], (0.29, 0.249), 2.5),
    'patisserie': ('CMA108342', [0.012, 0.012, 0.988, 0.985], (0.3, 0.244), 2.5),
    'terrasse': ('CMA107727', [0.012, 0.03, 0.985, 0.975], (0.172, 0.247), 2.8),
    'rochelle': ('CMA133648', [0.01, 0.012, 0.99, 0.975], (0.19, 0.247), 2.5),
    'royale': ('CMA133643', [0.01, 0.012, 0.99, 0.985], (0.17, 0.252), 2.5),
    'sceaux': ('CMA162339', [0.03, 0.02, 0.965, 0.965], (0.22, 0.169), 2.8),
    'nymphea': ('CMA162340', [0.03, 0.028, 0.97, 0.965], (0.212, 0.168), 2.8),
    'encelade': ('CMA152231', [0.01, 0.01, 0.99, 0.99], (0.22, 0.171), 2.8),
    'signac': ('CMA133284', [0.004, 0.006, 0.985, 0.985], (0.294, 0.45), 2),
    'terre': ('loc_3f03862u.tif', [0.038, 0.047, 0.968, 0.955], (0.78, 1.17), 1.15),
    # The museum pictures a part of the longest lengths. Only that part is shown.
    'plumage': ('CH1938-82-106-a_d', [0.028, 0.012, 0.972, 0.965], (0.48, 0.298), 1.4),
    'coquilles': ('CH1938-82-116-a_h', [0.05, 0.01, 0.95, 0.99], (0.82, 0.266), 1.4),
    'volutes': ('CH1938-82-197', [0.05, 0.055, 0.81, 0.94], (0.51, 0.62), 1.6),
}


def write(name, im, quality):
    cv2.imwrite(str(root / 'src' / name), (np.clip(im, 0, 1) * 255).round().astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, quality])


def cut(file, crop):
    name = file if '.' in file else file + '.jpg'
    im = cv2.imread(str(folder / name))
    h, w = im.shape[:2]
    left, top, right, low = crop
    return im[int(h * top) : int(h * low), int(w * left) : int(w * right)]


def pack(sizes, wide):
    """Shelves, the tallest first. Every sheet keeps a margin of its own edge."""
    x = y = shelf = 0
    at = {}
    for name, (w, h) in sorted(sizes.items(), key=lambda q: -q[1][1]):
        if x + w > wide:
            x, y, shelf = 0, y + shelf, 0
        at[name] = (x, y)
        x, shelf = x + w, max(shelf, h)
    return at, y + shelf


plan = {'vases': {}, 'plates': {}}
colour, relief = [], []
for name, v in vases.items():
    sheet, profile = unroll(v)
    c, n = tile(sheet, v)
    colour.append(c)
    relief.append(n)
    plan['vases'][name] = {'row': len(colour) - 1, 'profile': profile}
write('cases-glass.webp', np.vstack(colour), 88)
write('cases-relief.webp', np.vstack(relief), 90)

# The bronze of the relief, from the picture made for Hébrard's window.
bronze = cv2.imread(str(root / 'tools/storefront/hebrard/hebrard.webp'))
place = json.loads((root / 'tools/storefront/hebrard.json').read_text())['relief']
bh, bw = bronze.shape[:2]
pictures = {'pommes': bronze[int(bh * place[1]) : int(bh * (place[1] + place[3])), int(bw * place[0]) : int(bw * (place[0] + place[2]))]}
for name, (file, crop, (tall, wide), fine) in sheets.items():
    im = cut(file, crop)
    size = (round(wide * 1000 * fine), round(tall * 1000 * fine))
    pictures[name] = cv2.resize(im, size, interpolation=cv2.INTER_AREA)
    plan['plates'][name] = {'size': [wide, tall]}
edge, across = 6, 4096
at, down = pack({k: (p.shape[1] + 2 * edge, p.shape[0] + 2 * edge) for k, p in pictures.items()}, across)
down = -(-down // 4) * 4
plan['sheet'] = [across, down]
atlas = np.full((down, across, 3), 200, np.uint8)
for name, p in pictures.items():
    x, y = at[name]
    h, w = p.shape[:2]
    atlas[y : y + h + 2 * edge, x : x + w + 2 * edge] = cv2.copyMakeBorder(p, edge, edge, edge, edge, cv2.BORDER_REPLICATE)
    cell = [(x + edge) / across, 1 - (y + edge) / down, (x + edge + w) / across, 1 - (y + edge + h) / down]
    plan['plates'].setdefault(name, {})['cell'] = [round(c, 6) for c in cell]
write('cases-prints.webp', atlas.astype(np.float32) / 255, 82)
low = json.loads((root / 'tools/storefront/hebrard-relief.json').read_text())
plan['relief'] = {'cell': plan['plates'].pop('pommes')['cell'], 'rise': low}
(root / 'src/casesPlan.json').write_text(json.dumps(plan) + '\n')
