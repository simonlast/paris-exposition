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
# How far a place lies under what surrounds it, near by and farther off.
under = sum(k * np.clip((blur(z, s * dots) - z) / (0.6 * s), -0.5, 1) for k, s in ((0.5, 0.05), (0.3, 0.02), (0.2, 0.007)))
look = n[..., 1] / np.maximum(np.linalg.norm(n, axis=2), 1e-3)
ground = np.clip(1 - z / (0.4 * np.percentile(z, 95)), 0, 1)
tone = 0.82 - 0.5 * under + 0.2 * blur(look, 1.2) - 0.16 * ground
tone = np.clip(tone, 0.3, 1)
Image.fromarray((255 * tone).astype('u1')).convert('RGB').save(cast + '-tone.webp', quality=88)
print(name, tone.mean().round(2), np.percentile(tone, [2, 50, 98]).round(2))
