"""Bake Poly Haven Bark Brown 02 into a linear packed KTX2 using KTX-Software 4.4.2.
Run from the project root with python tools/bark.py .test/bark (offline after first run).
"""
import hashlib
import subprocess
import sys
from pathlib import Path
from urllib.request import urlopen

import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter

source = "https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/bark_brown_02/"
scans = {
    "diff": "920fa0bed0c9d78c1d530e99795113afd532d7db746de440f4a85d7c83ed0f1a",
    "nor_gl": "0d5e691e8ad8bcd093a3587887fda2a6b4a948b5708a4f256f7919584c6eb857",
    "rough": "68125592de36e15bae7aa6db85c4d135aeb7e5653199ba226483a70f6d69837d",
}


def scan(cache, name):
    path = cache / f"bark_brown_02_{name}_1k.jpg"
    if not path.exists():
        with urlopen(source + path.name, timeout=60) as response:
            path.write_bytes(response.read())
    if hashlib.sha256(path.read_bytes()).hexdigest() != scans[name]:
        raise ValueError(f"Unexpected scan {path}")
    with Image.open(path) as im:
        return np.asarray(im, np.float32) / 255


def bake(cache):
    cache.mkdir(parents=True, exist_ok=True)
    # Retain fissures and shallow ridges. Use the scene's own lighting for
    # the broad gradient. Repeat at both ends of each filter.
    colour = scan(cache, "diff")
    luma = colour @ np.array([.21, .72, .07], np.float32)
    luma = (luma / gaussian_filter(luma, 56, mode="wrap")) * .51
    normal = scan(cache, "nor_gl")
    rough = scan(cache, "rough")
    if rough.ndim == 3:
        rough = rough[:, :, 0]
    data = np.stack((normal[:, :, 0], normal[:, :, 1], luma, rough), axis=-1)
    # Compressed uploads use the bottom row first. RG are OpenGL normal XY,
    # B is relative value, A is roughness. No channel stores opacity.
    packed = cache / "bark.png"
    Image.fromarray((np.clip(data[::-1], 0, 1) * 255 + .5).astype(np.uint8)).save(packed)
    subprocess.run([
        "ktx", "create", "--format", "R8G8B8A8_UNORM", "--assign-tf", "linear",
        "--assign-primaries", "none", "--encode", "uastc", "--uastc-quality", "2",
        "--uastc-rdo", "--uastc-rdo-l", "1", "--uastc-rdo-m", "--generate-mipmap",
        "--mipmap-wrap", "wrap", "--zstd", "15", packed, "public/bridge/bark.ktx2",
    ], check=True)


if __name__ == "__main__":
    bake(Path(sys.argv[1]))
