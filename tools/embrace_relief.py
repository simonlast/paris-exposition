"""Low relief over the garden door of the Hôtel du Collectionneur.

Usage: python tools/embrace_relief.py panel.npy [preview.png]

The input is the panel averaged from A47058S and A47057S after both are squared
up, brightness divided by its local mean, 450 by 705 pixels for 1.5 by 2.35 m
from y 2.4. The relief is too shallow and pale in both plates to be carved
again without inventing it, so the scene keeps the plates' own shading, cleaned
of grain, on a wall that fades to plain. The child on the fountain hides the
right edge in both, so that strip stays plain. Writes src/places/south/embrace.json."""
import base64, json, sys
import cv2
import numpy as np

W, H = 450, 705
v = np.load(sys.argv[1]).astype(np.float32)
X, Y = np.meshgrid(np.arange(W) * 1.5, np.arange(H) * 1.5)
v = v - (cv2.GaussianBlur(v, (0, 0), 45) - 1)
clean = cv2.fastNlMeansDenoising(np.uint8(np.clip(128 + (v - 1) * 500, 0, 255)), None, 8, 7, 31)
clean = 1 + (np.float32(clean) - 128) / 500
clean = clean + 0.5 * (clean - cv2.GaussianBlur(clean, (0, 0), 3))
fade = np.clip((575 - X) / 30, 0, 1) * np.clip(X / 90, 0, 1) * np.clip((938 - Y) / 14, 0, 1) * np.clip((Y - 90) / 90, 0, 1)
out = 1 + 1.35 * (clean - 1) * fade
# Panel x -0.75 to 0.55 and y 2.64 to 4.6 m, in steps of 10 mm.
part = out[int((4.75 - 4.6) * 300) : int((4.75 - 2.64) * 300), : int(1.3 * 300)]
small = cv2.resize(part, (131, 197), interpolation=cv2.INTER_AREA)
if len(sys.argv) > 2:
    big = cv2.resize(small, None, fx=4, fy=4, interpolation=cv2.INTER_LINEAR)
    cv2.imwrite(sys.argv[2], np.uint8(np.clip(200 * big, 0, 255)))
data = np.uint8(np.clip(np.round(200 * small), 0, 255))
with open('src/places/south/embrace.json', 'w') as f:
    json.dump({'columns': 131, 'rows': 197, 'shades': base64.b64encode(data.tobytes()).decode()}, f)
print(small.min(), small.max())
