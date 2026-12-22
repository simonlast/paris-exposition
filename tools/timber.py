"""Pack a CC0 scan of oak veneer into public/bridge/oak.webp.
python tools/timber.py .test/timber public/bridge
Grain runs along the picture's x. It covers 1.83 m by 0.915 m, 0.45 mm a pixel
across the grain, where the pores are, and 0.9 mm along it. Each value is half
the square root of the scan divided by its mean, so any board keeps its paint
and the figure, pores and colour of the real one.
"""

import sys
from pathlib import Path
from urllib.request import Request, urlopen

import numpy as np
from PIL import Image

name = "oak_veneer_01"
url = f"https://dl.polyhaven.org/file/ph-assets/Textures/jpg/4k/{name}/{name}_diff_4k.jpg"
size = 2048
seam = 220

cache, out = Path(sys.argv[1]), Path(sys.argv[2])
cache.mkdir(parents=True, exist_ok=True)
file = cache / (name + ".jpg")
if not file.exists():
    with urlopen(Request(url, headers={"User-Agent": "surface-bake"}), timeout=180) as r:
        file.write_bytes(r.read())

scan = np.asarray(Image.open(file).convert("RGB"), dtype=np.float32) / 255
linear = np.where(scan <= 0.04045, scan / 12.92, ((scan + 0.055) / 1.055) ** 2.4)
# Along the grain there is nothing finer than a millimetre.
linear = (linear[0::2] + linear[1::2]) / 2
# Half the width, with the seam faded into the strip beyond it.
start = 1100
wide = linear[:, start : start + size + seam]
fade = np.linspace(0, 1, seam, dtype=np.float32)[None, :, None]
tile = wide[:, :size].copy()
tile[:, :seam] = wide[:, :seam] * fade + wide[:, size : size + seam] * (1 - fade)
# Take out most of the slow drift across the sheet. It would show as a repeat.
small = Image.fromarray((255 * tile / tile.max()).astype(np.uint8)).resize((6, 6), Image.BOX)
drift = np.asarray(small.resize((size, size), Image.BICUBIC), dtype=np.float32) + 1
drift /= drift.mean((0, 1))
tile /= drift**0.7
ratio = tile / tile.mean((0, 1))
code = np.clip(0.5 * np.sqrt(ratio), 0, 1)
picture = Image.fromarray(np.rot90((255 * code + 0.5).astype(np.uint8)).copy())
picture.save(out / "oak.webp", quality=86, method=6)
print(picture.size, (out / "oak.webp").stat().st_size, "clipped", float((ratio > 4).mean()))
