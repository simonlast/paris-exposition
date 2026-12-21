"""Measure the pier at plot 50, visible at the left of the Pomone front.

Use COMPARE_IDS=A47152S node tools/compare.mjs --raw. The simulated
station is about two pixels left and nineteen low. Keep that error visible
in the reported centres. Measure local contrast at fixed offsets relative
to the grille and avoid aligning each ornament separately.
"""
import argparse
from pathlib import Path

import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter1d
from scipy.signal import find_peaks


def report(path, origin, first):
    x, y = first
    left, top = origin
    with Image.open(path) as im:
        expected = (192, 400) if left else (2560, 1900)
        if im.size != expected:
            raise ValueError(f"{path} expected {expected}, got {im.size}")
        # First opening is (16, 126) within this crop. Include the spray above.
        u, v = x - left - 16, y - top - 126
        patch = np.asarray(im.crop((u, v, u + 56, v + 220)).convert("L"), float)

    profile = gaussian_filter1d(patch[121:184].mean(axis=0), 0.7)
    slots, _ = find_peaks(-profile, distance=4, prominence=9)
    slots = slots[(slots >= 13) & (slots < 41)]
    values = [np.median(patch[185:195, k:k + 6]) for k in (13, 24, 34)]
    print(path, "first row near y", y, "troughs x", slots + x - 16)
    print("  centre and flanks below last rail (left to right)", np.rint(values).astype(int))
    for label, box in [
        ("spray", patch[22:80, :]),
        ("head", patch[96:119, 6:48]),
        ("grille", patch[121:184, 12:41]),
        ("foot", patch[186:216, 6:48]),
    ]:
        print(f"  {label:8} p10/50/90", np.rint(np.percentile(box, [10, 50, 90])).astype(int))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("renders", type=Path, nargs="+")
    photos = Path("public/photos/full")
    args = parser.parse_args()
    report(photos / "A47152S.jpg", (0, 0), (276, 1349))
    report(photos / "A47153S.jpg", (0, 0), (267, 1355))
    for path in args.renders:
        report(path, (192, 1100), (274, 1369))
