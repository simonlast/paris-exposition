"""Badges of the British banners, taken from engravings of the time.

Usage: python3 research/banners/banners.py folder

The folder holds plate1.jpg and fig425.png of A. C. Fox-Davies, A Complete Guide to
Heraldry, 1909, from https://www.gutenberg.org/files/41617/41617-h/images/. The book is
free of rights. The lions and the harp are the first and third quarters of the royal
arms, the dragon is figure 425. A45534 and A45525 show the same badges, with the
mount below the dragon, but too small to trace. Everything but the badge is left
clear, so that the wool shows through.
"""
import sys
from pathlib import Path

import cv2
import numpy as np
from PIL import Image

folder = Path(sys.argv[1])
cell = 512
up = 6


def large(im):
    return cv2.GaussianBlur(cv2.resize(im, None, fx=up, fy=up, interpolation=cv2.INTER_CUBIC), (0, 0), up * 0.42)


def soft(mask, blur=1.6):
    return np.clip((cv2.GaussianBlur(mask.astype(np.float32), (0, 0), blur) - 0.5) * 2.2 + 0.5, 0, 1)


def placed(rgb, alpha, wide, middle):
    """Puts the badge `wide` of the cell across, with its middle at `middle`."""
    rgb, alpha = np.pad(rgb, ((4, 4), (4, 4), (0, 0))), np.pad(alpha, 4)
    ys, xs = np.where(alpha > 0.5)
    box = slice(ys.min() - 3, ys.max() + 4), slice(xs.min() - 3, xs.max() + 4)
    rgb, alpha = rgb[box], alpha[box]
    k = wide * cell / alpha.shape[1]
    size = (round(alpha.shape[1] * k), round(alpha.shape[0] * k))
    over = cv2.resize(rgb * alpha[..., None], size, interpolation=cv2.INTER_AREA)
    alpha = cv2.resize(alpha, size, interpolation=cv2.INTER_AREA)
    out = np.zeros((cell, cell, 4), np.float32)
    x, y = round(middle[0] * cell - size[0] / 2), round(middle[1] * cell - size[1] / 2)
    out[y : y + size[1], x : x + size[0]] = np.dstack([over, alpha])
    return out


def gilt(box, smallest, strings=False, spare=()):
    """The gold parts of the plate and the dark lines that touch them."""
    x, y, w, h = box
    im = large(cv2.imread(str(folder / 'plate1.jpg'))[y : y + h, x : x + w].astype(np.float32))
    b, g, r = im[..., 0], im[..., 1], im[..., 2]
    gold = (r > 88) & (g > 0.62 * r) & (g > b * 1.2)
    if strings:
        gold |= (r > 105) & (g > 105)
    gold = gold.astype(np.uint8)
    # Corners of the crest and the garter that reach into the quarter.
    for x0, y0, x1, y1 in spare:
        gold[y0 * up : y1 * up, x0 * up : x1 * up] = 0
    count, names, stats, _ = cv2.connectedComponentsWithStats(gold)
    keep = [k for k in range(1, count) if stats[k, 4] > smallest * up * up]
    gold = np.isin(names, keep).astype(np.uint8)
    near = cv2.dilate(gold, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5 * up, 5 * up)))
    line = near & ((r + g + b) < 300) & (r < 135) & (gold == 0)
    a, l = soft(gold | line), soft(line, 1.2)
    # Appliqué of old gold with a darker outline, as the plate reads in daylight.
    shade = np.clip(g / 215, 0.75, 1.05)[..., None]
    rgb = np.array([200, 163, 84], np.float32) * shade * (1 - l[..., None]) + np.array([72, 44, 26], np.float32) * l[..., None]
    return rgb, a


def dragon():
    im = large(cv2.imread(str(folder / 'fig425.png'), 0).astype(np.float32))
    ink = (im < 128).astype(np.uint8)
    # The field is all that can be reached round the dragon without crossing a line.
    # The three sails of the wing belong to the beast.
    _, names = cv2.connectedComponents(1 - ink, connectivity=4)
    outside = {names[y * up, x * up] for x, y in ((1, 1), (75, 168), (18, 18), (100, 12), (140, 22))} - {0}
    body = 1 - np.isin(names, list(outside)).astype(np.uint8)
    # The lowest sail is open to the field in the drawing.
    sail = np.array([(78, 53), (112, 52), (111, 60), (113, 68), (119, 75), (104, 74), (92, 82)]) * up
    cv2.fillPoly(body, [sail.astype(np.int32)], 1)
    # Leave the edge of the shield: it is thicker than any line of the drawing near it.
    h, w = body.shape
    inner = np.zeros_like(body)
    points = np.array([(9.5, 10), (143.5, 10), (143.5, 112), (131, 138), (76, 176), (21, 140), (9.5, 112)]) * up
    cv2.fillPoly(inner, [points.astype(np.int32)], 1)
    body &= inner
    count, parts, size, _ = cv2.connectedComponentsWithStats(body)
    body = (parts == 1 + int(np.argmax(size[1:, 4]))).astype(np.uint8)
    line = soft(ink & body, 1.2)[..., None]
    red = np.array([128, 45, 36], np.float32) * (1 - line) + np.array([62, 24, 22], np.float32) * line
    return red, soft(body)


def mount():
    """The green ground under the dragon: a shallow bowl with a ragged, paler top."""
    y, x = np.mgrid[0:cell, 0:cell] / cell
    across = (x - 0.5) / 0.4
    top = 0.785 + 0.012 * np.sin(31 * x) + 0.008 * np.sin(77 * x + 1)
    under = 0.8 + 0.1 * np.sqrt(np.clip(1 - across**2, 0, 1))
    a = np.clip((y - top) * cell, 0, 1) * np.clip((under - y) * cell, 0, 1) * (abs(across) < 1)
    tuft = np.clip(1 - (y - top) / 0.03, 0, 1) * (0.5 + 0.5 * np.sin(140 * x + 9 * np.sin(23 * x)))
    rgb = np.array([62, 86, 66]) + tuft[..., None] * np.array([70, 74, 58])
    return np.dstack([rgb * a[..., None], a]).astype(np.float32)


def over(top, below):
    return top + below * (1 - top[..., 3:])


if __name__ == '__main__':
    badges = [
        over(placed(*dragon(), 0.7, (0.5, 0.41)), mount()),
        placed(*gilt((484, 542, 160, 178), 12, spare=[(134, 0, 160, 30)]), 0.82, (0.5, 0.5)),
        placed(*gilt((507, 728, 128, 158), 10, True, [(0, 128, 34, 158)]), 0.66, (0.5, 0.5)),
    ]
    sheet = np.hstack(badges)
    clear = sheet[..., 3:]
    # Colour runs on under the clear parts, so that edges do not turn dark when small.
    rgb = np.where(clear > 0.02, sheet[..., :3] / np.maximum(clear, 0.02), 0)
    for k in range(3):
        part = slice(k * cell, (k + 1) * cell)
        solid = clear[:, part, 0] > 0.5
        rgb[:, part][~(clear[:, part, 0] > 0.02)] = rgb[:, part][solid].mean(0)
    out = np.dstack([rgb, 255 * clear]).clip(0, 255).astype(np.uint8)
    Image.fromarray(out, 'RGBA').save(Path(__file__).resolve().parents[2] / 'src' / 'flags' / 'badges.webp', quality=88)
