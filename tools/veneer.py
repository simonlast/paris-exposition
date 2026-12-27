"""Linear scalar grain for a one-metre veneer panel, V runs across the grain.
python tools/veneer.py .test/veneer src/places/bridge/shops/rosewood.webp
Optional .ktx2 output requires KTX-Software 4.4.2 on PATH.
"""

import hashlib
import subprocess
import sys
from pathlib import Path
from urllib.request import urlopen

import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter

# Jenelle van Heerden, Rosewood Veneer 02, Poly Haven, CC0.
source = "https://dl.polyhaven.org/file/ph-assets/Textures/png/1k/rosewood_veneer_02/"
digest = "948773016c32e686e3b3782f12e7cd6c747e9100cd730586724f4fe14866acc2"


def bake(cache, output):
    cache.mkdir(parents=True, exist_ok=True)
    path = cache / "rosewood_veneer_02_diff_1k.png"
    if not path.exists():
        with urlopen(source + path.name, timeout=60) as response:
            path.write_bytes(response.read())
    if hashlib.sha256(path.read_bytes()).hexdigest() != digest:
        raise ValueError(f"Unexpected source {path}")
    with Image.open(path) as image:
        rgb = np.asarray(image.convert("RGB"), np.float32) / 255
    linear = np.where(rgb <= 0.04045, rgb / 12.92, ((rgb + 0.055) / 1.055) ** 2.4)
    luma = linear @ np.array([0.2126, 0.7152, 0.0722], np.float32)
    # Relative grain only. Remove variation broader than the growth lines.
    value = np.log(np.maximum(luma, 0.0001))
    grain = value - gaussian_filter(value, 36, mode="wrap")
    field = np.clip(0.5 + 1.25 * grain, 0, 1)
    pixels = (field * 255 + 0.5).astype(np.uint8)
    if output.suffix == ".webp":
        Image.fromarray(pixels).save(output, quality=86, method=6)
    elif output.suffix == ".ktx2":
        # Bottom row first for compressed uploads. Preserve the scalar.
        packed = cache / "veneer-r8.png"
        Image.fromarray(pixels[::-1]).save(packed)
        subprocess.run(
            [
                "ktx",
                "create",
                "--format",
                "R8_UNORM",
                "--assign-tf",
                "linear",
                "--assign-primaries",
                "none",
                "--generate-mipmap",
                "--mipmap-wrap",
                "wrap",
                packed,
                output,
            ],
            check=True,
        )
    else:
        raise ValueError(output)


if __name__ == "__main__":
    bake(Path(sys.argv[1]), Path(sys.argv[2]))
