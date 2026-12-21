"""Rectify the Pomone arcade. Supply raw A45587S-scrolls.png paths, in order."""

import argparse
from pathlib import Path
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, map_coordinates

# Projection from the registered June camera onto the face at X56.3632,
# between Z114.934 and 120.836, section Y5.86 to 4.34. Scale is
# 150 px per section metre or 115.38 px per world metre.
QUAD = (
    (2141.414, 940.318),
    (2501.412, 848.019),
    (2141.329, 1102.653),
    (2501.266, 1042.777),
)


def chart():
    rows, b = [], []
    for (u, v), (x, y) in zip(((0, 0), (1, 0), (0, 1), (1, 1)), QUAD):
        rows += [[u, v, 1, 0, 0, 0, -x * u, -x * v], [0, 0, 0, u, v, 1, -y * u, -y * v]]
        b += [x, y]
    a = np.linalg.solve(rows, b)
    v, u = np.mgrid[:228, :681] / np.array([228, 681])[:, None, None]
    w = a[6] * u + a[7] * v + 1
    return (a[0] * u + a[1] * v + a[2]) / w, (a[3] * u + a[4] * v + a[5]) / w


def gray(path):
    return np.asarray(Image.open(path).convert("L"), float)


def sources(paths):
    y, x = np.mgrid[842:1180, 1790:2523]
    photos = Path("public/photos/full")
    yield map_coordinates(gray(photos / "A45587S.jpg"), [y, x])
    dx = 10.7916 + 0.0004684 * x + 0.0021078 * y
    dy = -4.7172 - 0.0026891 * x - 0.0001429 * y
    yield map_coordinates(gray(photos / "A45588S.jpg"), [y + dy, x + dx])
    for path in paths:
        im = Image.open(path).convert("L")
        assert im.size == (1466, 676), path
        near = im.resize((733, 338), Image.Resampling.BICUBIC)
        yield np.asarray(near, float)


def upper_strip(im, x0, x1, lo, hi):
    """Vertical-grid period over open strips in native 87 pixel coordinates."""
    x = np.arange(x0, x1)
    yy = 185 - 0.266 * x[None, :] + np.arange(lo, hi)[:, None]
    cut = map_coordinates(im, [yy, np.broadcast_to(x, yy.shape)])
    z = (cut - gaussian_filter(cut, (0, 2))).mean(axis=0)
    periods = np.arange(3.5, 12, 0.1)
    spectrum = np.abs(np.exp(2j * np.pi * x[None, :] / periods[:, None]) @ z)
    return periods[spectrum.argmax()]


# Fixed centres and radii on the rectified chart. The model loops sit
# farther right, so sample their own curves to separate scale from position.
ARCS = [
    ("left arch", (143, 127, 106, 89), (144, 130, 110, 95)),
    ("right arch", (467, 130, 108, 90), (499, 130, 107, 92)),
    ("left foot", (109, 141, 69, 53), (127, 142, 67, 53)),
    ("right foot", (490, 144, 65, 49), (518, 137, 74, 59)),
]


def beads(im, curve, below):
    cx, cy, outer, inner = curve
    arc = 0.76 if below else 0.70
    t = np.linspace(-arc, arc, 400)
    sense = 1 if below else -1
    # Read each row across a strip 8 px wide. The outer shift
    # makes the interleaved dark strokes visible in the output.
    r = np.arange(outer + 9, inner - 10, -1)[:, None]
    strip = map_coordinates(
        im, [cy + sense * r * np.cos(t), cx + r * np.sin(t)], order=1
    )
    periods = np.arange(7.5, 18, 0.02)
    results = []
    for radius in (outer, inner):
        z = strip[abs(r[:, 0] - radius) <= 4].mean(0)
        z -= gaussian_filter(z, 20)
        phase = 2j * np.pi * radius * t[None, :] / periods[:, None]
        magnitude = abs(np.exp(phase) @ z) / len(z)
        results.append((periods[magnitude.argmax()], magnitude.max()))
    return strip, np.array(results)


def check_beads(rows, out):
    images = []
    for name, photo, scene in ARCS:
        vals = []
        for i, z in enumerate(rows):
            strip, stats = beads(z, photo if i < 2 else scene, name.endswith("foot"))
            images.extend([strip, np.full((4, 400), 128)])
            vals.append(stats)
        p = np.array(vals)
        print(name)
        for j, side in enumerate(["outer", "inner"]):
            print(
                side,
                "period px",
                np.round(p[:, j, 0], 1),
                "magnitude",
                np.round(p[:, j, 1], 2),
            )
        images.append(np.full((9, 400), 32))
    Image.fromarray(np.clip(np.vstack(images), 0, 255).astype("B")).save(
        out + "-beads.png"
    )


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("renders", nargs="+", type=Path)
    p.add_argument("-o", "--output", default="grid")
    a = p.parse_args()
    native = list(sources(a.renders))
    for row in [(314, 366, 8, 33), (381, 449, 6, 17), (532, 598, 4, 16)]:
        print(
            row[:2],
            "vertical pitch px",
            np.round([upper_strip(im, *row) for im in native], 1),
        )
    x, y = chart()
    z = np.stack([map_coordinates(im, [y - 842, x - 1790]) for im in native])
    check_beads(z, a.output)
    for postfix, v in [
        ("", z),
        ("-detail", 128 + 3.3 * (z - gaussian_filter(z, (0, 3, 4)))),
    ]:
        Image.fromarray(np.clip(np.vstack(v), 0, 255).astype("B")).save(
            a.output + postfix + ".png"
        )
    for name, (x, y, w, h) in {
        "inside left": (93, 48, 89, 31),
        "inside right": (443, 54, 93, 24),
        "whole": (5, 13, 672, 107),
    }.items():
        crop = z[:, y : y + h, x : x + w]
        print(name)
        print("mean light", np.round(crop.mean((1, 2)), 1))
        for axis in [1, 2]:
            profiles = crop.mean(axis=axis)
            freq = np.arange(45, 115, 0.1)
            wave = np.exp(
                2j
                * np.pi
                * np.arange(profiles.shape[-1])[None, :]
                * freq[:, None]
                / 681
            )
            spec = abs((profiles - profiles.mean(-1)[:, None]) @ wave.T) / wave.shape[1]
            print(
                "xy"[axis - 1],
                "cycles/bay",
                np.round(freq[spec.argmax(-1)], 1),
                "magnitude",
                np.round(spec.max(-1), 2),
            )


if __name__ == "__main__":
    main()
