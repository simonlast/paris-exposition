"""Measure the October bright field. Run from the repository root. Optional extra arguments point to raw A47152S-walls.png renders."""

import json
import subprocess
import sys
from pathlib import Path

import numpy as np
from PIL import Image
from scipy.ndimage import binary_closing, binary_fill_holes, gaussian_filter

root = Path(".")
y, x = np.mgrid[650:792, 1615:1820]


def crop(file, dx=0, dy=0):
    return np.asarray(Image.open(file).convert("L"), float)[y + dy, x + dx]


p = crop(root / "public/photos/full/A47152S.jpg")
q = crop(root / "research/photographs/full/A47153S.jpg", -7, 4)


def find(p, lo):
    mask = (p > lo) & (x >= 1640) & (x < 1790) & (y > 688) & (y <= 767)
    return binary_fill_holes(
        binary_closing(gaussian_filter(mask.astype(float), 1) > 0.6, iterations=4)
    )


def box(mask):
    if not mask.any():
        return ()
    return tuple(
        map(
            int,
            (x[mask].min(), x[mask].max(), y[mask].min(), y[mask].max(), mask.sum()),
        )
    )


def iou(a, b):
    return np.sum(a & b) / np.sum(a | b)


a, b = find(p, 134), find(q, 184)
foot = binary_closing(a | b, iterations=6)
print(
    "Bright-core bounds, area and IoU after morphological closing",
    box(a),
    box(b),
    round(iou(a, b), 3),
)
sky = (x >= 1644) & (x < 1774) & (y >= 682) & (y <= 710)
side = (x >= 1752) & (x < 1789) & (y >= 720) & (y <= 756)
print("Median in source bright area and controls above and to right")
for label, f in [("52", p), ("53", q)] + [
    (str(file), crop(file, -380, -505)) for file in sys.argv[1:]
]:
    levels = [np.median(f[r]) for r in [a & b, sky, side]]
    print(
        label,
        *(round(v) for v in levels),
        "ratio to right",
        round(levels[0] / levels[2], 3),
    )
    if label not in ["52", "53"]:
        for k in [1.4, 1.5]:
            actual = find(f, levels[2] * k)
            print("threshold", k, box(actual), "IoU", round(iou(foot, actual), 3))
camera, f, dx, dy = np.array(
    json.loads(
        subprocess.check_output(["node", Path(__file__).with_suffix(".mjs")], text=True)
    )
)
d = f[:, None, None] + dx[:, None, None] * x + dy[:, None, None] * y


def cross(n, w):
    t = (w - n @ camera) / (np.array(n)[:, None, None] * d).sum(axis=0)
    return camera[:, None, None] + d * t


D = np.sqrt(2)
diagonal = 8.25 * 4.98 / 5.30
near = cross([1, 0, 1], diagonal)


def diag(edge):
    xx, yy, zz = cross([1, 0, -1], edge)
    return (np.abs((xx + zz) / D) < 0.759) & (yy <= 11.51) & (yy >= 10.15)


inner = diag(diagonal)
rear = inner & diag(8.25 - 0.063 * D)
cap = cross([0, 0, 1], 6.93)[1] < 8.25


def score(n, mask):
    mask = mask & (y <= 761) & (y >= 660)
    frac = np.sum(mask & foot)
    print(
        n,
        box(mask),
        "IoU, recall, precision",
        *(round(q, 3) for q in (iou(mask, foot), frac / foot.sum(), frac / mask.sum())),
    )


for n, mask in [
    ("inside alone", inner),
    ("through", rear),
    ("roof", rear & cap),
    ("near", rear & (near[1] < 9.12)),
]:
    score(n, mask)
for limit in [9.08, 9.12, 9.16]:
    score(str(limit), rear & cap & (near[1] < limit))
for xs in [range(1680, 1697, 4), range(1712, 1733, 4)]:
    values = [near[1][foot & (x == j)].max() for j in xs]
    print("top, X", xs[0], xs[-1], "heights", *(round(k, 3) for k in values))
