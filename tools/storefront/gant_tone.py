"""Straighten the two Gant shop windows of A47967S for gant.mjs.

The pictures lie in one plane 0.2 m inside the wall, 200 pixels to the metre,
from x -2.3 to 2.3 and y 0.72 to 2.0 in the frame of each window. gant.mjs
looks up the colour of every point of the display in them.
Usage: gant_tone.py <south.png> <north.png>, both sharpened crops as below,
with the fitted frames of each case (tools/gant/frame.json).
"""
import json
import sys
from pathlib import Path

import cv2
import numpy as np

here = Path(__file__).resolve().parent
frames = json.loads((here / 'gant.json').read_text())


def project(f, u, v, w):
    p = np.array(f['turn']) @ (np.array([u, v, w]) - f['eye'])
    return f['focal'][0] * p[0] / -p[2] + f['centre'][0], f['focal'][1] * p[1] / p[2] + f['centre'][1]


for side, name in zip(('south', 'north'), sys.argv[1:]):
    f = frames[side]
    corners = [(-2.3, 2), (2.3, 2), (2.3, 0.72), (-2.3, 0.72)]
    # The crop starts at `origin` in the plate at 2560 wide, three times enlarged.
    src = [[(a - o) * 3 for a, o in zip(project(f, *c, -0.2), f['origin'])] for c in corners]
    to = np.float32([[0, 0], [920, 0], [920, 256], [0, 256]])
    m = cv2.getPerspectiveTransform(np.float32(src), to)
    flat = cv2.warpPerspective(cv2.imread(name), m, (920, 256), flags=cv2.INTER_AREA)
    cv2.imwrite(str(here / f'gant-{side}.png'), flat)
