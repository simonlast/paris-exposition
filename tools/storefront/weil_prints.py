"""Draw the woods, furs, carvings and signs of Fourrures Weil as one atlas.

Writes src/places/bridge/shops/weil.webp, tools/storefront/weil.json (regions) and the reduced
relief meshes that weil.mjs reads. The plate is black and white, so the woods
follow the credit "varnished wood" and their relative tone, and hues are
inferred. Usage: python tools/storefront/weil_prints.py <bold-font.ttf> <panels.json>
"""
import json
import sys
from pathlib import Path

import cv2
import fast_simplification
import numpy as np
from PIL import Image, ImageDraw, ImageFont

import weil_carving as carving

root = Path(__file__).resolve().parents[2]
S = 2048
atlas = np.zeros((S, S, 4), np.uint8)
atlas[..., :3] = (60, 46, 36)
atlas[..., 3] = 255
rects = {}
rng = np.random.default_rng(1925)


def blur(a, x, y=None):
    return cv2.GaussianBlur(a.astype(np.float32), (0, 0), x, sigmaY=y or x)


def noise(h, w, x, y=None):
    n = blur(rng.normal(size=(h, w)), x, y)
    return n / n.std()


def place(name, im, x, y):
    h, w = im.shape[:2]
    im = np.clip(im, 0, 255).astype(np.uint8)
    atlas[y : y + h, x : x + w, : im.shape[2]] = im
    rects[name] = [x, y, w, h]


def timber(h, w, light, dark, rings=11, figure=1.0):
    """Quarter-sawn wood with the grain down the sheet, under clear varnish."""
    drift = noise(h, w, 46, 230) * 0.55 + noise(h, w, 18, 90) * 0.16
    phase = np.linspace(0, rings, w)[None] + drift * figure
    ring = (phase % 1.0) ** 2.2
    pores = np.clip(noise(h, w, 0.7, 15) - 0.7, 0, 2) * 0.22
    ray = noise(h, w, 5, 1.6) * noise(h, w, 30, 60) * 0.045
    tone = blur(ring, 0.8) * 0.46 + pores + ray + noise(h, w, 60, 200) * 0.09
    tone = np.clip(tone + 0.14, 0, 1)[..., None]
    return np.float32(light) * (1 - tone) + np.float32(dark) * tone


pale, deep = (240, 208, 158), (184, 134, 82)
place('wood', timber(1000, 440, pale, deep), 0, 0)
place('ebony', timber(1000, 300, (74, 47, 34), (24, 15, 12), 9, 1.4), 444, 0)

# Carved plaques. Broad form goes to the mesh, the fine cuts to the picture.
meshes = {}
size = dict(L=0.272, R=0.272, d1=0.245, d2=0.245, d3=0.245)
x = 748
for k, (row, col) in dict(L=(0, 0), R=(0, 1), d1=(1, 0), d2=(1, 1), d3=(1, 2)).items():
    h, ground, cut = carving.carve(k)
    s = size[k] / 800
    H, W = h.shape
    soft = blur(h, 2.2)
    wood = timber(H, W, pale, deep, 6, 1.2)
    cavity = np.clip(1 + (h - blur(h, 5)) * 210, 0.5, 1.22) * np.clip(1 + (h - blur(h, 22)) * 42, 0.42, 1.1)
    up = np.gradient(h - blur(h, 6), s, axis=0)
    shade = cavity * np.clip(1 + 0.5 * up, 0.75, 1.25)
    g = blur(ground, 1.2)[..., None]
    # The ground prints paler than the figures: scraped wood, less varnish.
    body = wood * 0.96 * (1 - g) + (np.float32((250, 226, 184)) * 0.7 + wood * 0.3) * g
    w0 = 400
    im = cv2.resize(body * shade[..., None], (w0, round(H * w0 / W)), interpolation=cv2.INTER_AREA)
    place('panel-' + k, im, 748 + 404 * col if row == 0 else 0 + 404 * col, 0 if row == 0 else 1004)
    step = 3
    z = soft[::step, ::step]
    gh, gw = z.shape
    yy, xx = np.mgrid[0:gh, 0:gw]
    pts = np.stack([xx * step * s, -yy * step * s, z], -1).reshape(-1, 3).astype(np.float32)
    i = (yy[:-1, :-1] * gw + xx[:-1, :-1]).ravel()
    tri = np.concatenate([np.stack([i, i + gw, i + 1], 1), np.stack([i + 1, i + gw, i + gw + 1], 1)])
    # Depth counts more than width, so that every cut keeps its two walls.
    scaled = pts * [1, 1, 3]
    v, f = fast_simplification.simplify(scaled.astype(np.float32), tri.astype(np.int32), target_count=4400)
    v = v / [1, 1, 3]
    w, t = W * s, H * s
    v[:, 0] = np.clip(v[:, 0], 0, w)
    v[:, 1] = np.clip(v[:, 1], -t, 0)
    meshes[k] = dict(
        width=round(w, 5),
        height=round(t, 5),
        p=[round(float(q), 5) for q in (v - [w / 2, -t / 2, 0]).ravel()],
        uv=[round(float(q), 5) for q in np.stack([v[:, 0] / w, -v[:, 1] / t], 1).ravel()],
        index=f.ravel().tolist(),
    )
    print(k, len(v), len(f))
Path(sys.argv[2]).write_text(json.dumps(meshes))

# The hanging signs. FOURRURES WEIL, PARIS and 4 Rue Ste Anne read clearly in
# the Cnum scan; the last line is worn and is taken as "près l'Opéra".
SS = 3
sign = Image.new('RGB', (512 * SS, 400 * SS), (226, 214, 184))
d = ImageDraw.Draw(sign)


def lettering(text, size, cx, cy, turn=0, squeeze=1.0):
    f = ImageFont.truetype(sys.argv[1], size * SS)
    b = f.getbbox(text)
    t = Image.new('L', (b[2] + 8, b[3] + 8))
    ImageDraw.Draw(t).text((4, 4), text, 255, font=f)
    t = t.crop(t.getbbox())
    t = t.resize((max(1, int(t.width * squeeze)), t.height))
    t = t.rotate(turn, expand=True, resample=3)
    sign.paste((38, 24, 20), (int(cx * SS - t.width / 2), int(cy * SS - t.height / 2)), t)
    return t.width / SS


arc = 'FOURRURES WEIL'
for i, c in enumerate(arc):
    a = np.radians(-74 + 148 * i / (len(arc) - 1))
    if c != ' ':
        lettering(c, 62, 256 + 196 * np.sin(a), 262 - 200 * np.cos(a), -np.degrees(a), 0.8)
lettering('PARIS', 58, 256, 176, 0, 0.9)
lettering('4 Rue Ste ANNE', 52, 256, 248, 0, 0.86)
lettering("PRÈS L'OPÉRA", 48, 256, 318, 0, 0.8)
im = np.asarray(sign.resize((512, 400), 1)).astype(np.float32)
im *= 1 + 0.03 * noise(400, 512, 30)[..., None]
place('sign', im, 1216, 1004)


# Fur in shells: the same hairs thin out from the skin to the tips.
def fur(name, root_colour, tip, curl, x, y, n=6, w=204):
    hair = rng.random((w, w))
    keep = cv2.resize(noise(w // 6 + 1, w // 6 + 1, 1.0), (w, w), interpolation=3)
    if curl:
        # Each lock of lamb winds round its own centre.
        g = np.mgrid[0:14, 0:14].reshape(2, -1).T * (w / 13.0) + rng.normal(0, 4, (196, 2))
        yy, xx = np.mgrid[0:w, 0:w]
        gap = np.hypot(yy[..., None] - g[:, 0], xx[..., None] - g[:, 1])
        i = gap.argmin(-1)
        r = np.take_along_axis(gap, i[..., None], -1)[..., 0]
        spin = np.arctan2(yy - g[i, 0], xx - g[i, 1]) * np.where(i % 2, 1, -1)
        keep = np.cos(r * 1.15 + spin + i) * 0.9 - r * 0.09 + 0.4
        field = keep + 0.25 * noise(w, w, 0.7)
    else:
        # Guard hairs gather in soft locks that part and overlap.
        field = noise(w, w, 0.75, 4.2) + noise(w, w, 7, 16) * 0.34
        keep = field
    rank = np.argsort(np.argsort(field.ravel())).reshape(w, w) / (w * w)
    for i in range(n):
        t = i / (n - 1)
        alpha = np.clip((rank - (0.0 if i == 0 else 0.12 + 0.62 * t)) * 9 + 0.5, 0, 1)
        c = np.float32(root_colour) * (1 - t) + np.float32(tip) * t
        tone = (0.86 + 0.28 * hair) * (0.92 + 0.08 * np.clip(keep, -1.5, 1.5))
        rgb = np.float32(c)[None, None] * tone[..., None]
        a = np.full((w, w), 255.0) if i == 0 else alpha * 255
        place(f'{name}{i}', np.dstack([rgb, a]), x + (w + 4) * i, y)


fur('seal', (40, 24, 18), (134, 90, 64), False, 0, 1540)
fur('lamb', (150, 138, 118), (250, 243, 226), True, 0, 1750)
fur('fox', (58, 38, 28), (160, 114, 78), False, 1256, 1540, n=3)
# Remaining cloth and wax.
place('velvet', np.float32((74, 34, 34))[None, None] * (1 + 0.1 * noise(196, 196, 1, 3) + 0.08 * noise(196, 196, 14))[..., None], 1256, 1750)
place('silk', np.float32((206, 188, 160))[None, None] * (1 + 0.05 * noise(196, 196, 0.6, 12))[..., None], 1456, 1750)
place('wax', np.float32((222, 182, 152))[None, None] * (1 + 0.02 * noise(120, 120, 14))[..., None], 1656, 1750)
place('hair', np.float32((66, 36, 22))[None, None] * (1 + 0.22 * noise(120, 120, 0.7, 14))[..., None], 1780, 1750)
place('ink', np.float32((26, 21, 19))[None, None] * (1 + 0.1 * noise(120, 120, 2))[..., None], 1904, 1750)
place('hose', np.float32((206, 168, 136))[None, None] * (1 + 0.05 * noise(70, 120, 0.7))[..., None], 1656, 1876)
place('bronze', np.float32((150, 116, 66))[None, None] * (1 + 0.08 * noise(70, 120, 6))[..., None], 1780, 1876)
place('opal', np.float32((244, 236, 214))[None, None] * (1 + 0.02 * noise(70, 120, 9))[..., None], 1904, 1876)
place('stand', np.float32((196, 178, 148))[None, None] * (1 + 0.025 * noise(196, 160, 0.7) + 0.03 * noise(196, 160, 30))[..., None], 1884, 1540)
# Pale lozenges on dark, as they stand beside the left figure in the plate.
yy, xx = np.mgrid[0:400, 0:300] + 0.5
u, v = xx / 50, yy / 80
diamond = np.abs((u + v) % 2 - 1) + np.abs((u - v) % 2 - 1)
lozenge = ((np.floor(u + v) + np.floor(u - v)) % 2 == 0).astype(np.float32)
lozenge = blur(lozenge, 0.9)[..., None]
cloth = np.float32((232, 218, 186)) * lozenge + np.float32((44, 26, 24)) * (1 - lozenge)
place('harlequin', cloth * (1 + 0.05 * noise(400, 300, 0.7, 5))[..., None], 1732, 1004)

# Browsers lose the colour of clear texels, which drew a dark line round every hair.
# The cut-off is at half, so this floor keeps the colour and stays unseen.
atlas[..., 3] = np.maximum(atlas[..., 3], 72)
Image.fromarray(atlas).save(root / 'src/places/bridge/shops/weil.webp', quality=88, method=6, alpha_quality=80)
(root / 'tools/storefront/weil.json').write_text(
    json.dumps({k: [round(q / S, 6) for q in v] for k, v in rects.items()}, indent=1) + '\n'
)
