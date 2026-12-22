"""Cut the fine lines into the panel over the bridge shops.

  python tools/sculpture/acropole_lines.py

A47195 is too grainy to show the narrow cuts: the ridges of the mountain, the
steps beside it, the rays behind it. Maciet 309-20-39 (Siegel's shop) shows them
all. acropole-lines.json holds their course, measured on that plate and given as
shares of the panel's width and height. Only the course is taken from it, because
the photograph may not be published. How deep they are is an estimate.

Works on the two pictures that acropole.py writes. Run it once after that tool:
a second run would cut twice as deep.
"""
import json
import cv2, numpy as np
from PIL import Image

AT = 'public/sculpture/acropole-'
WIDE = 2754  # mm
HALF, DEEP = 6.5, 2.6  # mm
n = np.asarray(Image.open(AT + 'normal.webp').convert('RGB')).astype(np.float32) / 127.5 - 1
tone = np.asarray(Image.open(AT + 'shade.webp').convert('L')).astype(np.float32)
R, C = tone.shape
mm = WIDE / C
lines = [np.array(l) * [C, R] for l in json.load(open('tools/sculpture/acropole-lines.json'))['lines']]

# Flaws of the plate: three black specks, and the blotches on the bare face of the mountain.
calm = cv2.medianBlur(tone.astype(np.uint8), 45).astype(np.float32)
speck = np.zeros((R, C), np.uint8)
for x, y in [(1112, 610), (1168, 495), (1365, 253)]:
    near = (slice(y - 28, y + 29), slice(x - 16, x + 17))
    speck[near] = tone[near] < 90
speck = cv2.GaussianBlur(cv2.dilate(speck, np.ones((13, 13))).astype(np.float32), (0, 0), 2)
tone = tone * (1 - speck) + calm * speck
face = np.zeros((R, C), np.uint8)
cv2.fillPoly(face, [np.int32(np.array([[0.503, 0.185], [0.607, 0.47], [0.585, 0.46], [0.5, 0.53], [0.43, 0.545], [0.445, 0.4], [0.463, 0.3]]) * [C, R])], 1)
face = cv2.GaussianBlur(face.astype(np.float32), (0, 0), 9)
soft = cv2.GaussianBlur(cv2.medianBlur(tone.astype(np.uint8), 31).astype(np.float32), (0, 0), 9)
tone += (soft + (tone - soft) * 0.2 - tone) * face
n[..., :2] *= 1 - 0.75 * face[..., None]

# A cut with sloping sides and a round floor, tapering out at both ends.
big = 4
ink = np.zeros((R * big, C * big), np.uint8)
for l in lines:
    cv2.polylines(ink, [np.int32(l * big * 16)], False, 255, 1, cv2.LINE_8, 4)
away = cv2.distanceTransform(255 - ink, cv2.DIST_L2, 5) / big * mm
cut = -DEEP * np.clip(1 - (away / HALF) ** 2, 0, 1) ** 2
cut = cv2.resize(cv2.GaussianBlur(cut, (0, 0), big * 0.6), (C, R), interpolation=cv2.INTER_AREA)
gy, gx = np.gradient(cut, mm)
z = np.maximum(n[..., 2], 0.2)
n = np.dstack([n[..., 0] / z - gx, n[..., 1] / z + gy, np.ones_like(z)])
n /= np.linalg.norm(n, axis=2, keepdims=True)
# The floor of a narrow cut sees less of the sky.
tone *= 1 + 0.16 * cut / DEEP
Image.fromarray(np.round((n * 0.5 + 0.5) * 255).astype(np.uint8)).save(AT + 'normal.webp', quality=92, method=6)
Image.fromarray(np.round(tone.clip(0, 255)).astype(np.uint8)).convert('RGB').save(AT + 'shade.webp', quality=92, method=6)
print(len(lines), 'cuts')
