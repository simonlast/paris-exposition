"""The outside of the Dutch pavilion's two long windows, piece by piece from the museum's scan of A45414S.

    python3 tools/dutch_outside_glass.py <A45414S.jpg, 1520 x 2048> public/paintings/holland-outside.webp

Each dark spot of the plate is a piece of glass, and the lead runs where two pieces meet. The brick
screen hides the foot of the right window, its last light and one corner of the left one: there the
net goes on as in the left window, which is inferred.
"""
import sys

import cv2
import numpy as np

plate = cv2.imread(sys.argv[1])
wide, high = 1464, 762
# Corners of the glass on the scan, from the top left clockwise.
corners = [
    [(419.8, 1392.3), (646.6, 1378.2), (646.6, 1503.3), (419.8, 1510.2)],
    [(683.8, 1375.8), (939.6, 1360.0), (939.6, 1496.1), (683.8, 1502.3)],
]
flat = np.array([[0, 0], [wide, 0], [wide, high], [0, high]], np.float32)
left, right = (
    cv2.warpPerspective(plate, cv2.getPerspectiveTransform(np.array(c, np.float32), flat), (wide, high), flags=cv2.INTER_CUBIC)
    for c in corners
)
left[488:, 1268:] = left[488:, 1072:1268]
right[:, 1190:] = left[:, 1190:]
right[488:] = left[488:]
k = 2048 / wide
sheets = []
for sheet in (left, right):
    big = cv2.resize(sheet, (2048, 1024), interpolation=cv2.INTER_CUBIC).astype(np.float32) / 255
    grey = cv2.GaussianBlur(cv2.cvtColor(big, cv2.COLOR_BGR2GRAY), (0, 0), 5.2)
    mean = cv2.GaussianBlur(grey, (0, 0), 48)
    level = (grey - mean) / (cv2.GaussianBlur((grey - mean) ** 2, (0, 0), 48) ** 0.5 + 0.012)
    # From every point walk down to the darkest one near it: all that end there are one piece.
    tall = np.arange(level.size).reshape(level.shape)
    down, best = tall.copy(), level.copy()
    for y in (-1, 0, 1):
        for x in (-1, 0, 1):
            near = np.roll(level, (y, x), (0, 1))
            lower = near < best
            best[lower] = near[lower]
            down[lower] = np.roll(tall, (y, x), (0, 1))[lower]
    down = down.ravel()
    for _ in range(14):
        down = down[down]
    pieces = np.unique(down, return_inverse=True)[1].reshape(level.shape)
    edge = ((pieces != np.roll(pieces, 1, 0)) | (pieces != np.roll(pieces, 1, 1))).astype(np.uint8)
    edge[0] = edge[-1] = 1
    edge[:, 0] = edge[:, -1] = 1
    away = cv2.GaussianBlur(cv2.distanceTransform(1 - edge, cv2.DIST_L2, 5), (0, 0), 2.4)
    lead = 1 / (1 + np.exp((away - 4.1) * 1.1))[..., None]
    # Every piece takes one colour, the plate's own, darker where the plate is darkest.
    ids = pieces.ravel()
    n = np.maximum(np.bincount(ids), 1)
    mix = np.stack([np.bincount(ids, big[..., c].ravel()) / n for c in range(3)], 1)
    deep = np.bincount(ids, level.ravel()) / n
    tint = np.array([1.12, 0.98, 0.92]) * np.clip((mix / (mix.mean(1, keepdims=True) + 1e-3)) ** 2.2, 0.5, 1.6)
    glass = (tint * np.clip(0.24 + 0.12 * deep, 0.08, 0.32)[:, None])[pieces]
    glass = cv2.GaussianBlur(glass.astype(np.float32), (0, 0), 1.2)
    shine = 0.6 + 0.05 * np.sin(away / 2)[..., None]
    sheets.append(glass * (1 - lead) + np.array([1, 1, 0.98]) * shine * lead)
out = (np.clip(np.vstack(sheets), 0, 1) * 255).astype(np.uint8)
cv2.imwrite(sys.argv[2], out, [cv2.IMWRITE_WEBP_QUALITY, 80])
