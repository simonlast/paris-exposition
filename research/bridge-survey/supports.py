"""Bounds of the west upright sections in two plates, in native pixels."""
from pathlib import Path
import sys

import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter1d

root = Path.cwd()
sys.path.insert(0, str(root / "research/bridge-survey"))
from optics import WALKWAY, GLOBES, ROL, LEON, project


def bounds(idx, row, depth, camera, size):
    # The supports are modelled in the casting frame. Project vertical
    # straight generators at both corners of each visible longitudinal rib.
    a = idx * 3.627
    back, front = 19.475, 19.475 + depth
    points = []
    for left, right, radius in [
        (back, front, .215),
        (back + .0715, back + .1085, .239),
        (front - .1085, front - .0715, .239),
        (front - .0365, front + .0505, .194),
    ]:
        for u in (left, right):
            x = -u * 20.14 / 19.78
            for b in (a - radius, a + radius):
                for y in (0., -6.):
                    points.append([x - .0065 * b, y, b - .106 * x])
    p = project(camera, np.array(points), size)
    x0, y0 = p[::2].T
    x1, y1 = p[1::2].T
    x = x0 + (x1 - x0) * (row - y0) / (y1 - y0)
    return np.array([x.min(), x.max()])


def edges(scan, x, lo, hi, threshold):
    pixels = scan[lo:hi, x - 14:x + 15]
    line = gaussian_filter1d(np.median(pixels, axis=0), .65)
    gray = line[11:17].mean()
    indices = np.arange(-14, 15) + x + .5
    crossings = []
    for trace, position in ((line[:15], indices[:15]), (line[14:][::-1], indices[14:][::-1])):
        background = trace[:4].mean()
        level = background + threshold * (gray - background)
        crossings.append(np.interp(level, np.maximum.accumulate(trace), position))
    return np.array(crossings)


def report(image, idx, row, measured, camera, size):
    old, new = [bounds(idx, row, depth, camera, size) for depth in (.61, .41)]
    print(image, idx, "row", row, "width", np.round([np.ptp(v) for v in (measured, old, new)], 2),
          "centre", np.round([np.mean(v) for v in (measured, old, new)], 2))


if __name__ == "__main__":
    path = root / "public/photos/full"
    scan = np.asarray(Image.open(path / "A73764X.jpg").convert("L"))
    print("Order in each triplet is photograph, 0.61 m depth, 0.41 m depth.")
    for idx, x, lo, hi in [(12.5, 1469, 1008, 1053), (13.5, 1555, 1010, 1070),
                           (14.5, 1640, 1013, 1088)]:
        report("Léon", idx, (lo + hi) / 2, edges(scan, x, lo, hi, .5), WALKWAY, LEON)
        print("40 and 60% widths", np.round([np.ptp(edges(scan, x, lo, hi, t)) for t in (.4, .6)], 2))

    scan = np.asarray(Image.open(path / "751.jpg").convert("L"))
    for idx, y, left, right in [(11.5, 3392, 5376, 5477), (12.5, 3490, 5760, 5883),
                                (13.5, 3595, 6228, 6357)]:
        line = gaussian_filter1d(np.median(scan[y-75:y+75], axis=0), 2.)
        grad = gaussian_filter1d(line, 2., order=1)
        a = left - 8 + np.argmax(grad[left-8:left+9])
        b = right - 8 + np.argmin(grad[right-8:right+9])
        report("Rol", idx, y, np.array([a, b]) + .5, GLOBES, ROL)
