"""Pack CC0 scans of real stone into one grey strip, 1024 px square per layer.

python tools/stone_scans.py .test/surfaces writes public/south/stone-scans.webp.

Each layer is a tone relative to its own mean, which is stored as half grey, so
the shader keeps the colour that the 1925 plate gives. src/renderer/scans.ts
packs the four layers into one texture that takes a single read.
"""

import io
import sys
import zipfile
from pathlib import Path
from urllib.request import Request, urlopen

import cv2
import numpy as np

SIZE = 1024
# Scan, map, how much of its broad blotches to keep, and contrast. Broad ones
# would show up as a repeat. The order is that of the channels in scans.ts.
LAYERS = [
    ("Marble022", "Color", 0.35, 1.0),
    ("Concrete040", "Color", 0.3, 1.0),
    ("Concrete040", "Displacement", 0.0, 1.0),
    ("Concrete034", "Color", 1.0, 1.0),
]


def read(cache, name, kind):
    path = cache / f"{name}-2K.zip"
    if not path.exists():
        url = f"https://ambientcg.com/get?file={name}_2K-JPG.zip"
        with urlopen(Request(url, headers={"User-Agent": "surface-bake"}), timeout=120) as r:
            path.write_bytes(r.read())
    with zipfile.ZipFile(io.BytesIO(path.read_bytes())) as z:
        data = np.frombuffer(z.read(f"{name}_2K-JPG_{kind}.jpg"), np.uint8)
    return cv2.imdecode(data, cv2.IMREAD_COLOR)


def broad(a, radius):
    """A blur that wraps round, so that the result still repeats."""
    n = a.shape[0]
    f = np.fft.fftfreq(n)[:, None] ** 2 + np.fft.rfftfreq(n)[None] ** 2
    return np.fft.irfft2(np.fft.rfft2(a) * np.exp(-2 * (np.pi * radius * n) ** 2 * f), s=a.shape)


def layer(cache, name, kind, keep, gain):
    im = read(cache, name, kind)
    im = cv2.resize(im[: min(im.shape[:2]), : min(im.shape[:2])], (SIZE, SIZE), interpolation=cv2.INTER_AREA)
    v = im.astype(np.float32) / 255
    if kind == "Displacement":
        v = v[..., 0]
        v = v - broad(v, 0.02)
        return 0.5 + v / (5 * v.std())
    v = np.where(v <= 0.04045, v / 12.92, ((v + 0.055) / 1.055) ** 2.4) @ np.float32([0.07, 0.72, 0.21])
    v = v / v.mean()
    low = broad(v, 0.06)
    v = v / low * low**keep
    return 0.5 * (v / v.mean()) ** gain


if __name__ == "__main__":
    cache = Path(sys.argv[1])
    cache.mkdir(parents=True, exist_ok=True)
    strip = np.vstack([layer(cache, *spec) for spec in LAYERS])
    # The square root spends the few levels of a byte where dark stone needs them.
    out = (np.sqrt(np.clip(strip, 0, 1)) * 255 + 0.5).astype(np.uint8)
    to = Path(__file__).resolve().parents[1] / "public/south/stone-scans.webp"
    cv2.imwrite(str(to), cv2.cvtColor(out, cv2.COLOR_GRAY2BGR), [cv2.IMWRITE_WEBP_QUALITY, 82])
    print(to, to.stat().st_size)
