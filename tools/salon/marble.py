"""The marble of the hearth in Ruhlmann's round salon, cut out of A47059S.

python3 tools/salon/marble.py <A47059S.jpg, 1520 x 2048, from the Musee Albert-Kahn>

Three pieces are set square at one pixel to a millimetre: the piece under the
painting, the piece over it below the picture light, and the right leg. The left
leg fills the row. The grain of the plate is taken out, its veins are kept.
Corners were read off enlargements, in pixels of the plate.
"""
import sys

import cv2
import numpy as np

plate = cv2.imread(sys.argv[1])


def square(corners, w, h):
    to = np.float32([(0, 0), (w, 0), (w, h), (0, h)])
    m = cv2.getPerspectiveTransform(np.float32(corners), to)
    return cv2.warpPerspective(plate, m, (w, h), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)


under = square([(410, 1282), (1053, 1290), (1053, 1332), (410, 1327)], 2048, 150)
over = square([(454, 445), (1182, 386), (1182, 439), (454, 492)], 2048, 150)
right = square([(1008, 1399), (1108, 1399), (1112, 1711), (1012, 1720)], 270, 985)
left = square([(365, 1373), (450, 1375), (470, 1590), (377, 1596)], 270, 640)
legs = cv2.rotate(np.vstack([right, left]), cv2.ROTATE_90_COUNTERCLOCKWISE)
legs = np.hstack([legs, legs[:, :423]])
o = np.vstack([under, over, legs])

o = cv2.fastNlMeansDenoisingColored(o, None, 9, 14, 5, 15).astype(np.float32) / 255
o += (o - cv2.GaussianBlur(o, (0, 0), 2.2)) * 0.5
high = np.percentile(o.reshape(-1, 3), 97, axis=0)
low = np.percentile(o.mean(2), 1) * 0.75
o = ((o - low) / (high - low) * np.float32([0.9, 0.93, 0.95])).clip(0.05, 1)

# Colour is coarser than tone on an autochrome.
o = cv2.cvtColor((o * 255).astype(np.uint8), cv2.COLOR_BGR2YCrCb).astype(np.float32)
for i in (1, 2):
    o[..., i] = 128 + (cv2.GaussianBlur(o[..., i], (0, 0), 16) - 128) * 0.8
o = cv2.cvtColor(o.clip(0, 255).astype(np.uint8), cv2.COLOR_YCrCb2BGR)
cv2.imwrite("public/paintings/salon-marble.webp", cv2.rotate(o, cv2.ROTATE_90_CLOCKWISE), [cv2.IMWRITE_WEBP_QUALITY, 88])
