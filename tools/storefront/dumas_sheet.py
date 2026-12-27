"""The beaten metal of Paul Dumas' head, read from Maciet 309-20-34.

The sheet was struck from behind, so it is covered edge to edge with low, round
bumps, about 18 mm across and uneven. The plate is brought square to the head by
the camera of src/places/bridge/shops/dumasPlan.ts. The middle of every bump that can be told from its
neighbours is kept, in millimetres. In most of the sheet a bump is a pale blob
with a dark crease round it. Near the middle the light turns and the crease is the
paler. Letters, bars, shadows and the awning hide the rest, and there the bumps go
on at the same spacing. Nothing of the picture itself is stored.

Usage: python tools/storefront/dumas_sheet.py dumas.jpg
Writes src/places/bridge/shops/dumasSheet.ts.
"""
import base64
import math
import sys
from pathlib import Path

import cv2
import numpy as np
from scipy import ndimage as nd
from scipy.spatial import cKDTree

LENS = dict(x=1.14859, y=1.691, z=6.93, yaw=0.178444, f=3255.456, cx=929.842, cy=950.053)
LEFT, RIGHT, LOW, HIGH, FACE = -1.6225, 1.6225, 2.596, 3.562, -0.041
rng = np.random.default_rng(29)


def soft(a, s):
    return cv2.GaussianBlur(a, (0, 0), s)


def square(im):
    def spot(x, y):
        dx, dy, dz = x - LENS["x"], y - LENS["y"], FACE - LENS["z"]
        c, s = math.cos(LENS["yaw"]), math.sin(LENS["yaw"])
        far = -(s * dx + c * dz)
        return [LENS["cx"] + LENS["f"] * (c * dx - s * dz) / far, LENS["cy"] - LENS["f"] * dy / far]

    w, h = round((RIGHT - LEFT) * 1000), round((HIGH - LOW) * 1000)
    to = cv2.getPerspectiveTransform(
        np.float32([[0, 0], [w, 0], [w, h], [0, h]]),
        np.float32([spot(LEFT, HIGH), spot(RIGHT, HIGH), spot(RIGHT, LOW), spot(LEFT, LOW)]),
    )
    return cv2.warpPerspective(im, to, (w, h), flags=cv2.INTER_CUBIC | cv2.WARP_INVERSE_MAP).astype(np.float32)


def large(mask, area):
    label, n = nd.label(mask)
    size = nd.sum(mask, label, range(1, n + 1))
    return np.isin(label, 1 + np.flatnonzero(size > area))


def hidden(r):
    around = cv2.medianBlur(r.astype(np.uint8), 75).astype(np.float32)
    bad = (soft(r, 1.5) > around * 1.42) | (soft(r, 2.2) < around * 0.62)
    bad = nd.binary_dilation(large(nd.binary_opening(bad, np.ones((3, 3))), 420), iterations=4)
    bad |= nd.binary_dilation(large(soft(r, 3) > around * 1.22, 700), iterations=5)
    bad[:215] = True  # Awning and fringe.
    return bad


def seen(r, bad):
    flat = r - soft(r, 14)
    flat /= np.sqrt(soft(flat * flat, 30)) + 1e-3
    flat[bad] = 0
    y, x = np.mgrid[-21:22, -21:22].astype(np.float32)
    q = (x * x + y * y) / (2 * 5.2**2)
    blob = (1 - q) * np.exp(-q)
    blob -= blob.mean()
    dark = soft(-cv2.filter2D(flat, -1, blob / abs(blob).sum()), 1.2)
    dark /= dark[~bad].std()
    # Which way round the plate shows them here.
    ok = (~bad).astype(np.float32)
    lean = soft(np.clip(dark, -3, 3) ** 3 * ok, 40) / (soft(ok, 40) + 1e-3)
    score = np.where(lean > 0, dark, -dark)
    peak = (score == nd.maximum_filter(score, size=11)) & (score > 0.35) & ~bad
    spots = np.argwhere(peak)[np.argsort(-score[peak])]
    taken = np.zeros((r.shape[0] + 40, r.shape[1] + 40), bool)
    v, u = np.ogrid[-11:12, -11:12]
    disc = u * u + v * v <= 11.5**2
    keep = []
    for y, x in spots:
        if not taken[y + 20, x + 20]:
            keep.append((x, y))
            taken[y + 9 : y + 32, x + 9 : x + 32] |= disc
    return np.float64(keep)


def fill(points, shape):
    """Go on at the same spacing wherever nothing could be read."""
    free = np.ones(shape, np.uint8)
    for x, y in points:
        free[int(y), int(x)] = 0
    out = list(points)
    while True:
        gap = np.argwhere(cv2.distanceTransform(free, cv2.DIST_L2, 5) > 14.6)
        if not len(gap):
            break
        cell = np.zeros((shape[0] // 28 + 1, shape[1] // 28 + 1), bool)
        for y, x in gap[rng.permutation(len(gap))]:
            j, i = y // 28, x // 28
            if not cell[max(0, j - 1) : j + 2, max(0, i - 1) : i + 2].any():
                cell[j, i] = True
                free[y, x] = 0
                out.append((x, y))
    out, n = np.array(out, float), len(points)
    y, x = np.mgrid[2 : shape[0] : 4, 2 : shape[1] : 4]
    at = np.c_[x.ravel(), y.ravel()]
    for _ in range(1):
        near = cKDTree(out).query(at)[1]
        count = np.bincount(near, minlength=len(out))
        middle = np.c_[[np.bincount(near, at[:, k], len(out)) for k in (0, 1)]].T / np.maximum(count, 1)[:, None]
        middle = np.where(count[:, None] > 0, middle, out)
        out[n:] = middle[n:]
        out[:n] = 0.8 * out[:n] + 0.2 * middle[:n]
    return out


r = square(cv2.imread(sys.argv[1], cv2.IMREAD_GRAYSCALE))
found = seen(r, hidden(r))
every = fill(found, r.shape)
print(len(found), "bumps read,", len(every) - len(found), "continued")
every = every[np.lexsort((every[:, 0], every[:, 1] // 40))]
data = base64.b64encode(np.clip(every * 10, 0, 65535).astype("<u2").tobytes()).decode()
Path("src/places/bridge/shops/dumasSheet.ts").write_text(
    "// Written by tools/storefront/dumas_sheet.py. The middle of every bump in the\n"
    "// beaten head, from its upper left corner, in tenths of a millimetre.\n"
    f"export const sheetSize = [{r.shape[1] / 1000}, {r.shape[0] / 1000}]\n"
    f"export const sheetBumps =\n  '{data}'\n"
)
