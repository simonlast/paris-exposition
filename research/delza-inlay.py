"""Measure the five stems in registered DELZA sign crops. See reviews/M44-delza.md."""
import argparse
from pathlib import Path

import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter


def centres(im, y, marks):
    for x in marks:
        i, j = x - 861, y - 1078
        patch = im[j-2:j+3, i-8:i+9].mean(0)
        weight = (np.percentile(patch, 75) - patch).clip(0)
        if weight.sum() == 0:
            raise ValueError(f"No stroke near {x}, {y}")
        yield x + np.dot(weight, np.arange(-8, 9)) / weight.sum()


def detail(im):
    filtered = gaussian_filter(im, 1.4) - gaussian_filter(im, 8)
    return filtered[106:239, 126:340].ravel()


parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("renders", nargs="+", type=Path)
args = parser.parse_args()
photo = Path(__file__).resolve().parents[1] / 'public/photos/full/A45530.jpg'
with Image.open(photo) as scan:
    if scan.size != (2560, 1900):
        raise ValueError("Expected the full A45530 plate")
    reference = np.asarray(scan.crop((861, 1078, 1335, 1434)).convert("L"), float)

for path in [photo, *args.renders]:
    im = reference
    if path != photo:
        with Image.open(path) as render:
            if render.size not in [(948, 712), (1280, 950)]:
                raise ValueError("Expected the raw inlay crop or the M44 study")
            im = np.asarray(render.convert("L").resize((474, 356)), float)
    print(path, f"detail correlation {np.corrcoef(detail(reference), detail(im))[0, 1]:.4f}")
    for y, marks in [(1261, [1007, 1059, 1090, 1123, 1171]), (1287, [1006, 1057, 1090, 1115, 1181])]:
        print(f"y={y}", np.round(list(centres(im, y, marks)), 2))
