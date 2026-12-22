"""Painted disc of the fire screen in Ruhlmann's boudoir, from A46733S.

The disc stood almost square to the camera, so its rim is a circle on the plate
to within two pixels. The plate's coloured grain is averaged away, colour more
than brightness. The painting stands in the shade of the room, so it is
brightened as a whole. Nothing is added. Writes public/paintings/boudoir-screen.webp.

    python3 tools/boudoir_screen.py scan.jpg
"""
import sys

import cv2
import numpy as np

# Middle and radius of the painted field inside the dark rim, in scan pixels.
x, y, r = 1091, 1580, 167
scan = cv2.imread(sys.argv[1])
assert scan.shape[:2] == (2048, 1520), scan.shape
part = scan[y - r - 12 : y + r + 12, x - r - 12 : x + r + 12]
lab = cv2.cvtColor(part, cv2.COLOR_BGR2LAB)
light = cv2.fastNlMeansDenoising(lab[..., 0], None, 9, 5, 21)
light = cv2.addWeighted(light, 0.8, lab[..., 0], 0.2, 0)
colour = [cv2.GaussianBlur(cv2.medianBlur(lab[..., k], 5), (0, 0), 3) for k in (1, 2)]
clean = cv2.cvtColor(cv2.merge([light, *colour]), cv2.COLOR_LAB2BGR)
size = 768
scale = 2 * r / size
grid = (np.arange(size) + 0.5) * scale + 12 - 0.5
gx, gy = np.meshgrid(grid, grid)
face = cv2.remap(clean, gx.astype('f4'), gy.astype('f4'), cv2.INTER_LANCZOS4).astype(float)
face = np.clip(255 * (face / 255 * 1.3) ** 0.95, 0, 255)
cv2.imwrite('public/paintings/boudoir-screen.webp', face.astype('u1'), [cv2.IMWRITE_WEBP_QUALITY, 88])
print('mean', ''.join('%02x' % int(c) for c in face.mean((0, 1))[::-1]))
