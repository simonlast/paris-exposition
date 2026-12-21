"""Pack CC0 building scans into two strips, one 1024 px square per layer.
python tools/surfaces.py .test/surfaces public/bridge
Colour holds each scan relative to its own mean, so a pavilion keeps its paint.
Relief holds the OpenGL normal's X beside its Y, as greyscale. WebP halves the
resolution of chroma, which would smear a normal stored in red and green.
"""

import io
import sys
import zipfile
from pathlib import Path
from urllib.request import Request, urlopen

import numpy as np
from PIL import Image

size = 1024
# Keep this order in step with src/renderer/facade.ts. The first number is the
# share of each scan's broad blotches to keep. They would show up as a repeat.
# The second is a contrast exponent. Raw open grain is too harsh under paint.
layers = [
    ("ambientcg", "Plaster002", 0.35, 1.0),
    ("polyhaven", "beige_wall_002", 0.35, 1.0),
    ("ambientcg", "Wood060", 0.6, 0.45),
    ("ambientcg", "Metal038", 0.6, 1.0),
    ("ambientcg", "Concrete034", 0.35, 1.0),
]


def fetch(url, path):
    if not path.exists():
        with urlopen(Request(url, headers={"User-Agent": "surface-bake"}), timeout=120) as r:
            path.write_bytes(r.read())
    return path.read_bytes()


def maps(cache, site, name):
    if site == "ambientcg":
        url = f"https://ambientcg.com/get?file={name}_1K-JPG.zip"
        with zipfile.ZipFile(io.BytesIO(fetch(url, cache / f"{name}.zip"))) as z:
            found = z.namelist()
            read = lambda kind: z.read(f"{name}_1K-JPG_{kind}.jpg")
            ao = read("AmbientOcclusion") if f"{name}_1K-JPG_AmbientOcclusion.jpg" in found else None
            return read("Color"), read("NormalGL"), ao
    url = f"https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/{name}/{name}_%s_1k.jpg"
    return [fetch(url % kind, cache / f"{name}_{kind}.jpg") for kind in ("diff", "nor_gl", "ao")]


def pixels(data, mode="RGB"):
    # A 2:1 scan covers twice the width. Take the square at its left, then
    # blend the cut edge into the pixels that precede the opposite edge.
    im = Image.open(io.BytesIO(data)).convert(mode)
    a = np.asarray(im, np.float32) / 255
    h, w = a.shape[:2]
    if w > h:
        band = h // 8
        t = np.linspace(0, 1, band, dtype=np.float32).reshape(1, band, *[1] * (a.ndim - 2))
        square = a[:, band : band + h].copy()
        square[:, h - band :] = square[:, h - band :] * (1 - t) + a[:, :band] * t
        a = square
    if a.shape[0] != size:
        im = Image.fromarray((a * 255 + 0.5).astype(np.uint8))
        a = np.asarray(im.resize((size, size), Image.LANCZOS), np.float32) / 255
    return a


def linear(v):
    return np.where(v <= 0.04045, v / 12.92, ((v + 0.055) / 1.055) ** 2.4)


def srgb(v):
    return np.where(v <= 0.0031308, v * 12.92, 1.055 * np.maximum(v, 1e-6) ** (1 / 2.4) - 0.055)


def broad(a, radius=0.11):
    # A periodic Gaussian, so the result still tiles.
    f = np.fft.fftfreq(size)[:, None] ** 2 + np.fft.rfftfreq(size)[None] ** 2
    g = np.exp(-2 * (np.pi * radius * size) ** 2 * f)[..., None]
    return np.fft.irfft2(np.fft.rfft2(a, axes=(0, 1)) * g, s=(size, size), axes=(0, 1))


def bake(cache, output):
    cache.mkdir(parents=True, exist_ok=True)
    colour, relief = [], []
    for site, name, keep, gain in layers:
        diffuse, normal, ao = maps(cache, site, name)
        c = linear(pixels(diffuse))
        if ao:
            c = c * pixels(ao, "L")[..., None] ** 0.7
        mean = c.mean((0, 1))
        c = c / (mean * keep + broad(c) * (1 - keep))
        c = np.maximum(c, 0) ** gain
        c = c / c.mean((0, 1))
        colour.append((srgb(np.clip(c * 0.5, 0, 1)) * 255 + 0.5).astype(np.uint8))
        n = pixels(normal)[..., :2]
        # Centre each axis. A tilt in the capture would lean every wall.
        n = n - n.mean((0, 1)) + 0.5
        relief.append((np.clip(np.hstack([n[..., 0], n[..., 1]]), 0, 1) * 255 + 0.5).astype(np.uint8))
        print(name, "contrast", c.std().round(3), "slope", n.std().round(3))
    Image.fromarray(np.vstack(colour)).save(output / "facade.webp", quality=82, method=6)
    Image.fromarray(np.vstack(relief)).save(output / "facade-relief.webp", quality=80, method=6)


if __name__ == "__main__":
    bake(Path(sys.argv[1]), Path(sys.argv[2]))
