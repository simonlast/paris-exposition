"""CPU regression checks for tools/compare.mjs --west at 1440 × 900.

Run python shadow.py .test/comparisons after capturing the two native images.
The floor check compares a fixed walk pose with a smooth arch under the
summer sun. The spectral check detects repeated patterns on a flat face.
Both diagnose renderer changes. Neither scores correspondence with Rol.
"""

import argparse
from pathlib import Path

import numpy as np
from PIL import Image


def pixels(path, size):
    with Image.open(path) as image:
        if image.size != size:
            raise ValueError(f"{path} needs an uncropped {size[0]} × {size[1]} image")
        return np.asarray(image.convert("RGB"), dtype=float)


def predict(x):
    # Camera x -33, y -3.7, z 63.45. Pixel centres, 55° vertical field.
    # Fixed parisLight('walk') provides an independent regression baseline.
    sun = np.array([-0.9251825103, 0.3556543938, -0.1324661272])
    yaw, pitch = np.deg2rad([91, 9])
    f = 450 / np.tan(np.deg2rad(27.5))
    right = (x + 0.5 - 720) / f

    def clearance(y):
        up = (450 - y - 0.5) / f
        t = (-5.952 + 3.7) / (up * np.cos(pitch) + np.sin(pitch))
        ahead = np.cos(pitch) - up * np.sin(pitch)
        run = -33 + t * (ahead * np.sin(yaw) + right * np.cos(yaw)) + 23.647
        side = 63.45 + t * (right * np.sin(yaw) - ahead * np.cos(yaw)) - 63.6
        # A ray toward the sun must pass through the opening at run=0.
        rise = -5.952 + 4.5 - run * sun[1] / sun[0]
        return 2.875 - np.hypot(side - run * sun[2] / sun[0], np.maximum(rise, 0))

    lo, hi = np.full(x.size, 665.0), np.full(x.size, 729.0)
    for _ in range(18):
        mid = (lo + hi) / 2
        lit = clearance(mid) > 0
        lo, hi = np.where(lit, lo, mid), np.where(lit, mid, hi)
    return (lo + hi) / 2


def crossing(row, level, expected):
    # Of multiple crossings at a stone joint, choose the nearest rising edge.
    i = np.flatnonzero((row[:-1] < level) & (row[1:] >= level))
    if not i.size:
        raise ValueError(f"Missing upward crossing at {level:.0%} of the ramp")
    pos = i + (level - row[i]) / (row[i + 1] - row[i])
    return pos[np.argmin(np.abs(pos - expected))]


def ramp(path):
    x = np.arange(630, 776)
    expected = predict(x)
    base = np.rint(expected).astype(int)
    y = base[:, None] + np.arange(-14, 15)
    c = pixels(path, (1440, 900))[y, x[:, None]] / 255
    display = np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)

    # Invert the contact compositor's print curve channel by channel.
    # The result includes contact shading, JPEG quantisation and stone tone.
    lo, hi = np.zeros_like(c), np.ones_like(c)
    for _ in range(20):
        m = (lo + hi) / 2
        film = 0.46 * m + 0.54 * m * (m + 0.072) / (m * (m + 0.09) + 0.182)
        lo, hi = np.where(film < display, m, lo), np.where(film < display, hi, m)
    weights = [0.2126, 0.7152, 0.0722]

    def levels(samples):
        # Local medians 7–12 pixels above and below each expected edge.
        return np.median(samples[:, 2:8], axis=1), np.median(samples[:, -8:-2], axis=1)

    light = ((lo + hi) / 2) @ weights
    a, b = levels(light)
    if np.any(b <= a):
        raise ValueError("Floor has missing or inverted shadow edges")
    profiles = (light - a[:, None]) / (b - a)[:, None]
    centre = np.array([crossing(p, 0.5, 14) for p in profiles])
    widths = [crossing(p, 0.9, m) - crossing(p, 0.1, m) for p, m in zip(profiles, centre)]
    error = np.median(np.abs(centre + base - 14 - expected))
    dark, bright = levels(display @ weights)
    ratio = np.median(dark / bright)
    mid, tail = np.percentile(widths, [50, 90])
    print(f"Floor 10–90% width median {mid:.2f} px, p90 {tail:.2f} px, median error {error:.2f} px")
    print(f"Shadow/light before print {np.median(a/b):.3f}, after print {ratio:.3f}")
    return 1 <= mid <= 2.5 and tail <= 4 and error <= 2 and 0.055 <= ratio <= 0.11


def pattern(path):
    # Unscaled PNG. A repeating diagonal grid concentrates energy in one
    # Fourier bin. Broad-band texture and smooth colour gradients do not.
    patch = pixels(path, (975, 1020))[786:851, 160:252, 1]
    vertical, horizontal = map(np.fft.fftfreq, patch.shape)
    band = (np.abs(vertical[:, None]) > 0.25) & (np.abs(horizontal) > 0.25)
    peak = np.abs(np.fft.fft2(patch))[band].max() / patch.size
    print(f"Flat plinth high-frequency peak {peak:.3f} green codes")
    return peak <= 0.40


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("folder", type=Path)
    args = parser.parse_args()
    floor_ok = ramp(args.folder / "mouth.jpg")
    face_ok = pattern(args.folder / "751-stone.png")
    if not floor_ok:
        print("Review the position, softness and contrast of the paving shadow")
    if not face_ok:
        print("Review fine diagonal self-shadowing on the left plinth")
    raise SystemExit(int(not (floor_ok and face_ok)))
