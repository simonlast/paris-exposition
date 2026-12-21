"""Compare the upper mass over the south arch in native A73764X pixels.

Run from project root with one or more tests/canopy.mjs output directories.
Uses the sky and body boxes of research/foliage/light.py.
"""
from pathlib import Path
import sys
import numpy as np
from PIL import Image, ImageFilter


def blue(image):
    b = np.asarray(image.convert("RGB").getchannel("B").filter(ImageFilter.GaussianBlur(1.45)), float)
    dark = np.percentile(b[106:127, 88:378], 15)
    sky = np.median(b[11:54, 61:445])
    if sky - dark < 17:
        raise ValueError("Insufficient sky separation")
    return (b - dark) / (sky - dark)


def outline(b, threshold):
    # Native x1258:1676. Look down from y644. Clamp misses to y808.
    covered = b[:164, 68:486] <= threshold
    return np.where(covered.any(0), np.argmax(covered, axis=0), 164)


def read_pair(folder):
    image = Image.open(Path(folder) / "A73764X-seine.jpg")
    if image.size != (1844, 484):
        raise ValueError(f"Expected canopy pair, got {image.size}")
    return blue(image.crop((928, 46, 1828, 468)).resize((580, 272), Image.Resampling.LANCZOS))


def report(name, candidate, photo):
    def change(t):
        return outline(candidate, t) - outline(photo, t)

    strip = np.s_[65:127, 68:486]
    mask = candidate > 0.64
    mismatch = mask[strip] != (photo[strip] > 0.64)
    mae = [abs(change(t)).mean() for t in (0.52, 0.64, 0.77)]
    rmse = np.sqrt(np.mean(change(0.64) ** 2))
    saddle = mask[106:127, 200:260].mean()
    right = mask[106:127, 400:470].mean()
    print(name, *(f"{x:.2f}" for x in (*mae, rmse, 100 * mismatch.mean(), 100 * saddle, 100 * right)))


if __name__ == "__main__":
    root = Path(__file__).resolve().parents[2]
    image = Image.open(root / "public/photos/full/A73764X.jpg")
    plate = blue(image.crop((1190, 644, 1770, 916)))
    print("MAE .52/.64/.77, RMS .64 (px), mask disagreement, saddle and right opening (%)")
    report("A73764X", plate, plate)
    for folder in sys.argv[1:]:
        report(folder, read_pair(folder), plate)
