"""Pack the Poly Haven and ambientCG ground scans and paint the traffic wear map.
Run from the project root with python tools/ground.py .test/ground (offline after first run).
Needs NumPy and Pillow. Each output image stacks its layers from top to bottom,
the order WebGL 2 uses to fill a 2D array texture from one picture.
"""
import io
import json
import sys
import zipfile
from pathlib import Path
from urllib.request import Request, urlopen

import numpy as np
from PIL import Image

source = "https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/"
size = 1024
# name, scan, width in metres, share of broad colour variation retained
layers = [
    ("asphalt", "asphalt_pit_lane", 2.0, 0.3),
    ("gravel", "gravel_floor_02", 2.0, 0.4),
    ("sand", "gravel_ground_01", 3.0, 0.12),
    ("setts", "cobblestone_pavement", 2.5, 1.0),
    ("granite", "gravel_embedded_concrete", 2.0, 0.3),
    # Packed dust, and the bedded stones that rise through it. ambientCG, CC0.
    ("dust", "Ground079L", 2.4, 1.0),
    ("stones", "Gravel030", 2.0, 1.0),
]
ambient = {"diff": "Color", "disp": "Displacement", "nor_gl": "NormalGL"}


def scan(cache, name, kind):
    path = cache / f"{name}_{kind}_1k.jpg"
    if not path.exists() and name[0].isupper():
        url = f"https://ambientcg.com/get?file={name}_2K-JPG.zip"
        with urlopen(Request(url, headers={"User-Agent": "asset-fetch"}), timeout=120) as response:
            pack = zipfile.ZipFile(io.BytesIO(response.read()))
        for key, label in ambient.items():
            with Image.open(io.BytesIO(pack.read(f"{name}_2K-JPG_{label}.jpg"))) as im:
                small = im.convert("L" if key == "disp" else "RGB").resize((size, size), Image.LANCZOS)
                small.save(cache / f"{name}_{key}_1k.jpg", quality=97, subsampling=0)
    if not path.exists():
        request = Request(source + name + "/" + path.name, headers={"User-Agent": "asset-fetch"})
        with urlopen(request, timeout=60) as response:
            path.write_bytes(response.read())
    with Image.open(path) as im:
        return np.asarray(im, np.float32) / 255


def blur(image, sigma):
    """Periodic Gaussian, so both ends of a tile still meet."""
    f = np.fft.fftfreq(size)
    kernel = np.exp(-2 * (np.pi * sigma) ** 2 * (f[:, None] ** 2 + f[None, :] ** 2))
    if image.ndim == 3:
        return np.stack([blur(image[..., i], sigma) for i in range(image.shape[2])], -1)
    return np.fft.ifft2(np.fft.fft2(image) * kernel).real


def linear(c):
    return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)


def encode(c):
    c = np.clip(c, 0, 1)
    return np.where(c <= 0.0031308, c * 12.92, 1.055 * c ** (1 / 2.4) - 0.055)


def bytes_of(a):
    return np.round(np.clip(a, 0, 1) * 255).astype(np.uint8)


def pack(cache):
    colours, reliefs, table = [], [], {}
    for name, asset, metres, broad in layers:
        # Photographed patches repeat visibly. Keep the grain and part of the
        # slow drift in tone. Every layer averages 0.4 in linear light.
        colour = linear(scan(cache, asset, "diff"))
        # The stabilised sand has worn hollows that must not read as holes.
        slow = blur(colour, 18 if name == "sand" else 72)
        mean = colour.mean((0, 1))
        colour = colour * (slow / mean) ** (broad - 1)
        colour *= 0.4 / colour.mean((0, 1))
        if name == "sand":
            # Lichen and slate in the scan would read as stains at this scale.
            luma = colour @ np.array([0.21, 0.72, 0.07], np.float32)
            colour = colour * 0.3 + luma[..., None] * 0.7
        colours.append(bytes_of(encode(colour)))
        height = scan(cache, asset, "disp")
        if height.ndim == 3:
            height = height[..., 0]
        # Whole stones must stand clear of the dust, so keep their full height.
        if not asset[0].isupper():
            height = height - (blur(height, 40) - height.mean())
        lo, hi = np.percentile(height, [0.5, 99.5])
        height = np.clip((height - lo) / (hi - lo), 0, 1)
        normal = scan(cache, asset, "nor_gl")
        # A scan can lean as a whole. After rotation each tile would face the
        # low sun differently, so centre the slopes on level ground.
        n = normal[..., :2] * 2 - 1
        slope = n / np.sqrt(np.maximum(1 - (n**2).sum(-1, keepdims=True), 0.06))
        slope -= slope.mean((0, 1)) if name == "setts" else blur(slope, 20)
        n = slope / np.sqrt(1 + (slope**2).sum(-1, keepdims=True))
        reliefs.append(bytes_of(np.dstack([n * 0.5 + 0.5, height])))
        table[name] = {"metres": metres, "tint": [round(float(v / 0.4), 4) for v in mean], "level": round(float(height.mean()), 4)}
    return np.vstack(colours), np.vstack(reliefs), table


def noise(rng, slope, stretch=1.0, low=1.0):
    """Periodic fractal noise. Stretch greater than one elongates it along the road."""
    f = np.fft.fftfreq(size) * size
    r = np.hypot(f[:, None] * stretch, f[None, :])
    amplitude = np.where(r >= low, np.maximum(r, 1) ** -slope, 0)
    phase = np.fft.fft2(rng.standard_normal((size, size)))
    n = np.fft.ifft2(phase * amplitude).real
    # Rank order gives an even histogram, so a threshold equals an area.
    order = np.empty(size * size, np.float32)
    order[np.argsort(n, axis=None)] = np.linspace(0, 1, size * size)
    return order.reshape(size, size)


def wear():
    """16 m of road. Red: tyre and cart tracks. Green: where water stands. Blue: soiling."""
    rng = np.random.default_rng(1925)
    y = np.arange(size) / size * 2 * np.pi
    x = np.arange(size) / size * 16
    tracks = np.zeros((size, size), np.float32)
    broken = blur(noise(rng, 1.6, 3), 3)
    for i in range(34):
        gauge = rng.choice([1.25, 1.42, 1.42, 1.5])
        wide = rng.choice([0.022, 0.03, 0.055, 0.07])
        path = rng.uniform(0, 16) + sum(
            rng.normal(0, 0.34 / k**1.5) * np.sin(k * y + rng.uniform(0, 6.28)) for k in (1, 2, 3)
        )
        strength = rng.uniform(0.25, 1) * rng.choice([-0.55, 1])
        gate = np.clip((np.roll(broken, rng.integers(size), 0) - rng.uniform(0.1, 0.5)) * 4, 0, 1)
        for side in (-0.5, 0.5):
            d = (x[None, :] - path[:, None] - side * gauge + 8) % 16 - 8
            tracks += strength * gate * np.exp(-((d / wide) ** 2)) * (0.045 / wide) ** 0.4
    tracks = 0.5 + 0.5 * np.tanh(tracks * 0.8)
    return bytes_of(np.dstack([tracks, noise(rng, 1.65, 3), noise(rng, 1.35, 1.3)]))


if __name__ == "__main__":
    cache = Path(sys.argv[1] if len(sys.argv) > 1 else ".test/ground")
    cache.mkdir(parents=True, exist_ok=True)
    out = Path("public/ground")
    out.mkdir(parents=True, exist_ok=True)
    colour, relief, table = pack(cache)
    Image.fromarray(colour).save(out / "colour.jpg", quality=88, subsampling=0)
    Image.fromarray(relief).save(out / "relief.jpg", quality=88, subsampling=0)
    Image.fromarray(wear()).save(out / "wear.jpg", quality=86, subsampling=0)
    Path("src/ground/layers.json").write_text(json.dumps(table, indent=1) + "\n")
