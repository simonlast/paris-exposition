"""Painted cloth, boards and vaults of the two river restaurants and the boat
La Tamise, on one sheet. The tent comes straight from A45418: denoised on the
plate, laid flat and cleared of its cast. What that plate shows too small to
lift is redrawn at the size and colour measured in A45418, A45566S and A73765X.
src/places/river/sheet.ts holds the same table of places.

    python3 tools/riverPaint.py <folder with A45418.jpg, the Albert-Kahn scan>
"""
from pathlib import Path
import math
import sys

import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
PLATES = Path(sys.argv[1])
SIZE = 2048
# x, y, width and height on the sheet, in pixels.
PLACES = {
    'front': (0, 0, 1984, 284),
    'crown': (0, 292, 1480, 260),
    'side': (0, 560, 1680, 284),
    'valance': (0, 852, 2048, 116),
    'vault': (0, 976, 2048, 256),
    'awning': (0, 1240, 2048, 64),
    'lattice': (0, 1312, 660, 280),
    'name': (676, 1312, 560, 110),
    'panel': (1250, 1312, 260, 490),
    'emblem': (1524, 1312, 180, 470),
    'plaque': (1718, 1312, 190, 230),
    'arch': (676, 1436, 260, 340),
    'shutter': (946, 1436, 120, 200),
}
SWATCHES = {
    'white': (206, 199, 182), 'shade': (196, 189, 175), 'line': (96, 98, 104), 'grey': (142, 144, 152),
    'blue': (128, 152, 158), 'ochre': (205, 167, 98), 'yellow': (208, 178, 92), 'red': (134, 66, 48),
    'hull': (62, 78, 148), 'stripe': (158, 190, 180), 'lead': (150, 152, 150), 'rib': (92, 94, 98),
    'tar': (46, 44, 42), 'coral': (188, 108, 84), 'cerulean': (104, 128, 172), 'edge': (186, 170, 112),
    'orange': (214, 158, 100), 'aqua': (160, 192, 192), 'rose': (178, 112, 96), 'glass': (44, 48, 50),
    'seam': (40, 50, 98),
}
BLUE, PALE, OCHRE, YELLOW = (112, 126, 152), (196, 208, 192), (186, 146, 112), (196, 180, 122)
WHITE = (216, 208, 190)
ROSE = (180, 149, 126)
CLOTH = (188, 185, 165)


def sheet(w, h, tone=WHITE):
    """Draw at four times the size, so that edges stay clean."""
    im = Image.new('RGB', (w * 4, h * 4), tone)
    return im, ImageDraw.Draw(im)


def done(im, w, h):
    return np.asarray(im.resize((w, h), Image.LANCZOS)).astype(np.float32)


def flat(plate, full, corners, w, h, left, right, top, bottom):
    m = cv2.getPerspectiveTransform(np.float32(full), np.float32(corners))
    n = np.array([[(right - left) / w, 0, left], [0, (bottom - top) / h, top], [0, 0, 1.0]])
    return cv2.warpPerspective(plate, m @ n, (w, h), flags=cv2.INTER_CUBIC | cv2.WARP_INVERSE_MAP)


def sprig():
    """The potted plant on the eastern corner cloth, lifted from A45418."""
    plate = cv2.fastNlMeansDenoisingColored(cv2.imread(str(PLATES / 'A45418.jpg')), None, 8, 18, 5, 17)
    at = lambda u, v: (930 + u * 0.6, 370 + v * 0.6)
    # Hem and break corners in metres from the middle, and on the plate.
    full = [(-12.4, 0), (12.4, 0), (9.25, 1), (-9.25, 1)]
    corners = [at(30, 490), at(1315, 482), at(1305, 140), at(325, 240)]
    k = 160
    w, h = int(4.4 * k), int(3 * k)
    im = flat(plate, full, corners, w, h, 6.9, 11.3, 0.99, 0.17)[:, :, ::-1].astype(np.float32)
    light = im @ (0.35, 0.5, 0.15)
    ground = cv2.GaussianBlur(cv2.dilate(light, np.ones((81, 81))), (0, 0), 50)
    mask = np.clip((0.93 - light / ground) / 0.11, 0, 1)
    # Keep the plant itself, away from seams and folds.
    keep = Image.new('L', (w, h))
    ImageDraw.Draw(keep).polygon([(0.55 * w, 0.04 * h), (0.63 * w, 0.15 * h), (0.72 * w, 0.4 * h), (0.93 * w, 0.68 * h), (0.93 * w, 0.85 * h), (0.6 * w, 0.99 * h), (0.1 * w, 0.97 * h),
                                  (0.03 * w, 0.72 * h), (0.38 * w, 0.42 * h), (0.5 * w, 0.18 * h)], fill=255)
    mask *= cv2.GaussianBlur(np.asarray(keep).astype(np.float32) / 255, (0, 0), 6)
    tint = im / light[..., None]
    paper = np.median(tint[mask < 0.05].reshape(-1, 3), 0)
    tint = 1 + 1.6 * (tint / paper - 1)
    ink = np.clip(np.float32((108, 114, 101)) * tint * (0.75 + 0.5 * np.clip(light / ground, 0.4, 1))[..., None], 0, 255)
    return ink, mask


def front():
    """The lower river slope, 24.8 m along the hem: stripes between two
    corner cloths. The stripes turn along the seams as they do in A45418."""
    x, y, w, h = PLACES['front']
    n = 3
    u = (np.arange(w * n) + 0.5) / (w * n) * 24.8 - 12.4
    v = (np.arange(h * n) + 0.5) / (h * n) * 3.55
    m, down = np.meshgrid(u, v)
    out = np.zeros((h * n, w * n, 3), np.float32) + np.float32(ROSE)
    across = 9.25 - np.abs(m)
    turn = np.maximum(across, 1.18 * down)
    phase = np.where(turn > across, turn, across) % 0.93
    white = ((phase > 0.46) & (phase < 0.64)) | ((phase > 0.71) & (phase < 0.89))
    head = 0.2 + 0.05 * np.sin(m / 0.93 * math.tau)
    out[white | (down < head)] = WHITE
    out[np.abs(down - head) < 0.05] = YELLOW
    inner = 9.25 - 3.5 * down / 3.55
    corner = np.abs(m) > inner
    out[corner] = CLOTH
    out[np.abs(np.abs(m) - inner) < 0.045] = YELLOW
    out = cv2.resize(out, (w, h), interpolation=cv2.INTER_AREA)
    ink, mask = sprig()
    k = w / 24.8
    a, b = int(4.4 * k), int(3 * k)
    ink, mask = cv2.resize(ink, (a, b), interpolation=cv2.INTER_AREA), cv2.resize(mask, (a, b), interpolation=cv2.INTER_AREA)[..., None]
    for left in (6.9, -11.55):
        i, j = int((left + 12.4) * k), int(0.12 * k)
        out[j:j + b, i:i + a] = out[j:j + b, i:i + a] * (1 - mask) + ink * mask
    return out


def crown():
    """The ornamented upper slope. The steps come from A73765X, their width
    and the swags from A45418."""
    x, y, w, h = PLACES['crown']
    im, d = sheet(w, h, CLOTH)
    k = 4 * w / 18.5
    px = lambda m, v: ((m + 9.25) * k, 4 * h * (1 - v))
    pitch = 4.12
    for j in range(-1, 2):
        c = -0.35 + j * pitch
        half = [(0.47, 0.90), (0.56, 0.70), (1.06, 0.66), (1.2, 0.47), (1.62, 0.44), (1.72, 0.29), (2.06, 0.29)]
        line = [(c - a, v) for a, v in reversed(half)] + [(c + a, v) for a, v in half]
        # Double band: a dark edge around a paler core.
        for width, tone in ((0.27, (120, 124, 140)), (0.13, (150, 148, 160) if j else (150, 142, 158))):
            d.line([px(*p) for p in line], fill=tone, width=int(width * k), joint='curve')
        swag = [px(c + 1.45 * u, 0.36 - 0.17 * (1 - u * u)) for u in np.linspace(-1, 1, 40)]
        d.line(swag, fill=(168, 140, 130), width=int(0.055 * k))
        for side in (-1, 1):
            q = c + pitch / 2 * side
            for bow, tone in ((0.42, (150, 132, 140)), (0.2, (136, 146, 132))):
                loop = [px(q + bow * math.sin(math.pi * t) * s, 0.33 + 0.55 * t) for s in (-1, 1)
                        for t in (np.linspace(0, 1, 24) if s < 0 else np.linspace(1, 0, 24))]
                d.line(loop, fill=tone, width=int(0.06 * k))
    # Scalloped yellow border where the stripes begin.
    for off, width, tone in ((0.10, 0.10, YELLOW), (0.035, 0.09, PALE)):
        d.line([(u * 4, 4 * h * (1 - off) + 0.05 * k * math.sin(u / w * 18.5 / 0.93 * math.tau))
                for u in range(0, w + 1, 4)], fill=tone, width=int(width * k))
    return done(im, w, h)


def side():
    x, y, w, h = PLACES['side']
    im, d = sheet(w, h, ROSE)
    k = 4 * w / 21
    for i in range(-1, 24):
        a = i * 0.93
        for u0, u1 in ((0.46, 0.64), (0.71, 0.89)):
            sag = lambda v: 0.16 * math.sin(math.pi * v)
            left = [((a + u0 + sag(v)) * k, v * 4 * h) for v in np.linspace(0, 1, 20)]
            right = [((a + u1 + sag(v)) * k, v * 4 * h) for v in np.linspace(1, 0, 20)]
            d.polygon(left + right, fill=WHITE)
    wave = [(u, 0.17 * k + 0.05 * k * math.sin(u / k / 0.93 * math.tau)) for u in range(0, 4 * w + 1, 8)]
    d.polygon([(0, 0)] + wave + [(4 * w, 0)], fill=WHITE)
    d.line(wave, fill=YELLOW, width=int(0.09 * k))
    return done(im, w, h)


def valance():
    """8 m of the hanging edge. Its scallops are cut in the shape itself."""
    x, y, w, h = PLACES['valance']
    im, d = sheet(w, h, ROSE)
    k = 4 * w / 8
    for i in range(-1, 10):
        for u0, u1 in ((0.46, 0.64), (0.71, 0.89)):
            d.rectangle([(i + u0) * 8 / 9 * k, 0, (i + u1) * 8 / 9 * k, 0.13 * k], fill=WHITE)
    for base, tone in ((0.13, BLUE), (0.235, PALE), (0.33, BLUE), (0.36, YELLOW)):
        wave = [(u, base * k + 0.045 * k * math.cos(u / (4 * w) * 10 * math.tau)) for u in range(0, 4 * w + 1, 8)]
        d.polygon(wave + [(4 * w, 4 * h), (0, 4 * h)], fill=tone)
    return done(im, w, h)


def vault():
    """14.6 m round the arch, 1.8 m deep: ten framed medallions."""
    x, y, w, h = PLACES['vault']
    im, d = sheet(w, h, (212, 196, 164))
    step = 4 * w / 10
    for i in range(10):
        c = (i + 0.5) * step
        for grow, tone in ((0, (122, 132, 142)), (0.055, (218, 204, 172)), (0.13, (176, 128, 74)), (0.165, (196, 148, 84))):
            a, b, cut = step * (0.41 - grow), 4 * h * (0.41 - grow * 1.05), step * 0.13
            d.polygon([(c - a + cut, 2 * h - b), (c + a - cut, 2 * h - b), (c + a, 2 * h - b + cut * 1.4), (c + a, 2 * h + b - cut * 1.4),
                       (c + a - cut, 2 * h + b), (c - a + cut, 2 * h + b), (c - a, 2 * h + b - cut * 1.4), (c - a, 2 * h - b + cut * 1.4)], fill=tone)
    for v in (0.02, 0.98):
        d.line([(0, v * 4 * h), (4 * w, v * 4 * h)], fill=(120, 128, 138), width=40)
    return done(im, w, h)


def awning():
    """8 m of red and white ticking, about 16 cm to the pair."""
    x, y, w, h = PLACES['awning']
    im, d = sheet(w, h, (234, 226, 214))
    step = 4 * w / 50
    for i in range(50):
        d.rectangle([i * step, 0, (i + 0.46) * step, 4 * h], fill=(178, 102, 86))
    return done(im, w, h)


def lattice():
    x, y, w, h = PLACES['lattice']
    im, d = sheet(w, h, (232, 230, 220))
    k = 4 * w / 6.6
    box = (0.25 * k, 0.2 * k, 6.35 * k, 2.62 * k)
    clip = Image.new('RGB', im.size, (232, 230, 220))
    e = ImageDraw.Draw(clip)
    for i in range(-20, 60):
        for s in (-1, 1):
            e.line([(i * 0.21 * k, 0), (i * 0.21 * k + s * 4 * h * 0.62, 4 * h)], fill=(140, 152, 168), width=int(0.022 * k))
    im.paste(clip.crop(tuple(int(v) for v in box)), (int(box[0]), int(box[1])))
    d.rectangle(box, outline=(140, 152, 168), width=int(0.03 * k))
    return done(im, w, h)


def name():
    x, y, w, h = PLACES['name']
    im, d = sheet(w, h, SWATCHES['hull'])
    face = ImageFont.truetype('LiberationSans-Bold.ttf', int(4 * h * 0.92))
    d.text((2 * w, 2 * h), 'LA TAMISE', font=face, fill=(214, 196, 186), anchor='mm')
    return done(im, w, h)


def panel():
    """The upright field below each landing of the stair."""
    x, y, w, h = PLACES['panel']
    im, d = sheet(w, h, (228, 220, 202))
    W, H = 4 * w, 4 * h
    d.rectangle([0.06 * W, 0.02 * H, 0.94 * W, 0.99 * H], outline=(120, 124, 130), width=14)
    d.rectangle([0.12 * W, 0.04 * H, 0.88 * W, 0.15 * H], fill=(200, 156, 100))
    for i in range(6):
        a = 0.12 * W + i * 0.1267 * W
        d.ellipse([a, 0.12 * H, a + 0.1267 * W, 0.19 * H], fill=(200, 156, 100))
    d.rectangle([0.2 * W, 0.25 * H, 0.8 * W, 0.86 * H], fill=(204, 176, 86), outline=(130, 126, 100), width=14)
    # Wave crests in pale plaster along the foot.
    d.rectangle([0.2 * W, 0.84 * H, 0.8 * W, 0.99 * H], fill=(228, 220, 202))
    for i in range(4):
        a = (0.2 + 0.15 * i) * W
        d.pieslice([a, 0.80 * H, a + 0.2 * W, 0.90 * H], 150, 360, fill=(228, 220, 202), outline=(150, 160, 160), width=10)
    return done(im, w, h)


def emblem():
    """The scaled tree on the middle pier."""
    x, y, w, h = PLACES['emblem']
    im, d = sheet(w, h, (208, 200, 190))
    W, H = 4 * w, 4 * h
    for i in range(7, -1, -1):
        c, r = 0.12 * H + i * 0.1 * H, (0.12 + 0.04 * i) * W
        for grow, tone in ((0, (92, 98, 108)), (0.1, (150, 158, 162)), (0.35, (112, 120, 130))):
            q = r * (1 - grow)
            d.pieslice([W / 2 - q, c - 0.02 * H, W / 2 + q, c + 0.24 * H * (1 - grow)], 180, 360, fill=tone)
    d.ellipse([0.36 * W, 0.02 * H, 0.64 * W, 0.2 * H], fill=(120, 128, 138), outline=(92, 98, 108), width=12)
    return done(im, w, h)


def plaque():
    """The openwork shield at the head of the stair, from A45418."""
    x, y, w, h = PLACES['plaque']
    plate = cv2.fastNlMeansDenoisingColored(cv2.imread(str(PLATES / 'A45418.jpg')), None, 7, 14, 5, 15)
    crop = plate[int(370 + 632 * 0.6):int(370 + 750 * 0.6), int(930 + 446 * 0.6):int(930 + 508 * 0.6)]
    im = cv2.resize(crop, (w, h), interpolation=cv2.INTER_CUBIC)[:, :, ::-1].astype(np.float32)
    light = np.clip((im @ (0.3, 0.5, 0.2) - 80) * 1.5 + 60, 40, 215)[..., None]
    return light * np.float32((0.97, 1.0, 1.02))


def arch():
    """One blind arch of the boat with its shuttered light."""
    x, y, w, h = PLACES['arch']
    im, d = sheet(w, h, (222, 200, 142))
    W, H = 4 * w, 4 * h
    d.rectangle([0.33 * W, 0.24 * H, 0.67 * W, 0.62 * H], fill=(124, 144, 190))
    d.rectangle([0.4 * W, 0.28 * H, 0.6 * W, 0.58 * H], fill=(70, 80, 96))
    d.rectangle([0.485 * W, 0.28 * H, 0.515 * W, 0.58 * H], fill=(226, 224, 214))
    d.rectangle([0.4 * W, 0.42 * H, 0.6 * W, 0.435 * H], fill=(226, 224, 214))
    d.rectangle([0.29 * W, 0.62 * H, 0.71 * W, 0.66 * H], fill=(150, 166, 200))
    return done(im, w, h)


def shutter():
    x, y, w, h = PLACES['shutter']
    im, d = sheet(w, h, (134, 140, 184))
    for i in range(9):
        d.rectangle([i * w * 4 / 8 - 6, 0, i * w * 4 / 8 + 6, 4 * h], fill=(92, 98, 140))
    d.rectangle([0, 0, 4 * w, 26], fill=(176, 180, 206))
    return done(im, w, h)


if __name__ == '__main__':
    out = np.zeros((SIZE, SIZE, 3), np.float32) + np.float32(WHITE)
    for key, (x, y, w, h) in PLACES.items():
        part = np.clip(globals()[key](), 0, 255)
        assert part.shape == (h, w, 3), (key, part.shape)
        # Repeat the edges once, so that small mip levels do not bleed.
        pad = cv2.copyMakeBorder(part, 4, 4, 4, 4, cv2.BORDER_REPLICATE)
        ya, xa = max(0, y - 4), max(0, x - 4)
        yb, xb = min(SIZE, y + h + 4), min(SIZE, x + w + 4)
        out[ya:yb, xa:xb] = pad[ya - y + 4:yb - y + 4, xa - x + 4:xb - x + 4]
    for i, tone in enumerate(SWATCHES.values()):
        out[1920:1984, i * 96:i * 96 + 96] = tone
    target = ROOT / 'public/paintings/river.webp'
    Image.fromarray(out.astype(np.uint8)).save(target, quality=90, method=6)
    print(target.relative_to(ROOT), target.stat().st_size)
