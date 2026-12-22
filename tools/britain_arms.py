"""Straightens the carved arms of Elizabeth I over the gallery door of the
British pavilion out of Kahn plate A47908, for public/paintings.

    python3 tools/britain_arms.py <A47908.jpg, 593 by 800 pixels>

The carving, by Laurence Turner, covers 155 by 95 pixels of the plate. Nothing
is redrawn: the picture is laid flat, drawn larger and lightly sharpened.
"""
import sys
from pathlib import Path

import cv2
import numpy as np

plate = cv2.imread(sys.argv[1])
if plate.shape[:2] != (800, 593):
    sys.exit("Expected the 593 by 800 pixel plate")
# Outer edge of the gilt cable moulding, clockwise from the top left.
corners = np.float32([[171.9, 129.4], [325.6, 112.5], [325.6, 209.4], [172.5, 223.1]])
w, h = 960, 640
flat = np.float32([[0, 0], [w, 0], [w, h], [0, h]])
picture = cv2.warpPerspective(
    plate, cv2.getPerspectiveTransform(corners, flat), (w, h), flags=cv2.INTER_CUBIC
)
# The grain of the autochrome is finer than the carving.
picture = cv2.bilateralFilter(picture, 11, 26, 5)
soft = cv2.GaussianBlur(picture, (0, 0), 5)
picture = np.clip(picture + 0.55 * (picture.astype(float) - soft), 0, 255)
out = Path(__file__).parent.parent / "public/paintings/elizabeth-arms.webp"
cv2.imwrite(str(out), picture.astype("uint8"), [cv2.IMWRITE_WEBP_QUALITY, 88])
print(out, picture.mean(axis=(0, 1))[::-1].round())
