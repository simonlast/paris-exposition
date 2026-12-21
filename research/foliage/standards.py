"""Measure clipped crowns in the three paired *-standards.jpg crops.

Run after tests/canopy.mjs with one or more directories, oldest first.
Read the photo from the first directory. The left and right halves return
to the crop's native scale. Pair encoding, plate grain, haze and exposure
all limit the comparison. These are diagnostics, not pass thresholds.

The photograph's visible edges are manually picked. Allow roughly 4 px on
the clearer British crowns and 8–12 px on the oblique or occluded ones.
Pomone measures the visible union of two crowns cut off at the right.
The colour mask applies only to the renderer. It can mistake green
backgrounds for foliage or lose strongly shaded leaves.
"""

import sys
from functools import lru_cache
from pathlib import Path

import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter as blur

views = {"A45534": (570, 410), "A45536": (660, 435), "A47152S": (495, 737)}
# Native crop controls, (nominal x, x left, x right, top, bottom), then flat wall sample for grain.
# The first x fixes the texture sample centre across all versions.
picks = {
    "34-far": ("A45534", (107, 66, 144, 79, 145), (256, 20, 332, 72)),
    "34-mid": ("A45534", (206, 153, 262, 83, 166), (256, 20, 332, 72)),
    "34-right": ("A45534", (460, 406, 517, 110, 197), (380, 20, 475, 85)),
    "36-left": ("A45536", (146, 77, 218, 86, 201), (243, 35, 321, 112)),
    "36-right": ("A45536", (517, 445, 591, 132, 244), (243, 35, 321, 112)),
    "52-pair": ("A47152S", (316, 75, 495, 93, 433), (10, 155, 63, 241)),
}


@lru_cache(maxsize=18)
def load(path, code, source=False):
    im = Image.open(Path(path) / f"{code}-standards.jpg")
    w, h = views[code]
    if im.size != (1844, 62 + round(h * 900 / w)):
        raise ValueError("Unexpected pair dimensions for " + code)
    x = 16 if source else 928
    return np.asarray(
        im.crop((x, 46, x + 900, im.height - 16)).resize(
            views[code], Image.Resampling.LANCZOS
        ),
        np.int16,
    )


def shape(rgb, key, pick):
    _, l, r, t, b = pick
    pair = key == "52-pair"
    x1, x2, y1, y2 = max(0, l - 24), min(r + 26, rgb.shape[1]), max(0, t - 22), b + 25
    if key == "34-mid":
        x1 = 146
    if key == "34-far":
        x2 = 146

    R, G, B = rgb.transpose(2, 0, 1)
    # The neutral walls, stems and blue doors generally fall outside this mask.
    leaf = (G > R + 2) & (G > B + 5)
    if pair:
        x1 = 0
        y1 = 68
        leaf[:106, :244] = False  # exclude hedge at left
    mask = blur(leaf.astype(float), 1.35)[y1:y2, x1:x2] > 0.44
    x = np.arange(x1, x2)
    y = np.arange(y1, y2)
    # Measure the lower sides, below the curve but above the cut edge.
    lower = (y >= t + 0.59 * (b - t)) & (y < t + 0.81 * (b - t))

    def span(yy):
        p = x[mask[yy].mean(axis=0) > 0.51]
        if len(p) < 5:
            raise ValueError(key + " missing width")
        return int(p[0]), int(p[-1] + 1)

    left, right = span(lower)
    use = (x >= left) & (x < right)
    if pair:
        use &= x > 182
    # Top suppresses isolated shoots. Hem80 is p90−p10 of bottom hits.
    top = y[mask[:, use].argmax(axis=0)]
    top = top[top > y1]
    bottom = y[len(y) - 1 - mask[:, use][::-1].argmax(axis=0)]
    bottom = bottom[bottom < y2 - 1] + 1
    lo, hi = np.percentile(bottom, [10, 90])
    return np.array([left, right, np.percentile(top, 5), np.median(bottom), hi - lo])


def metrics(rgb, pick, flat):
    cx, l, r, t, b = pick
    w, h = r - l, b - t
    Y = rgb @ np.array([0.2126, 0.7152, 0.0722])
    # Central interior box fixed across all versions. Nominally below the first shoulder.
    a = np.s_[
        int(t + 0.27 * h) : int(t + 0.79 * h), int(cx - 0.26 * w) : int(cx + 0.26 * w)
    ]
    x, y, X, Y2 = flat
    wall = np.s_[y:Y2, x:X]
    f, m, g = map(lambda k: blur(Y, k), [0.8, 2.5, 6])

    def rms(v):
        return np.sqrt(np.mean(v * v))

    gx, gy = np.gradient(f)
    # Local directional coherence of the luma gradient at a 3 px radius.
    strength = blur(gx * gx + gy * gy, 3.0)
    coh = np.hypot(blur(gx * gx - gy * gy, 3.0), blur(2 * gx * gy, 3.0)) / np.maximum(
        1e-6, strength
    )
    # Interior median Y′. Fine and mid are RMS differences of Gaussian blurs.
    # Wall gives a local background check on the fine band. High axis values
    # suggest aligned strokes. Glow counts strong positive fine-band residuals,
    # which also respond to gaps in foliage and photographic grain.
    return [
        np.median(Y[a]),
        rms((f - m)[a]),
        rms((m - g)[a]),
        rms((f - m)[wall]),
        100 * np.mean(coh[a]),
        100 * np.mean((f - m)[a] > 16),
    ]


def run(paths):
    for key, (code, pick, flat) in picks.items():
        print(
            "\n",
            key,
            " xL  xR  top  hem width height hem80 | luma fine mid  wall  axis% glow%",
        )
        for name in [None] + paths:
            rgb = load(name or paths[0], code, name is None)
            if name is not None:
                l, r, t, b, s = shape(rgb, key, pick)
            else:
                _, l, r, t, b = pick
                s = None
            print(
                f"{Path(name).name if name else 'picked':>10}",
                *(
                    f"{v:4.0f}" if v is not None else "   –"
                    for v in (l, r, t, b, r - l, b - t, s)
                ),
                "|",
                *(f"{v:5.1f}" for v in metrics(rgb, pick, flat)),
            )


if __name__ == "__main__":
    if not sys.argv[1:]:
        raise SystemExit(
            "Usage: python standards.py PAIR_DIRECTORY [OTHER_DIRECTORY ...]"
        )
    run(sys.argv[1:])
