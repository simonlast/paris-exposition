"""Supply the positive right-hand plate cropped to 665 by 814. No registration search."""

import json
from pathlib import Path
import subprocess
import sys

import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import gaussian_filter

im = Image.open(sys.argv[1]).convert("L")
if im.size != (665, 814):
    raise SystemExit("Use a 665 × 814 positive print")
a = 255.0 - np.asarray(im, float)[246:297, 90:573]
if np.median(a) >= 128:
    raise SystemExit("The fascia should be pale in the printed positive")
s = 8
mask = Image.new("L", (s * a.shape[1], s * a.shape[0]))
draw = ImageDraw.Draw(mask)
script = Path(__file__).with_suffix(".mjs")
for face in json.loads(subprocess.check_output(["node", script])):
    draw.polygon([((x - 90) * s, (y - 246) * s) for x, y in face], 255)
b = np.asarray(mask.resize(a.shape[::-1], Image.Resampling.BOX), float)
m = gaussian_filter(b, 0.58)
for name, region in [("RENÉ-HERBST", slice(0, 292)), ("DECORATION", slice(320, None))]:
    u, v = a[:, region], m[:, region]
    iou = ((u > 90) & (v > 90)).sum() / ((u > 90) | (v > 90)).sum()
    print(name, "correlation", round(np.corrcoef(u.flat, v.flat)[0, 1], 3), "IoU", round(iou, 3))
