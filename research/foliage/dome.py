"""A47102S crown above the last roof vents, using tests/canopy.mjs pairs.

Measure in the photograph's pixel units. Use only the rising edge above
the roof. The enclosure at the lower right and the missing last vent can
bias the dark silhouette. Values diagnose the fit to this single view.
"""
from pathlib import Path
import sys

import numpy as np
from PIL import Image, ImageFilter


def silhouette(image, threshold):
    blue = np.asarray(image.getchannel("B").filter(ImageFilter.GaussianBlur(1.45)))
    sky = np.median(blue[10:59, 42:232])
    dark = np.percentile(blue[137:208, 172:223], 15)
    if sky - dark < 17:
        raise ValueError("Insufficient contrast between the canopy and sky")
    return blue < dark + threshold * (sky - dark)


def measure(image, threshold):
    mask = silhouette(image, threshold)
    top = mask[:285]
    first = np.where(top.any(axis=0), top.argmax(axis=0), 285)
    # Native centres x1471..1651. Median rows damp isolated tips.
    profile = np.median(first[102:292].reshape(19, 10), axis=1)
    boxes = [mask[92:138, 107:154], mask[129:170, 173:224], mask[179:230, 247:278]]
    return profile, [100 * crop.mean() for crop in boxes]


def report(label, image, plate):
    scores = []
    for threshold in (0.58, 0.64, 0.77):
        target, _ = measure(plate, threshold)
        profile, fractions = measure(image, threshold)
        scores.append(np.sqrt(np.mean((profile - target) ** 2)))
        if threshold == 0.64:
            areas = fractions
    # A good outer contour can still hide a hole between the two tiers.
    # Restrict the overlap test to the rising crown above the diagonal.
    y, x = np.indices((plate.height, plate.width))
    region = (x >= 102) & (x < 292) & (y <= x + 20) & (y < 235)
    a = silhouette(image, 0.64)
    b = silhouette(plate, 0.64)
    overlap = 100 * (a & b & region).sum() / ((a | b) & region).sum()
    openings = 100 * (~a[137:208, 172:223]).mean()
    print(label, *(f"{v:.2f}" for v in (*scores, *areas, overlap, openings)))


if __name__ == "__main__":
    root = Path(__file__).resolve().parents[2]
    source = Image.open(root / "public/photos/full/A47102S.jpg")
    if source.size != (2560, 1900):
        raise ValueError("Expected the native A47102S scan")
    plate = source.crop((1364, 440, 1696, 808))
    print("RMS .58/.64/.77 (px), fan, crest, shoulder, mask IoU, core sky (%)")
    report("A47102S", plate, plate)
    for folder in sys.argv[1:]:
        pair = Image.open(Path(folder) / "A47102S-dome.jpg")
        if pair.size != (1844, 1060):
            raise ValueError(f"Expected dome pair, got {pair.size}")
        side = pair.crop((928, 46, 1828, 1044)).resize(plate.size, Image.Resampling.LANCZOS)
        report(folder, side, plate)
