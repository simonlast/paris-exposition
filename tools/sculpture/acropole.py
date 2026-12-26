"""Set the solved A47195 carving into the bridge shops' shared grid.

  python acropole.py relief.npz mask.png fill.f32

relief.npz, its -flat.png and mask.png come from relief.py. fill.f32 holds the earlier traced
heights in millimetres on the same grid, for the strip behind the lamp hood
that no photograph shows. Writes src/places/bridge/shops/acropoleCast.ts, one byte per grid point,
and public/sculpture/acropole-normal.webp and -shade.webp for finer tool marks.
The shade is the photograph's own local tone: creases, chips and stains.
"""
import base64, sys
import cv2, numpy as np
from PIL import Image

NX, NY, WIDE = 360, 226, 2.754
# Projection between the 5th and 95th percentiles. One square view cannot measure
# it; this gives the broad shading the plate shows, deeper looks like caves.
DEPTH = 0.027
d = np.load(sys.argv[1])
h, n = d['h'].astype(np.float32), d['n']
fill = np.fromfile(sys.argv[3], '<f4').reshape(NY + 1, NX + 1) / 1000
R, C = h.shape
mask = cv2.resize(cv2.imread(sys.argv[2], 0), (C, R)).astype(np.float32) / 255
seen = mask > 0.99
lo, hi = np.percentile(h[seen], [5, 95])
steeper = DEPTH / (hi - lo)
h = (h - lo) * steeper
lo, hi = np.percentile(h[seen], [0.3, 99.7])
h = np.clip(h, lo, hi) - lo
w = cv2.GaussianBlur(cv2.erode(mask, np.ones((37, 37))), (0, 0), 10)
back = cv2.GaussianBlur(cv2.resize(fill, (C, R), interpolation=cv2.INTER_CUBIC), (0, 0), 3)
h = h * w + back * (1 - w)
cell = WIDE / C
gy, gx = np.gradient(h, cell)
# Seen parts keep the estimated normals, which are sharper than the grid's.
z = np.maximum(n[..., 2], 0.2)
own = np.dstack([-gx, gy])
n = np.dstack([own * (1 - w[..., None]) + n[..., :2] / z[..., None] * w[..., None] * min(steeper, 1), np.ones_like(h)])
n /= np.linalg.norm(n, axis=2, keepdims=True)
Image.fromarray(np.round((n * 0.5 + 0.5) * 255).astype(np.uint8)).save('public/sculpture/acropole-normal.webp', quality=92, method=6)
flat = (cv2.imread(sys.argv[1].replace('.npz', '-flat.png'), 0) / 255).astype(np.float32) ** 2.2
broad = cv2.GaussianBlur(flat * mask, (0, 0), 75) / np.maximum(cv2.GaussianBlur(mask, (0, 0), 75), 0.05)
tone = np.clip(flat / np.maximum(broad, 0.01), 0, 1.25) * w + 1 - w
Image.fromarray(np.round(tone / 1.25 * 255).astype(np.uint8)).convert('RGB').save('public/sculpture/acropole-shade.webp', quality=92, method=6)
grid = cv2.resize(cv2.GaussianBlur(h, (0, 0), 1), (NX + 1, NY + 1), interpolation=cv2.INTER_AREA)
unit = float(grid.max()) / 255
text = base64.b64encode(np.round(grid / unit).clip(0, 255).astype(np.uint8).tobytes()).decode()
open('src/places/bridge/shops/acropoleCast.ts', 'w').write(
    '// Heights of the cast over the bridge shops, solved from A47195 by\n'
    '// tools/sculpture/acropole.py. One byte per point of a 361 by 227 grid.\n'
    f'export const acropoleUnit = {unit * 1000:.5f} // millimetres\n'
    f"export const acropoleHeights =\n  '{text}'\n")
print('steeper', round(float(steeper), 2), 'deepest', round(h.max(), 3), 'module KB', len(text) // 1024)
