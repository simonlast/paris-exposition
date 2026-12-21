"""Rebuild the tree atlas from the repository root with python tools/foliage.py LeafSet024_2K-PNG.zip.
Get the CC0 archive from https://ambientcg.com/view?id=LeafSet024.

Branch fans and warm, speckled upper surfaces use A45534 and A45420S as
visual guides. No samples from the photographs are included in the texture.
"""

import sys
from pathlib import Path

import numpy as np
from leaves import branch, cutout, samples
from PIL import Image
from scipy.ndimage import gaussian_filter

N = 512


def sprays(leaves, *, surface=False):
    # Large scaffold, lateral and terminal fans share the same physical scan.
    # Rows and leaf length change together to hold leaf size across the tiers.
    atlas = Image.new("RGBA", (2 * N, 2 * N))
    for i, spec in enumerate(((21, 0.051, 29), (11, 0.067, 31), (6, 0.085, 8))):
        atlas.paste(branch(leaves, *spec, surface=surface), ((i % 2) * N, (i // 2) * N))
    atlas.paste((127, 127, 245, 255) if surface else bark(), (N, N, N * 2, N * 2))
    return atlas


def blades(leaves, *, surface=False):
    # Align the nine petioles with the centreline of the shoot mesh.
    tile = Image.new("RGBA", (3 * N, 3 * N))
    for i, (leaf, stalk) in enumerate(leaves):
        h = 446
        w = round(leaf.width * h / leaf.height)
        a = np.asarray(leaf.resize((w, h), Image.Resampling.LANCZOS)).copy()
        if not surface:
            a[:, :, :3] = np.clip(a[:, :, :3] * [0.87, 0.85, 0.98], 0, 255)
        tile.paste(
            Image.fromarray(a),
            ((i % 3) * N + N // 2 - round(w * stalk), (i // 3) * N + 28),
        )
    return cutout(tile, N)


def bark():
    # Elongated plates separated by shallow, broken furrows.
    r = np.random.default_rng(1925)
    y, x = np.indices((N, N))

    def noise(h, w):
        a = gaussian_filter(r.normal(size=x.shape), (h, w), mode="wrap")
        return a / a.std()

    grain = noise(7, 7) * 0.085 + noise(3, 2) * 0.088 + noise(0.6, 0.85) * 0.147
    warp = (x + noise(24, 15) * 5 + noise(4, 4) * 2).astype(int) % N
    phase = noise(9, 4)[y, warp]
    lum = 1 + grain + phase * 0.093 - np.exp(-9 * (phase + 1) ** 2) * 0.28
    rgb = np.clip(lum[:, :, None] * [92, 84, 71], 0, 255).astype("uint8")
    return Image.fromarray(rgb)


if __name__ == "__main__":
    if len(sys.argv) != 2:
        raise SystemExit(__doc__)
    leaves = samples(sys.argv[1])
    atlas = sprays(leaves)
    surfaces = samples(sys.argv[1], surface=True)
    sprays(surfaces, surface=True).convert("RGB").quantize(256).save(
        "src/sprays.png", optimize=True
    )
    atlas.quantize(256).save(Path("public/bridge/foliage.png"), optimize=True)
    blades(leaves).quantize(256).save(Path("public/bridge/blades.png"), optimize=True)
    # Use the same coverage for resampling and edge dilation. Only the colour
    # atlas owns the cutout. Store linear XY and roughness in one indexed PNG.
    relief = blades(surfaces, surface=True)
    relief.convert("RGB").quantize(256).save(Path("src/leafSurface.png"), optimize=True)
