"""Light and dark of a relief, as name-tone.webp beside its cast.

In the shade light alone leaves a relief flat. Its hollows hold dust and see less sky, and what looks down is
darker than what looks up. Both follow from the shape we have, so nothing is added that isn't carved.

python tools/sculpture/washed.py alpes-grapes"""
import os
import struct
import sys
import cv2
import numpy as np
from PIL import Image
from scipy.interpolate import griddata

name = sys.argv[1]
cast = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../public/sculpture', name)
blur = lambda v, s: cv2.GaussianBlur(v.astype('f4'), (0, 0), s)
n = np.asarray(Image.open(cast + '-normal.webp').convert('RGB')).astype('f4') / 127.5 - 1
h, w = n.shape[:2]


def depth():
    """Height over the ground of the relief at every dot of its chart, in metres."""
    data = open(cast + '.bin', 'rb').read()
    _, unit, count, *_ = struct.unpack_from('<4sfIIII', data)
    p = np.frombuffer(data, '<i2', 3 * count, 24).reshape(-1, 3) * unit / 32767
    uv = np.frombuffer(data, '<u2', 2 * count, 24 + ((6 * count + 3) & ~3)).reshape(-1, 2) / 65535
    x, y = np.meshgrid((np.arange(w // 2) + 0.5) / (w // 2), (np.arange(h // 2) + 0.5) / (h // 2))
    z = griddata(uv, p[:, 2], (x, y), 'linear')
    z = np.where(np.isnan(z), griddata(uv, p[:, 2], (x, y), 'nearest'), z)
    # Slivers at the seams of the chart jump up and down.
    z = blur(cv2.medianBlur(z.astype('f4'), 5), 1)
    return cv2.resize(z, (w, h), interpolation=cv2.INTER_CUBIC), h / np.ptp(p[:, 1])


z, dots = depth()
n /= np.maximum(np.linalg.norm(n, axis=2, keepdims=True), 1e-3)
seen = np.asarray(Image.open(cast + '-shade.webp').convert('L').resize((w, h), Image.BICUBIC)).astype('f4') / 255


def swell(s):
    """Where the surface bulges, above 0, or folds in, below, at a width of s millimetres. From the map of
    normals, which holds every grape, while the mesh and its depth hold only the large forms."""
    k = s * dots / 1000
    fold = np.gradient(blur(n[..., 0], k), axis=1) - np.gradient(blur(n[..., 1], k), axis=0)
    return np.clip(fold * k, -1, 1)


form = 0.6 * swell(3.2) + 0.6 * swell(6.5) + 0.35 * swell(15.5)
ground = blur(np.clip(1 - z / (0.3 * np.percentile(z, 95)), 0, 1), 0.004 * dots)
# The finish darkens what sees little sky by itself (`hollow` in sculptureSites.ts), so only a little here, or
# every figure gets a sooty outline.
tone = 0.46 + 0.46 * seen ** 1.5 + 0.55 * np.clip(form, -0.6, 0.4) + 0.26 * blur(n[..., 1], 1) - 0.24 * ground
tone = np.clip(tone, 0.32, 1)
Image.fromarray((255 * tone).astype('u1')).convert('RGB').save(cast + '-tone.webp', quality=88)
print(name, tone.mean().round(2), np.percentile(tone, [2, 50, 98]).round(2))
