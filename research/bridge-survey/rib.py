"""Diagnose spatial repeats on the bridge in two registered cameras.

Run with a --west comparison directory. Each output strip stacks the native
scan, the paired photograph and the rendered panel. No independent fit.
"""

import json
from pathlib import Path
import subprocess
import sys

import numpy as np
from PIL import Image
from scipy.ndimage import map_coordinates, gaussian_filter

sys.path.insert(0, "research")
from offsets import planes


def unwrap(frame, field, crop=False, native=False):
    """Reproject a fixed 60 cm ribbon at 1 cm intervals across its height."""
    up = np.array(field["up"])
    y = np.arange(0.30, -0.30, -0.01)
    q = np.array(field["strip"])[None, :, :] + y[:, None, None] * up
    x, y = (q[:, :, :2] / q[:, :, 2:]).transpose(2, 0, 1)
    x, y = (1 + x) * 0.5, (1 - y) * 0.5
    if crop:
        if not native:
            assert frame.shape == (839, 900)
            x, y = (x * 8470 - 4850) / 1870, (y * 6167 - 2500) / 1744
        x, y = x[:, 1150:1600], y[:, 1150:1600]
    if min(x.min(), y.min()) < 0 or max(x.max(), y.max()) > 1:
        raise ValueError("Projected sample outside image")
    h, w = frame.shape
    return map_coordinates(frame, (y * h - 0.5, x * w - 0.5), order=1, mode="nearest")


def spectrum(strip, n):
    # Suppress slow exposure variation along each row and limit bright glints.
    a = strip - gaussian_filter(strip, (0, n * 0.17))
    if not np.isfinite(a).all() or a.std() < 0.1:
        raise ValueError("Insufficient contrast in strip")
    a = np.clip(a, -3 * a.std(), 3 * a.std())
    a *= np.hanning(a.shape[1])
    # Evaluate only the selected Fourier coefficients. The trial spacing is
    # .01 cycles per bay. True frequency resolution depends on strip length.
    count = a.shape[1]
    x = np.arange(count) / n
    freq = np.arange(230, 501) / 100
    transform = a @ np.exp(-2j * np.pi * x[:, None] * freq)
    power = np.sum(abs(transform) ** 2, axis=0)
    peak = float(freq[np.argmax(power)])
    return peak, float(power[70] / power.max()), transform[:, 70]


def agreement(first, second):
    # Normalise by each strip's best repeat energy. A tiny residual
    # component near three cannot receive credit for phase alone.
    a, b = first[2], second[2]
    denominator = np.linalg.norm(a) * np.linalg.norm(b)
    if denominator < 1e-12:
        return 0.0
    weight = np.sqrt(first[1] * second[1])
    return float(np.vdot(a, b).real * weight / denominator)


def evaluate(path):
    root = Path(path)
    grid = json.loads(
        subprocess.check_output(["node", Path(__file__).with_suffix(".mjs")])
    )
    for key, field in grid.items():
        with Image.open("public/photos/full/" + key + ".jpg") as im:
            source = np.asarray(im.convert("L"), np.float32)
        for crop in [False, True] if key == "751" else [False]:
            name = key + ("-ironwork" if crop else "")
            frames = [unwrap(source, field, crop, native=True)]
            frames.extend(
                unwrap(p, field, crop) for p in planes(root / (name + ".jpg"))
            )
            native, left, model = [spectrum(x, field["step"]) for x in frames]
            print(
                name,
                "peaks",
                native[0],
                left[0],
                model[0],
                "model relative power at 3",
                round(model[1], 3),
                "agreement",
                round(agreement(left, model), 3),
                "native to paired control",
                round(agreement(native, left), 3),
            )
            rows = np.uint8(np.vstack(frames).clip(0, 255))
            Image.fromarray(rows).save(root / (name + "-strip.png"))


if __name__ == "__main__":
    evaluate(sys.argv[1])
