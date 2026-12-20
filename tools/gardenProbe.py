"""Filter the five RGBA captures, preserving independent alpha depth."""
import sys

import numpy as np
from PIL import Image

# WebGL rows and bay zero start at the bottom of the texture.
raw = np.frombuffer(sys.stdin.buffer.read(), dtype=np.uint8).reshape(5, 600, 1680, 4)
blocks = raw[::-1, ::-1].reshape(750, 4, 420, 4, 4)
rgba = np.rint(blocks.mean(axis=(1, 3))).astype('uint8')
rgba[..., 3] = np.clip(4 * np.rint(rgba[..., 3] / 4.), 4, 255)
Image.fromarray(rgba).save(sys.stdout.buffer, format='WEBP', quality=91)
