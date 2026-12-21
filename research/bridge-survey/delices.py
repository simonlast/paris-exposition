"""Measure the Délices dividers and planter waves on the two May originals."""
from pathlib import Path

import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, gaussian_filter1d
from scipy.signal import find_peaks

photos = Path(__file__).resolve().parents[2] / "public" / "photos" / "full"


def image(plate):
    with Image.open(photos / (plate + ".jpg")) as source:
        assert source.size == (2560, 1899)
        return np.asarray(source.convert("L"), dtype=float)


# Bright dividers in the distant view. A sloping strip keeps most of the
# sky, water and spurious detail on the planter front outside the median.
wide = image("A73764X")
x = np.arange(2120, 2520)
y = np.rint(1286.34 + 0.27 * (x - x[0])).astype(int)
luma = np.median(wide[y + np.arange(-18, 18)[:, None], x], axis=0)
peaks, _ = find_peaks(gaussian_filter1d(luma, 1.3), distance=15, prominence=10)
print("A73764X pale uprights, x", x[peaks])

# Estimate each foot from the sharpest fall through a five-pixel-wide
# strip. Use two sections of the same upright to test for inward taper.
# Skip the fifth divider, which merges into the adjacent frame.
soft = gaussian_filter(wide, 0.65)
for centre in x[peaks[:4]]:
    y0 = round(1361 + 0.345 * (centre - 2159))
    values = np.median(soft[y0 - 7:y0 + 8, centre - 2:centre + 3], axis=1)
    foot = y0 - 7 + np.diff(values).argmin() + 0.5
    xs = np.arange(centre - 8, centre + 9)
    positions = []
    for h in (48, 6):
        row = int(foot) - h
        weights = np.maximum(soft[row - 1:row + 2, xs].mean(axis=0) - 95, 0)
        positions.append(np.average(xs, weights=weights))
    print(f"x{centre} foot y{foot}, lateral drift {positions[1] - positions[0]:+.2f} px")

# Oblique study. Mark the clear strips between square stops independently.
# Follow the photographic slope and remove each row's linear light gradient.
# Maximise energy in the 2–5 period band without choosing a common phase.
close = image("A73765X")
cycles = np.arange(2, 5.001, 0.01)
for start, end, middle in [(358, 624, 1435), (693, 925, 1408),
                           (988, 1203, 1383), (1268, 1453, 1360),
                           (1738, 1898, 1320)]:
    x = np.arange(start, end)
    u = (x - x.mean()) / len(x)
    y = np.rint(middle - 0.09 * (x - x.mean())).astype(int)
    rows = close[y + np.arange(-25, 26)[:, None], x]
    rows -= rows.mean(axis=1, keepdims=True)
    rows -= np.outer(rows @ u / (u @ u), u)
    power = np.abs(rows @ np.exp(2j * np.pi * np.outer(u, cycles))) ** 2
    best = cycles[power.sum(axis=0).argmax()]
    print(f"A73765X x{start}–{end}: {best:.2f} waves, period {len(x)/best:.1f} px")
