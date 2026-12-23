"""Check the periodic trim against two October exposures.

Run from the project root. Arguments are native A47152S-walls.png crops
from tools/compare.mjs --raw. Only the two sources set the search window.
"""

from pathlib import Path
import sys

import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter1d, map_coordinates


def measure(path, offset):
    grey = np.asarray(Image.open(path).convert("L"), float)
    dx, dy = offset
    y, x = np.mgrid[-32:22, 40:117]
    periods = np.arange(7, 14, 0.05)
    basis = np.exp(-2j * np.pi * x[0, :, None] / periods)
    print(path, "row offset / period (pixels) / amplitude (grey levels)")
    # Undo each strip's measured slope. Search in a wider vertical
    # interval to avoid favouring the simulator's predicted heights.
    for intercept, slope in [(661, 0.16), (776, 0.14), (900, 0.12)]:
        crop = map_coordinates(
            grey, [y + dy + intercept + slope * x, x + dx + 1810], order=1
        )
        vertical = gaussian_filter1d(crop, 1, axis=0)
        signal = gaussian_filter1d(vertical, 0.9, axis=1) - gaussian_filter1d(
            vertical, 5, axis=1
        )
        amplitudes = np.abs(signal @ basis) * 2 / x.shape[1]
        row, band = np.unravel_index(amplitudes.argmax(), amplitudes.shape)
        print(f"{row - 32:3} {periods[band]:5.1f} {amplitudes[row, band]:5.1f}")


measure("public/photos/full/A47152S.jpg", (0, 0))
measure("research/photographs/full/A47153S.jpg", (-7, 4))
for file in sys.argv[1:]:
    image = Path(file)
    with Image.open(image) as source:
        if source.size != (1860, 1000):
            raise ValueError(
                f"Expected a native wall crop at {image}, got {source.size}"
            )
    measure(image, (-380, -505))
