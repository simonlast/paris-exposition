"""The middle panel on the opening of A46160, at its own scale to the last figure; only bare ground is stretched beyond.

python tools/bernard/middle.py, in the folder with mid.npz and mid-flat.png from tools/sculpture/relief.py.
Writes mid-panel.npz for tools/sculpture/panel.py and mid-tone.png."""

import cv2
import numpy as np
from finish import finish

d = np.load('mid.npz')
h, n = d['h'], d['n']
flat = cv2.imread('mid-flat.png')
S = 1.62
W, H = round(1344 * S), round(588 * S)
px = np.arange(W) / S
# photograph column for each column of the panel
u = ((px + 65) / 1.42 - 43) * 2.4
end = 2098
at = (end / 2.4 + 43) * 1.42 - 65
u = np.where(px > at, end + (px - at) / (1344 - at) * (2136 - end), u)
u = np.maximum(u, 44)
v = ((np.arange(H) / S + 68) / 1.38 - 54) * 2.367
v = np.clip(v, 14, 1e9)
base = 940
v = np.minimum(v, base)
U, V = np.meshgrid(u.astype('f4'), v.astype('f4'))
r = lambda a: cv2.remap(a, U, V, cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
h, n, flat = r(h), r(n), r(flat)

X, Y = np.meshgrid(np.arange(W) / S, np.arange(H) / S)
blank = (X > 1240) | (X < 27) | (Y < 17)
lv = float(np.median(h[int(25 * S) : int(60 * S), int(1160 * S) : int(1235 * S)]))
finish(h, n, flat, blank, (40, 150, 1880, 1990), lv, W, H, 'mid', 4.8)
