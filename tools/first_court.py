"""Lift the painted panel beside the door of the first eastern court off A46158S.

python tools/first_court.py PLATES writes public/paintings/first-court.webp. PLATES
holds the museum's scan of A46158S at 2000 x 1484. The panel is only 107 pixels wide
there. Its grain is calmed and its light set by the white wall beside it; nothing is
drawn in or sharpened. Needs numpy and opencv.
"""
import sys
from pathlib import Path

import cv2
import numpy as np

out = Path(__file__).resolve().parent.parent / 'public/paintings'
W, H = 440, 880
wall = np.float32([.76, .86, .92])  # the plaster of the front, linear, blue first


def linear(a):
    a = a.astype('f4') / 255
    return np.where(a < .04045, a / 12.92, ((a + .055) / 1.055) ** 2.4).astype('f4')


def screen(a):
    a = np.clip(a, 0, 1)
    return np.where(a < .0031308, a * 12.92, 1.055 * a ** (1 / 2.4) - .055)


plate = cv2.imread(str(Path(sys.argv[1]) / 'A46158S.jpg'))
white = np.median(linear(plate[800:1020, 955:1010]).reshape(-1, 3), 0)
calm = cv2.fastNlMeansDenoisingColored(plate[740:1060, 760:950], None, 4, 16, 3, 13)
corners = np.float32([(804.5, 777), (908.5, 787), (905.5, 1032), (804, 1029)]) - np.float32((760, 740))
M = cv2.getPerspectiveTransform(corners, np.float32([[0, 0], [W, 0], [W, H], [0, H]]))
panel = cv2.warpPerspective(calm, M, (W, H), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
paint = linear(panel) / white * wall * .74  # the scene lights it more brightly than its plate
cv2.imwrite(str(out / 'first-court.webp'), (screen(paint) * 255 + .5).astype('u1'), [cv2.IMWRITE_WEBP_QUALITY, 90])
