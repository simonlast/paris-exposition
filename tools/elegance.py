"""The leaf pattern on the front of the Pavillon de l'Elegance, drawn anew.

  python tools/elegance.py public/paintings/elegance-leaves.webp

Photograph 159571 shows rows of small pointed leaves about 8 cm wide, each row set
half a leaf aside from the next. The leaf is drawn here, not copied: the plate is
too small for its veins. Four leaves by six rows, 0.31 m, and it repeats.
"""
import sys
import cv2
import numpy as np

S, COLS, ROWS = 1024, 4, 6
y, x = np.mgrid[0:S, 0:S].astype(np.float32) / S
height = np.zeros((S, S), np.float32)
rng = np.random.default_rng(58)
for row in range(-1, ROWS + 2):
    for col in range(-1, COLS + 2):
        cx, cy = (col + 0.5 * (row % 2) + 0.5) / COLS, (row + 0.5) / ROWS
        u = (x - cx) * COLS / 0.47
        v = (y - cy) * ROWS / 0.74 + 0.08 * np.random.default_rng(row % ROWS * 7 + col % COLS).normal() * u
        # Broad at the shoulder and pointed below, folded along the middle.
        wide = np.sqrt(np.clip(1 - np.abs(v), 0, 1)) * (0.92 - 0.3 * v)
        inside = np.clip((wide - np.abs(u)) / 0.16, 0, 1)
        fold = 0.55 + 0.45 * np.minimum(np.abs(u) / np.maximum(wide, 0.05), 1)
        lift = inside * fold * (0.75 + 0.35 * v)
        height = np.maximum(height, lift)
height = cv2.GaussianBlur(height, (0, 0), 3, borderType=cv2.BORDER_REPLICATE)
grain = cv2.GaussianBlur(np.tile(rng.normal(size=(S, S)).astype(np.float32), (3, 3)), (0, 0), 2)[S:2 * S, S:2 * S]
gx = (np.roll(height, -2, 1) - np.roll(height, 2, 1)) * 9
gy = (np.roll(height, -2, 0) - np.roll(height, 2, 0)) * 9
near = cv2.GaussianBlur(np.tile(height, (3, 3)), (0, 0), 22)[S:2 * S, S:2 * S]
tone = 0.82 + 0.42 * gy + 0.16 * gx + 0.3 * (height - near) + 0.12 * grain
rgb = np.clip(tone, 0.25, 1.12)[..., None] * np.array([214, 204, 186], np.float32)
out = cv2.resize(np.clip(rgb, 0, 255).astype(np.uint8), (512, 512), interpolation=cv2.INTER_AREA)
cv2.imwrite(sys.argv[1], out[..., ::-1], [cv2.IMWRITE_WEBP_QUALITY, 88])
