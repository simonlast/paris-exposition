"""Compare repeated Pomone stair inlays against A47152S and A47153S.

Run from the project root. Supply A47152S-stairs.png crops at native scale,
x445 y1460, 1280 x 240. Pass -v to inspect each riser, starting at the foot.
The exposures informed the design, so these are descriptive checks of fit.
"""

import sys

import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter1d, map_coordinates

# Visible ends of pale nosings in the first exposure, measured in native pixels.
steps = [
    (470, 1648, 1709, 1662),
    (532, 1629, 1664, 1641),
    (593, 1610, 1612, 1619),
    (613, 1590, 1613, 1599),
    (633, 1571, 1613, 1577),
    (653, 1552, 1613, 1556),
    (712, 1534, 1577, 1536),
    (769, 1516, 1537, 1517),
    (822, 1499, 1500, 1498),
]


def plate(k, u):
    # Fixed A47152S camera applied to hall coordinates (u,1.42*(k+1)/9,12.2-.28*k).
    w = 1 - 0.00922335146 * u + 0.01272437185 * k
    return (
        (1064.608339 + 120.313914 * u + 23.785718 * k) / w,
        (1665.248572 - 13.522162 * u - 2.614613 * k) / w,
    )


def profiles(path, exposure=None):
    image = Image.open(path).convert("L")
    expected = (2560, 1900) if exposure else (1280, 240)
    if image.size != expected:
        raise ValueError(f"{path} has size {image.size}, expected {expected}")
    data = np.asarray(image, float)
    for k, (left, top, right, bottom) in enumerate(steps):
        # Rectify the central seven repeats at 4 mm spacing. Score the final
        # 90 pixels inside each photographed end separately, even if clipped.
        x, _ = plate(k, np.arange(-700, 700) * 0.004)
        x = np.r_[x, left : left + 90, right - 89 : right + 1]
        if exposure:
            y = top + (bottom - top) * (x - left) / (right - left)
            if exposure == 53:
                y += 5 - 0.0011 * (x - 930)
                x += -9 + 0.0015 * (x - 930)
        else:
            x0, y0 = plate(k, 0)
            x1, y1 = plate(k, 1)
            y = y0 + (x - x0) * (y1 - y0) / (x1 - x0) - 1460
            x -= 445
        band = y + np.arange(6, 15)[:, None]
        samples = map_coordinates(data, (band, np.broadcast_to(x, band.shape)), order=1)
        row = np.median(samples, axis=0)
        yield (
            gaussian_filter1d(row[:1400], 2),
            gaussian_filter1d(row[1400:1490], 1),
            gaussian_filter1d(row[1490:], 1),
        )


def corr(a, b):
    a, b = a - a.mean(), b - b.mean()
    return a @ b / max(1e-8, np.linalg.norm(a) * np.linalg.norm(b))


def pitch(a):
    return 4 * (180 + np.argmax([corr(a[:-i], a[i:]) for i in range(180, 221)]))


def report(label, ref, trial):
    values = []
    for (a, l, r), (b, L, R) in zip(ref, trial):
        # Fixed alignment across five central repeats. Search ±60 mm for
        # diagnostic shift only. Never use that shift to increase the scores.
        s = [corr(a[200:1200], b[200 + j : 1200 + j]) for j in range(-15, 16)]
        values.append(
            [pitch(a), pitch(b), 4 * (np.argmax(s) - 15), s[15], corr(l, L), corr(r, R)]
        )
    v = np.array(values)
    if "-v" in sys.argv:
        print("riser, pitch plate/mm, pitch trial/mm, phase/mm, center, left, right")
        for k, row in enumerate(v):
            print(k + 1, *np.round(row, 3))
    print(
        f"{label}   pitch {v[:, 1].mean():.1f} mm   |Δ| {abs(v[:, 1] - v[:, 0]).mean():.1f} mm   "
        f"phase |Δ| {abs(v[:, 2]).mean():.1f} mm   center {v[:, 3].mean():.3f}   "
        f"ends {v[:, 4].mean():.3f}/{v[:, 5].mean():.3f}"
    )
    return v


if __name__ == "__main__":
    refs = [list(profiles(f"public/photos/full/A4715{i}S.jpg", 50 + i)) for i in (2, 3)]
    report("52 vs 53", *refs)
    for arg in sys.argv[1:]:
        if arg != "-v":
            trial = list(profiles(arg))
            for i, ref in enumerate(refs):
                report(f"{arg} vs {52 + i}", ref, trial)
