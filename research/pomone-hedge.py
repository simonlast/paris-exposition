"""Visible glass below the Pomone lintel in native pixels, against paired exposures."""

from argparse import ArgumentParser
from pathlib import Path

import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter1d, map_coordinates

photos = Path(__file__).resolve().parents[1] / "public/photos/full"
# Native crop x, y, width, height. Lintel lines y = a + bx were fitted separately
# in scans and render to avoid counting the registration error as hedge height.
views = [
    (
        "A45587S",
        "A45588S",
        (65, 135, 1300, 860),
        (303, 430, 542),
        (466.45, -0.1745),
        (487.26, -0.2113),
    ),
    (
        "A47152S",
        "A47153S",
        (670, 230, 1190, 411),
        (1120, 1265, 1412),
        (552, -0.077),
        (542.16, -0.071),
    ),
]


def offsets(path, centres, line, crop=(0, 0, 2560, 1900)):
    x, y, w, h = crop
    with Image.open(path) as image:
        if image.size != (w, h):
            raise ValueError(f"{path} must be {w} × {h}, got {image.size}")
        luma = np.asarray(image.convert("L"))

    # Align the second scan to the first at the same station, as in pomone-clerestory.py.
    # Only the rectangular subset around the high windows is needed.
    if path.stem in ("A47153S", "A45588S"):
        x, y = centres[0] - 40, 300
        v, u = np.mgrid[y:610, x : centres[-1] + 41]
        if path.stem == "A47153S":
            uv = v + 5 - 0.0011 * (u - 930), u - 9 + 0.0015 * (u - 930)
        else:
            uv = (
                v - 4.7172 - 0.0026891 * u - 0.0001429 * v,
                u + 10.7916 + 0.0004684 * u + 0.0021078 * v,
            )
        luma = map_coordinates(luma, uv, order=1)

    # 13 overlapping strips per pane. Smooth each median profile along the vertical.
    columns = (np.array(centres)[:, None] + np.arange(-30, 31, 5)).ravel()
    u = columns[:, None] + np.arange(-10, 11)
    v = line[0] + line[1] * u + np.arange(126)[:, None, None]
    values = map_coordinates(luma, np.broadcast_arrays(v - y, u - x), order=1)
    p = gaussian_filter1d(np.median(values, axis=2), 1.5, axis=0)
    # Stop at the first 10% drop below the local pane field. Count missing
    # crossings explicitly and charge the full search depth for those strips.
    hits = p[35:] < 0.9 * np.median(p[27:40], axis=0)
    return np.where(hits.any(axis=0), 35 + hits.argmax(axis=0), len(p))


def report(label, offsets, references):
    left, middle, right = np.median(offsets.reshape(3, 13), axis=1)
    errors = " / ".join(f"{np.abs(offsets - ref).mean():.2f}" for ref in references)
    print(
        f"{label} | {left:.0f}/{middle:.0f}/{right:.0f} | {errors} | {sum(offsets == 126)}"
    )


if __name__ == "__main__":
    parser = ArgumentParser(description=__doc__)
    parser.add_argument(
        "directories", type=Path, nargs="*", help="compare --raw crop directories"
    )
    args = parser.parse_args()
    for first, second, crop, centres, scan, render in views:
        print(
            f"Image | Pane medians (px) | Mean absolute error vs {first} / {second} | Misses"
        )
        refs = [
            offsets(photos / f"{name}.jpg", centres, scan) for name in (first, second)
        ]
        for name, ref in zip((first, second), refs):
            report(name, ref, refs)
        for directory in args.directories:
            report(
                directory,
                offsets(directory / f"{first}-drum.png", centres, render, crop),
                refs,
            )
