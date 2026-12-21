"""Locate the five warm flower groups in the A47152S forecourt pair.

Run after tests/canopy.mjs. Report coordinates in native photo pixels
relative to (1820,1130), the same origin as the A47153S secondary crop.
The five search windows were chosen on those photographs. They test local
placement, not species, head count or out-of-sample registration.
"""

from pathlib import Path
import sys

import numpy as np
from PIL import Image

# (left, right, top, bottom) from far left to near right.
windows = [
    (368, 411, 366, 395),
    (412, 439, 365, 395),
    (451, 511, 375, 418),
    (520, 556, 385, 419),
    (556, 590, 375, 418),
]


def clusters(panel, threshold):
    # The crop starts 170 rows down in the native chart. Preserve panel
    # sampling to avoid losing a small group to another interpolation.
    r, g, b = np.asarray(panel, dtype=np.int16).transpose(2, 0, 1)
    step = 740 / 900
    ux = (np.arange(r.shape[1]) + 0.5) * step
    uy = (np.arange(r.shape[0]) + 0.5) * step + 170
    warm = (r - g >= threshold) & (r - b > 6)
    result = []
    for left, right, top, bottom in windows:
        x = (left <= ux) & (ux < right)
        y = (top <= uy) & (uy < bottom)
        rows, cols = np.nonzero(warm & x & y[:, None])
        result.append((ux[cols].mean(), uy[rows].mean()) if len(cols) else (np.nan, np.nan))
    return np.array(result)


def measure(folder):
    image = Image.open(Path(folder) / "A47152S-forecourt.jpg").convert("RGB")
    if image.size != (1844, 676):
        raise ValueError(f"Expected the full matched forecourt pair, got {image.size}")
    # The archive panel has much lower saturation. Show sensitivity to
    # nearby thresholds and never credit a missing group with zero error.
    print(folder)
    for archive, render in [(9, 25), (11, 30), (13, 35)]:
        actual = clusters(image.crop((16, 46, 916, 660)), archive)
        sim = clusters(image.crop((928, 46, 1828, 660)), render)
        error = np.linalg.norm(actual - sim, axis=1)
        valid = np.isfinite(error)
        rms = np.sqrt(np.mean(error**2)) if valid.all() else np.nan
        print(f"R−G {archive}/{render}, {valid.sum()}/5 groups, RMS {rms:.2f} px")
        if archive == 11:
            for a, s, e in zip(actual, sim, error):
                print(f"  ({a[0]:.1f}, {a[1]:.1f}) → ({s[0]:.1f}, {s[1]:.1f})  {e:.1f} px")


if __name__ == "__main__":
    for path in sys.argv[1:]:
        measure(path)
