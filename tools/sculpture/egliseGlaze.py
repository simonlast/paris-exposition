"""Deepen the glaze on the two sides of the church porch: python tools/sculpture/egliseGlaze.py

The colours that splay.py takes came off plates that the film had flattened. Laid on glazed
ware in the open they washed out and grey, so the darks go down, their blue gets stronger, and the whites stay (A47901SX).
Run it once on pictures fresh from splay.py: it marks what it has done in their notes.
"""
import numpy as np
from PIL import Image

paths = [f'public/sculpture/eglise-{side}-colour.webp' for side in ('west', 'east')]
if any(Image.open(p).info.get('exif') for p in paths):
    raise SystemExit('Done already')
for path in paths:
    a = np.asarray(Image.open(path).convert('RGB')) / 255.0
    line = np.where(a <= 0.04045, a / 12.92, ((a + 0.055) / 1.055) ** 2.4)
    light = line @ [0.2126, 0.7152, 0.0722]
    # Whites near .4 stay. The mean blue, near .1, comes to .06.
    dark = 1 - np.clip(light / 0.4, 0, 1)[..., None]
    line = light[..., None] + (line - light[..., None]) * (1 + 0.9 * dark)
    line = line.clip(0.001) * (np.clip(light, 0.004, 0.4) / 0.4)[..., None] ** 0.38
    a = np.where(line <= 0.0031308, line * 12.92, 1.055 * line.clip(0, 1) ** (1 / 2.4) - 0.055)
    Image.fromarray(np.uint8(np.round(a * 255))).save(path, quality=92, method=6, exif=b'Exif\0\0deeper')
