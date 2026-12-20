"""Local displacements of high-contrast features in registered pairs.

All displacements are model minus photograph, in paired capture pixels.
This diagnostic never adjusts the pose or warps either input. Search only
within a fixed neighbourhood. Leave uniform or ambiguous areas unknown.
"""

import argparse
import json
from pathlib import Path

import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, uniform_filter
from scipy.signal import fftconvolve


def planes(path):
    with Image.open(path) as img:
        w, h = img.size
        if w == 1844:
            margin, top = 16, 46
        elif w in (1896, 1380):
            margin, top = 0, 25
        else:
            raise ValueError(f"Unknown paired capture dimensions {img.size}")
        a = np.asarray(img.convert("L"), dtype=np.float32)[top : h - margin]
        width = (w - 2 * margin - 12) // 2
        return a[:, margin : margin + width], a[:, margin + width + 12 : w - margin]


def features(image):
    dy, dx = np.gradient(gaussian_filter(image, 1.65))
    g2 = dx * dx + dy * dy
    # Contrast saturation limits single hard edges. The double-angle
    # representation identifies opposite polarities of the same edge.
    f = np.stack([g2, dx * dx - dy * dy, 2 * dx * dy]) / (g2 + 9)
    return gaussian_filter(f, (0, 1.2, 1.2))


def peak(a, b, x, y, half, reach):
    core = a[:, y - half : y + half, x - half : x + half]
    # Challenge the peak with repeated details up to twice as far away.
    # This wider check cannot increase the allowed displacement.
    side = half + 2 * reach
    # A reverse check can sit within one search radius of the edge.
    # Compare every complete window, without inventing pixels off the plate.
    h, w = b.shape[1:]
    x0, y0 = max(0, x - side), max(0, y - side)
    search = b[:, y0 : min(y + side, h), x0 : min(x + side, w)]
    if core.shape[1:] != (2 * half, 2 * half):
        return None
    energy = np.sum(core[0])
    if energy < 0.035 * core[0].size:
        return None
    if np.linalg.norm(core[1:].sum(axis=(1, 2))) > 0.84 * energy:
        return None
    size = 2 * half
    f = uniform_filter(search, size=(1, size, size))[
        :, half : -half + 1, half : -half + 1
    ]
    g2 = uniform_filter((search * search).sum(axis=0), size=size)[
        half : -half + 1, half : -half + 1
    ]
    var = np.maximum(g2 - (f * f).sum(axis=0), 1.0e-6)
    ref = core - core.mean(axis=(1, 2), keepdims=True)
    score = fftconvolve(search, ref[:, ::-1, ::-1], axes=(1, 2), mode="valid").sum(
        axis=0
    )
    score /= np.sqrt(var * np.sum(ref * ref) * size**2)
    i, j = np.unravel_index(np.argmax(score), score.shape)
    dx, dy = int(x0 + j + half - x), int(y0 + i + half - y)
    yy, xx = np.ogrid[: score.shape[0], : score.shape[1]]
    gap = score[i, j] - np.max(score[(xx - j) ** 2 + (yy - i) ** 2 > 9**2])
    if score[i, j] < 0.23 or gap < 0.055 or max(abs(dx), abs(dy)) >= reach:
        return None
    return dx, dy, round(float(score[i, j]), 3)


def offsets(left, right):
    # Long fascia crops can be as little as 151 pixels high.
    half, reach = (48, 24) if min(left.shape) < 232 else (80, 36)
    if (
        left.ndim != 2
        or left.shape != right.shape
        or min(left.shape) < 2 * (half + reach)
    ):
        raise ValueError("Expected matching full-resolution grayscale planes")
    a, b = features(left), features(right)
    h, w = left.shape
    result = []
    attempted = 0
    guard = half + reach
    for y in range(guard, h - guard + 1, half):
        for x in range(guard, w - guard + 1, half):
            attempted += 1
            out = peak(a, b, x, y, half, reach)
            if out is None:
                continue
            dx, dy, corr = out
            back = peak(b, a, x + dx, y + dy, half, reach)
            if back is not None and np.hypot(dx + back[0], dy + back[1]) <= 2:
                result.append(dict(x=x, y=y, dx=dx, dy=dy, correlation=corr))
    return dict(
        width=w,
        height=h,
        window=2 * half,
        reach=reach,
        attempted=attempted,
        accepted=len(result),
        vectors=result,
    )


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("pairs", type=Path, nargs="+")
    files = parser.parse_args().pairs
    print(json.dumps({f.stem: offsets(*planes(f)) for f in files}, indent=2))
