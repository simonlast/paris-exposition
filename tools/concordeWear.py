"""Read the wear of the Place de la Concorde off the air photograph of 24 May 1925.

A-144_0005 shows broad dark lanes where the traffic ran, and pale dust between
them. The photograph is laid flat on the kerbs of ISLANDS in parisCity.py, which
fit it to about 2 m. A wide median takes the cars and trams off. What is left is
written to the blue of public/city/ground.webp, which the street shader reads
(src/places/city/city.ts): 128 is the common tone of the street.

  python3 tools/concordeWear.py A-144_0005.jpg [preview.png]
"""
import sys
from pathlib import Path
import cv2
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
# Site metres to pixels of the photograph, 6748 across.
LAY = np.array([[11.068722, 6.227051, -2326.3755],
                [-3.7209817, 4.1677918, 5860.7694],
                [0.00026022829, -0.00055580111, 1.0]])
# The square, and the cell of the city's picture.
X, Z = (300, 720), (-440, -10)
CELL, X0, Z0 = 1.25, -1950, -1650
FINE = 4  # Samples to the cell.
# Shade that is not wear: the obelisk's shadow, the ring of piers and the trees by
# the river, as corners in site metres.
SHADED = [
    [(540, -246), (546, -236), (590, -262), (586, -272)],
    [(300, -200), (376, -200), (376, -100), (300, -100)],
    [(376, -124), (400, -124), (476, -98), (476, -60), (376, -60)],
    [(500, -88), (720, -22), (720, -10), (500, -10)],
]

photo = np.asarray(Image.open(sys.argv[1]).convert('L'))
i0, i1 = (round((v - X0) / CELL) for v in X)
j0, j1 = (round((v - Z0) / CELL) for v in Z)
w, d = (i1 - i0) * FINE, (j1 - j0) * FINE
to_site = np.array([[CELL / FINE, 0, X[0]], [0, CELL / FINE, Z[0]], [0, 0, 1]])
flat = cv2.warpPerspective(photo, LAY @ to_site, (w, d), flags=cv2.INTER_AREA | cv2.WARP_INVERSE_MAP)
kerb = np.asarray(Image.open(ROOT / 'public/city/kerbs.webp').convert('L').crop((i0, j0, i1, j1)).resize((w, d), Image.BICUBIC))
road = kerb > 136
mask = ~road
for corners in SHADED:
    p = ((np.array(corners, float) - [X[0], Z[0]]) * FINE / CELL).round().astype(np.int32)
    hole = np.zeros((d, w), np.uint8)
    cv2.fillPoly(hole, [p], 1)
    mask |= hole > 0
# Off the photograph, the river and the gardens past the terrace are no street.
street = np.zeros((d, w), np.uint8)
corners = [(388, -124), (388, -180), (412, -192), (424, -218), (438, -266), (471, -322), (489, -402), (610, -402), (700, -352), (604, -140), (584, -78), (480, -84)]
cv2.fillPoly(street, [((np.array(corners, float) - [X[0], Z[0]]) * FINE / CELL).round().astype(np.int32)], 1)
mask |= street == 0
# A median over about 6 m takes the cars off, twice, with the gaps filled from their edges.
tone = cv2.inpaint(flat, mask.astype(np.uint8), 3, cv2.INPAINT_TELEA)
tone = cv2.medianBlur(cv2.medianBlur(tone, 21), 15).astype('f4')
# The haze of the photograph grows towards one side: take the slope of the whole off.
gy, gx = np.mgrid[0:d, 0:w]
plane = np.column_stack((gx.ravel(), gy.ravel(), np.ones(w * d))).astype('f4')
seen = ~mask.ravel()
tone -= (plane @ np.linalg.lstsq(plane[seen], tone.ravel()[seen], rcond=None)[0]).reshape(d, w)
spread = np.subtract(*np.percentile(tone[~mask], (95, 5)))
# Unseen ground takes the common tone within some 6 m.
near = cv2.GaussianBlur((~mask).astype('f4'), (0, 0), 6)
tone = cv2.GaussianBlur(np.where(mask, 0, tone), (0, 0), 2.2) / np.maximum(cv2.GaussianBlur((~mask).astype('f4'), (0, 0), 2.2), 0.05)
wear = tone / spread * (near * 3).clip(0, 1)
# Fade to the common tone at the edge of the picture.
rim = np.minimum(np.minimum(gx, w - 1 - gx), np.minimum(gy, d - 1 - gy)) * CELL / FINE
wear *= (rim / 25).clip(0, 1)
small = cv2.resize((128 + 190 * wear).clip(0, 255), (i1 - i0, j1 - j0), interpolation=cv2.INTER_AREA)
path = ROOT / 'public/city/ground.webp'
picture = np.asarray(Image.open(path).convert('RGB')).copy()
picture[..., 2] = 128
picture[j0:j1, i0:i1, 2] = small
print('spread', spread)
if len(sys.argv) > 2:
    side = [flat, small.astype(np.uint8)]
    cv2.imwrite(sys.argv[2], np.hstack([cv2.resize(s, (w // 2, d // 2)) for s in side]))
else:
    Image.fromarray(picture).save(path, quality=88, method=6)
    print(path.name, path.stat().st_size)
