"""Light and shade of the two carved panels over the Gant windows, for gant.mjs.

A47967S and A47968S were taken moments apart. Both are straightened onto the
wall, divided by its wide tone and averaged, which takes out most of the grain
and hardens what they share. Nothing is drawn or sharpened. 200 pixels to the
metre, from x -1.8 to 1.8 and y -0.1 to 1.6 over the foot of the panel.
Usage: carving_tone.py <A47967S.jpg, 2560 wide> <A47968S.jpg>
"""
import sys
from pathlib import Path

import cv2
import numpy as np

out = Path(__file__).resolve().parent.parent / 'storefront'
S, W, H = 200, 720, 340
# Where x -1.6 and 1.6 at y 0, then 1.6 and -1.6 at y 1.4, lie in A47967S. Found
# by laying the outlines of animals.mjs over the plate.
corners = {
    'leap': [[783.1, 983.5], [1113.7, 954.5], [1123.8, 761.4], [774.4, 804.2]],
    'ridge': [[292.2, 1016.0], [546.4, 996.7], [548.7, 826.5], [288.6, 856.2]],
}
first, second = (cv2.imread(p).astype(np.float32).mean(2) for p in sys.argv[1:3])
second = cv2.resize(second, (2560, 1900))


def level(plate, quad):
    to = np.float32([[(x + 1.8) * S, (1.6 - y) * S] for x, y in [(-1.6, 0), (1.6, 0), (1.6, 1.4), (-1.6, 1.4)]])
    flat = cv2.warpPerspective(
        plate, cv2.getPerspectiveTransform(np.float32(quad), to), (W, H), flags=cv2.INTER_CUBIC
    )
    flat = cv2.GaussianBlur(flat, (0, 0), 2.2)
    return flat / cv2.GaussianBlur(flat, (0, 0), 110)


for name, quad in corners.items():
    quad = np.array(quad)
    x0, y0 = quad.min(0).astype(int) - 60
    x1, y1 = quad.max(0).astype(int) + 60
    part = cv2.GaussianBlur(first[y0:y1, x0:x1], (0, 0), 1.5)
    soft = cv2.GaussianBlur(second, (0, 0), 1.5)
    x, y = cv2.minMaxLoc(cv2.matchTemplate(soft, part, cv2.TM_CCOEFF_NORMED))[3]
    fit = np.float32([[1, 0, x], [0, 1, y]])
    _, fit = cv2.findTransformECC(part, soft, fit, cv2.MOTION_AFFINE, (3, 200, 1e-6), None, 5)
    joined = first.copy()
    joined[y0:y1, x0:x1] = cv2.warpAffine(
        second, fit, (x1 - x0, y1 - y0), flags=cv2.INTER_CUBIC | cv2.WARP_INVERSE_MAP
    )
    tone = (level(first, quad) + level(joined, quad)) / 2
    grey = np.uint8(np.clip((tone - 0.6) * 400, 0, 255))
    cv2.imwrite(str(out / f'gant-{name}.png'), cv2.fastNlMeansDenoising(grey, None, 9, 7, 31))
