"""Cloths of the British gallery for public/paintings/britain-cloth.webp.

    python3 tools/britain_cloth.py <A47908.jpg, 1520 by 2048 pixels, beside A45702S.jpg>

The damask and the two flowered cloths are the plate itself: repeats laid over
each other, or pleats evened out. Nothing is redrawn in them. The cotton of the
tent, the cloth of ovals and the two plain ones are regular patterns, drawn from
sizes and colours read on the plate.
"""
import sys
from pathlib import Path

import cv2
import numpy as np

plate = cv2.imread(sys.argv[1]).astype(np.float32)
if plate.shape[:2] != (2048, 1520):
    sys.exit("Expected the 1520 by 2048 pixel plate")
W, H = 256, 512
rgb = lambda c: np.float32([c & 255, c >> 8 & 255, c >> 16 & 255])


def drawn(paint, over=3):
    """Paints a repeat from u and v, 0 to 1, with smooth edges."""
    v, u = np.mgrid[0 : H * over, 0 : W * over].astype(np.float32)
    out = paint((u + 0.5) / (W * over), (v + 0.5) / (H * over))
    return cv2.resize(out, (W, H), interpolation=cv2.INTER_AREA)


def layer(out, where, colour):
    out[where] = rgb(colour)


def wrap(t):
    return np.abs((t + 0.5) % 1 - 0.5)


def thread(seed, amount):
    rng = np.random.default_rng(seed)
    n = rng.normal(0, 1, (H, W, 1)).astype(np.float32)
    n = cv2.GaussianBlur(np.tile(n[..., 0], (3, 3)), (0, 0), 0.8)[H : 2 * H, W : 2 * W, None]
    return 1 + amount * n


def tent(u, v):
    # A red and a pale lozenge in turn, each in its frame of double lines.
    out = np.empty(u.shape + (3,), np.float32)
    layer(out, ..., 0xE9C27E)
    red = 2 * (wrap(u) + wrap(v))
    pale = 2 * (wrap(u + 0.5) + wrap(v + 0.5))
    for d, core in ((red, 0xB9602E), (pale, 0xDB9F6E)):
        layer(out, (d < 1) & (d > 0.86), 0xF0CF90)
        layer(out, (d < 0.86) & (d > 0.79), 0xC79A66)
        layer(out, (d < 0.68) & (d > 0.62), 0xC79A66)
        layer(out, d < 0.54, 0xF6E0AE)
        layer(out, d < 0.44, core)
    # The pale lozenges carry a small figure too fine to read. Only its tone is given.
    layer(out, (pale < 0.27) & (pale > 0.19), 0xE8BC8A)
    return out


def ovals(u, v):
    # Columns of a plum oval and an ochre one, set half a step apart, in a pale lattice.
    out = np.empty(u.shape + (3,), np.float32)
    layer(out, ..., 0xC3C4CE)
    u, v = u * 2, v * 3
    for i in (0, 1):
        for shift, colour, dark in ((0, 0x70485A, 0x4E3242), (0.5, 0xB9803A, 0x94562C)):
            x = wrap((u - i) / 2 + 0.25) * 2
            y = wrap(v + shift + i * 0.5)
            d = (x / 0.4) ** 2.4 + (y / 0.225) ** 2.4
            layer(out, d < 1.3, 0xE4DCCB)
            layer(out, d < 1, colour)
            layer(out, (d < 1) & (x < 0.05), dark)
    # Small dark points where four ovals meet.
    for i in (0, 1):
        x = wrap((u - i) / 2) * 2
        y = wrap(2 * v + 0.5) / 2
        layer(out, x / 0.12 + y / 0.05 < 1, 0x2B2A35)
    return out


def check(u, v):
    out = np.empty(u.shape + (3,), np.float32)
    layer(out, ..., 0x3C4C74)
    layer(out, wrap(u * 4) < 0.13, 0x27324F)
    layer(out, wrap(v * 9) < 0.12, 0x586A92)
    layer(out, (wrap(v * 9) < 0.12) & (wrap(u * 4) < 0.13), 0x3E4F78)
    return out


def stripes(u, v):
    out = np.empty(u.shape + (3,), np.float32)
    layer(out, ..., 0x92462F)
    layer(out, wrap(u * 5) < 0.17, 0x5B2A25)
    layer(out, wrap(u * 5 + 0.5) < 0.05, 0xB97B58)
    layer(out, (wrap(v * 12) < 0.07) & (wrap(u * 5) > 0.2), 0xA85F43)
    return out


def damask():
    # Repeat of 67 by 125 pixels, the next column half a step lower. The copy above the
    # clock is laid over its mirror image, and its hidden parts come from the neighbours.
    w, h = 67.0, 125.0
    y0 = 1141 + 200 / 4
    v, u = np.mgrid[0:H, 0:W].astype(np.float32)
    u, v = (u + 0.5) / W - 0.5, (v + 0.5) / H - 0.5
    pick = lambda x, y: cv2.remap(plate, np.float32(x), np.float32(y), cv2.INTER_CUBIC)

    def axis(x0):
        near = (np.abs(v) < 0.25)[..., None]
        return float((np.abs(pick(x0 + w * u, y0 + h * v) - pick(x0 - w * u, y0 + h * v)) * near).mean())

    x0 = min(np.arange(366, 376, 0.25), key=axis)
    out = np.zeros((H, W, 3), np.float32)
    weight = np.full((H, W, 1), 1e-6, np.float32)
    for i, j in ((0, 0), (-1, 0), (1, 0), (-1, -1), (1, -1), (0, 1)):
        for m in (-1, 1):
            x = x0 + m * w * (u + i * 0.5)
            y = y0 + h * (v + j + (0.5 if i else 0))
            # Shares fall off towards the edges of what can be seen.
            ramp = lambda t: np.clip(t / 5, 0, 1)
            seen = ramp(x - (296 + 112 / 4)) * ramp(296 + 470 / 4 - x) * ramp(y - (1141 + 46 / 4))
            low = np.where(x < 296 + 296 / 4, 1141 + 560 / 4, 1141 + 735 / 4)
            seen *= ramp(low - y) * (1 if i == j == 0 else 0.04)
            out += seen[..., None] * pick(x, y)
            weight += seen[..., None]
    out /= weight
    out = cv2.bilateralFilter(out, 9, 22, 4)
    out += 0.9 * (out - cv2.GaussianBlur(out, (0, 0), 6))
    # The cloth hangs in shade. Open it to the light of the other cloths.
    return np.clip((out - 30) * 1.6 + 26, 0, 255)


def flowered(left, top, right, bottom, gain):
    # Pleats show as upright streaks of light and shade. Even them out.
    part = plate[top:bottom, left:right]
    part = cv2.bilateralFilter(part, 5, 30, 1.4)
    tone = part.mean(axis=2)
    streak = cv2.GaussianBlur(tone, (0, 0), sigmaX=1.6, sigmaY=38)
    part = part * (tone.mean() / np.maximum(streak, 12))[..., None]
    # Mirrored, so that the repeat has no seam.
    part = np.concatenate([part, part[:, ::-1]], axis=1)
    part = cv2.resize(part, (W, H), interpolation=cv2.INTER_CUBIC)
    soft = cv2.GaussianBlur(part, (0, 0), 3)
    return np.clip((part + 0.6 * (part - soft)) * gain, 0, 255)


def medallion():
    # Not a cloth: the painted octagon over the doors of L'Art en Alsace (A45702S), seen
    # aslant and in deep shade. Set upright and opened up, with nothing drawn in.
    other = cv2.imread(sys.argv[1].replace("A47908", "A45702S")).astype(np.float32)
    seen = np.array([[540, 100], [730, 350], [720, 830], [530, 1230], [255, 1320], [100, 1080], [110, 620], [270, 220]])
    seen = seen / 8 + (920, 585)
    ring = np.radians(22.5 + 45 * np.array([1, 0, 7, 6, 5, 4, 3, 2]))
    flat = np.stack([W / 2 * (1 + np.cos(ring)), H / 2 * (1 - np.sin(ring))], axis=1)
    turn, _ = cv2.findHomography(np.float32(seen), np.float32(flat))
    out = cv2.warpPerspective(other, turn, (W, H), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
    # The colour of single starch grains is noise: keep the light, and only broad hues.
    light = cv2.GaussianBlur(out.mean(axis=2), (0, 0), 1.6)
    light = cv2.bilateralFilter(light, 13, 12, 7)
    hue = cv2.GaussianBlur(out, (0, 0), 16)
    hue /= hue.mean(axis=2, keepdims=True)
    light += 0.8 * (light - cv2.GaussianBlur(light, (0, 0), 24))
    return np.clip(((light - 30) * 1.5 + 34)[..., None] * hue, 0, 255)


rows = [
    [drawn(tent) * thread(1, 0.05), damask(), flowered(427, 1155, 493, 1590, 1.25), drawn(ovals) * thread(2, 0.06)],
    [flowered(714, 1212, 772, 1418, 1.2), drawn(check) * thread(3, 0.07), drawn(stripes) * thread(4, 0.07), medallion()],
]
atlas = np.concatenate([np.concatenate(r, axis=1) for r in rows], axis=0)
out = Path(__file__).parent.parent / "public/paintings/britain-cloth.webp"
cv2.imwrite(str(out), np.clip(atlas, 0, 255).astype("uint8"), [cv2.IMWRITE_WEBP_QUALITY, 90])
print(out, out.stat().st_size)
