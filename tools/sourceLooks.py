"""Measure each thumbnail: its size, and how well it carries as a small picture.

Prints JSON {id: [width, height, look]}. The look rewards colour, contrast and
detail, so that the archive opens on its strongest photographs.
"""
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import json
import numpy as np
from PIL import Image

def measure(path):
    with Image.open(path) as im:
        size = im.size
        rgb = np.asarray(im.convert('RGB').resize((160, 120)), dtype=np.float32) / 255
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    rg, yb = r - g, (r + g) / 2 - b
    colour = np.hypot(rg.std(), yb.std()) + 0.3 * np.hypot(rg.mean(), yb.mean())
    grey = rgb.mean(-1)
    detail = np.abs(np.diff(grey, axis=0)).mean() + np.abs(np.diff(grey, axis=1)).mean()
    # Dark interiors read poorly at this size.
    light = 1 - abs(grey.mean() - 0.48) * 1.6
    return path.stem, [*size, round(float(2.2 * colour + 1.6 * grey.std() + 3 * detail + 0.5 * light), 3)]

with ThreadPoolExecutor(4) as pool:
    print(json.dumps(dict(pool.map(measure, sorted(Path('public/photos/thumbs').glob('*.webp'))))))
