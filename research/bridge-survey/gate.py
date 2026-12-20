"""Diagnostic on the 900 px paired 751 north landing panel, no fitting."""

from pathlib import Path
import sys

import numpy as np
from PIL import Image
from scipy.ndimage import map_coordinates

from optics import GLOBES, ROL, project


def arc(d):
    # Fixed angular strips from the spring toward the crown. Exclude the
    # narrow last interval touching the centre joint and foreground clutter.
    k = np.arange(480) / 48
    a = np.pi - k * np.pi / 22
    f = np.clip(d / 0.59, 0, 1)
    f *= f * (3 - 2 * f)
    x = (2.17 - 0.563 * f) * np.cos(a)
    y = -5.95 + 2.08 + 0.01 * f + (2.48 - 0.893 * f) * np.sin(a)
    world = np.column_stack(
        (-30.94 + 0.642788 * x + 0.766044 * d, y, -68.15 + 0.766044 * x - 0.642788 * d)
    )
    return (project(GLOBES, world, ROL) - [310, 2610]) * (900 / 1860)


def measure(panel):
    values = []
    for z in [0.05, 0.20, 0.30, 0.40, 0.50]:
        sample = map_coordinates(panel, arc(z).T[::-1], order=1).reshape(10, 48)
        spread = np.percentile(sample, [10, 90], axis=1)
        amplitudes = (spread[1] - spread[0]) / sample.mean(axis=1)
        values.append(np.median(amplitudes))
    return np.array(values)


print("Depth m               0.05  0.20  0.30  0.40  0.50")
for i, path in enumerate(sys.argv[1:]):
    name = Path(path) / "751-north-landing.jpg"
    pair = np.array(Image.open(name).convert("L"), float)
    assert pair.shape == (546, 1844)
    if not i:
        ref = measure(pair[46:530, 16:916])
        print(f"{'Rol':21}", ref.round(3))
    value = measure(pair[46:530, 928:1828])
    print(
        f"{name.parent.name:21}",
        value.round(3),
        "RMS difference",
        round(np.mean((value - ref) ** 2) ** 0.5, 3),
    )
