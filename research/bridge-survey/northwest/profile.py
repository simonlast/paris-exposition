"""Read-only unless given an output folder for the two registered masks."""

from pathlib import Path
from subprocess import check_output
import sys
from PIL import Image
import numpy as np
from scipy.ndimage import (
    binary_erosion, binary_fill_holes, distance_transform_edt, gaussian_filter, label
)

base = Path(__file__).resolve().parent
data = check_output(["node", "--experimental-strip-types", str(base / "profile.mjs")])
masks = np.frombuffer(data, np.uint8).reshape(2, 395, 2, 405, 2).sum(axis=(2, 4))
image = Image.open(base.parents[2] / "public/photos/full/751.jpg")
assert image.size == (8470, 6167)
photo = image.crop((1410, 1540, 1815, 1935)).convert("L")
plate = gaussian_filter(np.array(photo, float), 0.75)
y, x = np.indices(plate.shape)
crop = (y < 341) & (y >= 41) & (x >= 22) & (x <= 363)

# Keep channels open to the surrounding sky. Exclude the base cut from
# the distance score, as the plinth meets a different surface here.
def largest(mask):
    labels, count = label(mask & crop)
    if count == 0:
        raise ValueError("No connected silhouette inside the 751 window")
    return labels == (np.bincount(labels.ravel())[1:].argmax() + 1)


def boundary(body):
    return body & ~binary_erosion(body) & (y < 334)


def percentiles(field, mask):
    if mask.sum() < 5:
        return ["—", "—"]
    return [f"{n:.1f}" for n in np.quantile(field[mask], [0.5, 0.95])]


refs = {t: largest(plate < t) for t in (191, 197, 203, 209)}
outlines = [binary_fill_holes(ref) for ref in refs.values()]
certain = np.logical_and.reduce(outlines)
possible = np.logical_or.reduce(outlines)
reference = boundary(binary_fill_holes(refs[203]))
inside = distance_transform_edt(certain)
outside = distance_transform_edt(~possible)
regions = {
    "whole": (23, 41, 363, 333),
    "head": (125, 61, 223, 147),
    "upper": (226, 41, 320, 149),
    "lower": (36, 139, 119, 263),
    "hoof": (118, 205, 152, 267),
    "spray": (322, 87, 355, 197),
    "base": (126, 262, 327, 333),
}

for name, coverage in zip(["near", "far"], masks):
    body = (coverage >= 2) & crop
    for t, ref in refs.items():
        print(name, t, round((body & ref).sum() / (body | ref).sum(), 4))

    silhouette = binary_fill_holes(largest(body))
    edge = boundary(silhouette)
    to_model = distance_transform_edt(~edge)
    beyond_band = inside + outside
    print(name, "photo→model and model beyond band p50/p95 px, missing/excess >3px")
    for part, (left, top, right, bottom) in regions.items():
        window = (x >= left) & (x < right) & (y >= top) & (y < bottom)
        missing = np.count_nonzero(window & ~silhouette & (inside > 3))
        excess = np.count_nonzero(window & silhouette & (outside > 3))
        print(part, *percentiles(to_model, window & reference),
              *percentiles(beyond_band, window & edge), missing, excess)

    if len(sys.argv) > 1:
        out = Path(sys.argv[1])
        out.mkdir(exist_ok=True, parents=True)
        Image.fromarray(coverage >= 2).save(out / (name + "-mask.png"))
        overlay = np.array(photo.convert("RGB"))
        overlay[edge] = [15, 139, 75]
        overlay[edge & (beyond_band > 3)] = [213, 48, 36]
        overlay[reference & (to_model > 5)] = [0, 76, 252]
        Image.fromarray(overlay).save(out / (name + "-comparison.png"))
