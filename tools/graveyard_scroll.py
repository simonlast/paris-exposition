"""Traces the pierced scrollwork of the Robin tomb by Michel Roux-Spitz in the graveyard of the
French village, for src/places/albert/scroll.json.

    python tools/graveyard_scroll.py Monument-Roux-Spitz.png

The only known photograph of it is linked in research/sources and is not kept here. Its two halves
mirror each other: the left one, clear of the shadow of the frame, serves for both. Points are
in millimetres from the middle of the panel's foot.
"""
import json
import sys
from pathlib import Path

import cv2
import numpy as np

grey = cv2.imread(sys.argv[1], 0).astype(np.float32)
# The panel in the picture: middle, half width at the foot, top and foot, in its pixels.
k = 8
mid, half, top, foot = 157.0, 32.4, 53.0, 145.5
w, h = round(2 * half * k), round((foot - top) * k)
m = np.float32([[k, 0, -(mid - half) * k], [0, k, -top * k]])
a = cv2.warpAffine(grey, m, (w, h), flags=cv2.INTER_CUBIC)
a[:, w - w // 2 :] = a[:, : w // 2][:, ::-1]
a = cv2.GaussianBlur(a, (0, 0), 3)
a -= cv2.GaussianBlur(a, (0, 0), 40)
# Outside the frame, and on the square plate in the middle, there is no scrollwork.
y, x = np.mgrid[:h, :w]
side = np.abs(x - w / 2) / k
plate = (side < 15.5) & (y / k > 61) & (y / k < 90)
frame = side > np.interp(y / k, [0, 48, 93], [14.5, 32, 32])
pale = np.uint8((a > 2) & ~plate & ~frame)
mm = 460 / w
polygons = []
contours, tree = cv2.findContours(pale, cv2.RETR_CCOMP, cv2.CHAIN_APPROX_NONE)
points = lambda c: [[round((x - w / 2) * mm), round((h - y) * mm)] for x, y in cv2.approxPolyDP(c, 1.3, True)[:, 0]]
for i, c in enumerate(contours):
    if tree[0][i][3] >= 0 or cv2.contourArea(c) < 220:
        continue
    holes = [points(contours[j]) for j in range(len(contours)) if tree[0][j][3] == i and cv2.contourArea(contours[j]) > 120]
    polygons.append({"line": points(c), "holes": [q for q in holes if len(q) > 2]})
out = Path(__file__).parent.parent / "src/places/albert/scroll.json"
out.write_text(json.dumps(polygons, separators=(",", ":")))
print(len(polygons), "pieces", out.stat().st_size, "bytes", round(h * mm), "mm high")
cv2.imwrite("/tmp/scroll.png", np.hstack([pale * 255, np.uint8(np.clip(a * 2 + 128, 0, 255))]))
