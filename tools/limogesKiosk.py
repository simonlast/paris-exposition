"""The wall of sample tiles of the kiosk beside Limoges, from the 2000 px scan of A45563S.

python3 tools/limogesKiosk.py scan.jpg public/paintings/limoges-kiosk.webp

The panel is 98 by 237 pixels in the scan, 8 to a tile. Every half tile takes its mean
colour from there, evened out for the shade under the eave. Nothing else is added but the
joints, and one lozenge that reads clearly is drawn at full sharpness.
"""

import sys

import numpy as np
from PIL import Image
from scipy import ndimage as nd

left, right, top, bottom = 1592, 1689.667, 807.5, 1044.167
across, down, size = 12, 29, 32
wide, high = across * size, down * size
# The joints lie half a tile in from the left edge and 20 pixels below the upper one.
Y, X = np.mgrid[0:high, 0:wide]
column, row = X + 16, Y + 12

scan = np.array(Image.open(sys.argv[1]).convert('RGB').crop((1580, 795, 1700, 1055))).astype(float)
scan = nd.gaussian_filter(nd.median_filter(scan, (3, 3, 1)), (0.55, 0.55, 0))
at = [(Y + 0.5) / high * (bottom - top) + top - 795.5, (X + 0.5) / wide * (right - left) + left - 1580.5]
light = np.stack([nd.map_coordinates(scan[..., k], at, order=3, mode='nearest') for k in range(3)], 2)
light = np.clip(light / 255, 0, 1) ** 2.2
light = np.clip(light - 0.8 * np.percentile(light, 0.7, axis=(0, 1)), 0, 1)

# A folding chair stands before the lower left corner: the opposite corner instead.
chair = np.zeros((high, wide))
chair[775:880, :60] = 1
chair = nd.gaussian_filter(chair, 7)[..., None]
light = light * (1 - chair) + light[:, ::-1] * chair

# Less of the grain's colour, and the shade under the eave taken out.
grey = light.mean(2, keepdims=True)
hue = nd.gaussian_filter(light / np.maximum(grey, 0.004), (6, 6, 0))
light = grey * (1 + 0.75 * (hue - 1))
shade = nd.gaussian_filter(light.mean(2), 150).mean(1)
light *= (shade.mean() / shade)[:, None, None]

half = size // 2
cells = np.roll(light, -4, 0).reshape(high // half, half, wide // half, half, 3).mean((1, 3))
cells = np.roll(cells.repeat(half, 0).repeat(half, 1), 4, 0)
u, v = column % size, row % size
joint = (np.minimum(u, size - 1 - u) < 1) | (np.minimum(v, size - 1 - v) < 1)
fired = np.random.default_rng(42).normal(1, 0.05, (down + 1, across + 1))[row // size, column // size]
tiles = cells * 0.85 + light * 0.15
tiles = np.where(joint[..., None], tiles * 0.55, tiles * fired[..., None])
# The lowest quarter is broken marble without a grid.
marble = np.clip((np.arange(high) / high - 0.72) / 0.04, 0, 1)[:, None, None]
light = tiles * (1 - marble) + light * marble

far = np.abs(X - 319) + np.abs(Y - 401)
line = (np.clip((31 - far) / 1.5 + 0.5, 0, 1) * np.clip((far - 19) / 1.5 + 0.5, 0, 1))[..., None]
pale = np.percentile(light, 85, axis=(0, 1))
field = ((np.abs(X - 319) < 32) & (np.abs(Y - 401) < 32))[..., None]
light = np.where(field, light * 0.4 + pale * 0.6, light)
light = light * (1 - line) + pale * 0.12 * line

light = light / np.percentile(light, 95, axis=(0, 1)) * [0.75, 0.7, 0.6]
picture = (np.clip(light, 0, 1) ** (1 / 2.2) * 255).astype('uint8')
Image.fromarray(picture).save(sys.argv[2], quality=88)
