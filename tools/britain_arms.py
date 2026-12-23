"""Carves the arms of Elizabeth I over the gallery door of the British pavilion
out of Kahn plate A47908 at 2000 pixels, for public/sculpture.

    python tools/britain_arms.py <A47908.jpg, 1520 by 2048 pixels> out/arms.npz
    python tools/sculpture/panel.py out/arms.npz public/sculpture/elizabeth-arms \
        --faces 60000 --far 4000 --back 0.006 --whole --map 2048 --fine

The carving, by Laurence Turner, covers 397 by 250 pixels of the plate. Every
outline is the plate's own: gilt against dark ground. A body rounds up from its
outline like a swollen skin, the lit and dark strokes of the plate cut the hair,
feathers and claws into it, and the shield, garter, crown and scrolls lie in
layers as the plate shows them overlap. The height of the layers is inferred.
"""
import sys

import cv2
import numpy as np
from scipy import ndimage, sparse
from scipy.sparse.linalg import spsolve

plate = cv2.imread(sys.argv[1])
if plate.shape[:2] != (2048, 1520):
    sys.exit("Expected the 1520 by 2048 pixel plate")
# The grain of the autochrome would come out as pock marks.
sharp = plate
plate = cv2.fastNlMeansDenoisingColored(plate, None, 7, 9, 5, 15)
# Outer edge of the gilt cable moulding, clockwise from the top left.
corners = np.float32([[439.3, 332], [832.6, 288.8], [830.4, 537.6], [440, 569.3]])
w, h = 1608, 1116  # 0.83 mm a cell
flat = np.float32([[0, 0], [w, 0], [w, h], [0, h]])
turn = cv2.getPerspectiveTransform(corners, flat)
picture = cv2.warpPerspective(plate, turn, (w, h), flags=cv2.INTER_CUBIC)
picture = cv2.bilateralFilter(picture, 13, 30, 5)
lab = cv2.cvtColor(picture, cv2.COLOR_BGR2LAB).astype(np.float32)
light = lab[..., 0]
blur = lambda a, s: cv2.GaussianBlur(a.astype(np.float32), (0, 0), s)
Y, X = np.mgrid[:h, :w].astype(np.float32)


def shape(*points):
    m = np.zeros((h, w), np.uint8)
    cv2.fillPoly(m, [np.int32(np.array(points) * 16)], 1, cv2.LINE_8, 4)
    return m > 0


def swell(mask, most):
    """Height of a skin blown up over its outline, levelled off towards `most` (mm)."""
    half = cv2.resize(np.uint8(mask), (w // 2, h // 2), interpolation=cv2.INTER_AREA) > 0
    half[[0, -1]] = half[:, [0, -1]] = False
    n = int(half.sum())
    at = np.full(half.shape, -1)
    at[half] = np.arange(n)
    r, c = np.nonzero(half)
    rows, cols = [np.arange(n)], [np.arange(n)]
    data = [np.full(n, 4.0)]
    for dr, dc in ((0, 1), (0, -1), (1, 0), (-1, 0)):
        k = at[r + dr, c + dc]
        rows.append(np.nonzero(k >= 0)[0]), cols.append(k[k >= 0]), data.append(np.full((k >= 0).sum(), -1.0))
    a = sparse.csc_matrix((np.concatenate(data), (np.concatenate(rows), np.concatenate(cols))), (n, n))
    u = np.zeros(half.shape, np.float32)
    u[half] = np.sqrt(np.maximum(spsolve(a, np.full(n, 2.0)), 0)) * 2 * 1340 / w
    u = cv2.resize(u, (w, h), interpolation=cv2.INTER_CUBIC) * mask
    return most * np.tanh(u / most)


# What is gilt or pale: brighter than the ground about it.
bright = light - np.minimum(blur(light, 60), 95)
gilt = (light > 92) | ((light > 78) & (bright > 8))
gilt = ndimage.binary_opening(gilt, iterations=2)
gilt = ndimage.binary_closing(gilt, iterations=3)
labels, count = ndimage.label(gilt)
size = np.bincount(labels.ravel())
gilt &= size[labels] > 500
gilt = blur(gilt, 2.2) > 0.5

inside = (X > 72) & (X < 1528) & (Y > 74) & (Y < 1030)
# The lion's crown and the dragon's ears reach over the frame.
over_top = (Y > 22) & (Y < 80) & (((X > 250) & (X < 365)) | ((X > 1175) & (X < 1285)))
crown = shape((612, 335), (598, 240), (625, 170), (690, 100), (770, 80), (760, 20), (830, 20), (830, 80), (900, 95), (965, 160), (1005, 225), (985, 300), (975, 345), (900, 322), (800, 312), (700, 322))
shield = shape((630, 330), (715, 318), (800, 312), (890, 318), (962, 330), (965, 600), (940, 690), (880, 755), (798, 806), (715, 755), (655, 690), (632, 600))
oval = lambda cx, cy, a, b: ((X - cx) / a) ** 2 + ((Y - cy) / b) ** 2 < 1
strap = oval(798, 560, 284, 322) & ~oval(798, 562, 213, 262) & (Y > 330)
buckle = shape((588, 745), (640, 735), (700, 790), (800, 835), (905, 868), (850, 925), (760, 900), (640, 850), (590, 805))
pendant = shape((752, 905), (838, 905), (838, 1000), (795, 1050), (752, 1000))
scrolls = shape((412, 876), (590, 880), (606, 862), (745, 893), (752, 985), (680, 992), (600, 985), (505, 995), (425, 985)) | shape(
    (850, 900), (985, 884), (1000, 862), (1040, 880), (1198, 876), (1208, 985), (1100, 995), (930, 992), (860, 985)
)
mid = crown | shield | strap | buckle | pendant | scrolls
mane = shape((262, 120), (372, 108), (400, 190), (438, 235), (442, 300), (420, 345), (340, 335), (300, 300), (290, 215), (252, 172))
feet = shape((180, 690), (330, 690), (300, 790), (375, 825), (382, 925), (330, 962), (225, 930), (180, 810)) | shape(
    (1240, 690), (1405, 690), (1405, 820), (1330, 955), (1215, 940), (1212, 835), (1300, 800)
)
# Below the knees only the feet are gilt. The rest is the lit tips of the grass.
beast = ((gilt & (inside | over_top)) | mane) & ~mid & ((Y < 800) | feet | (X < 186) & (Y < 940))
beast &= ~shape((318, 772), (452, 772), (452, 830), (388, 830), (330, 815))
gilt = gilt & (beast | mid | (Y < 800) | ~inside)
# Letters, lilies and roses stay low; the lion and the dragon stand out.
low = shape((440, 92), (572, 92), (572, 258), (440, 258)) | shape((1018, 90), (1112, 90), (1150, 250), (1030, 260))
low |= shape((78, 700), (186, 700), (186, 940), (78, 940)) | shape((1318, 85), (1445, 85), (1400, 215), (1318, 200))
rose = [(178, 160, 72), (1458, 832, 72)]
for x, y, r in rose:
    low |= oval(x, y, r, r)

fine = np.clip(light - blur(light, 7), -28, 28) / 28
broad = np.clip(blur(light, 3) - blur(light, 24), -30, 30) / 30
height = np.zeros((h, w), np.float32)
body = swell(ndimage.binary_fill_holes(beast & ~low) & (beast | (light > 74)), 34)
height = np.maximum(height, body * (1 + 0.2 * broad) + (body > 0) * (4 + 2.0 * fine))
flower = swell(beast & low, 9)
height = np.maximum(height, flower + (flower > 0) * (3 + 1.2 * fine))
for x, y, r in rose:
    d = np.hypot(X - x, Y - y) / r
    height = np.where(d < 1, 3 + 8 * np.sqrt(np.maximum(1 - d**2, 0)) + 2.4 * broad + 1.4 * fine, height)
# Grass: low blades, cut from the plate's own strokes.
grass = inside & (Y > 730) & (lab[..., 2] > 131) & ~gilt & ~mid
soft = blur(grass, 6)
height = np.maximum(height, soft * (4 + 3 * fine + 2 * broad))


def layer(mask, base, dome, raised, edge=2.0):
    """A plate over what lies behind it, its gilt charges standing on it."""
    global height
    m = np.clip(blur(mask, edge) * 1.6 - 0.3, 0, 1)
    top = swell(mask, dome) if dome else 0
    z = base + top + raised * blur(gilt & mask, 1.6) + 1.3 * fine + 0.12 * raised * broad
    height = height * (1 - m) + z * m


layer(strap, 14, 3, 2.4)
layer(shield, 10, 9, 3.2)
layer(crown & (gilt | (Y > 262)), 15, 13, 3.0)
layer(crown & ~gilt & (Y <= 262) & (Y > 90), 8, 6, 0)
layer(scrolls, 7, 4, 2.0)
layer(buckle, 17, 3, 2.4)
layer(pendant & gilt, 12, 8, 2)

# Frame: a hollow gilt moulding inside, a twisted cable outside.
d = np.minimum(np.minimum(X, w - 1 - X), np.minimum(Y, h - 1 - Y)) * 1340 / w
profile = np.interp(d, [0, 2, 9, 17, 20, 24, 34, 42, 50, 56, 59, 60.5], [6, 13, 21, 13, 17, 24, 27, 22, 14, 11, 9, 0])
cable = np.clip(1 - np.abs(d - 9) / 10, 0, 1)
frame = d < 60.5
over = frame & ~((gilt & crown & (Y < 80)) | (gilt & over_top))
height = np.where(over, profile + cable * (7 * broad + 2 * fine) + (1 - cable) * 0.8 * fine, np.maximum(height, np.where(frame, profile, 0)))

height = blur(np.maximum(height, 0), 1.1)
# The shade of the plate is now in the shape. Lift it from the paint, but keep the colours.
# They come from the plate before its grain was taken out, which still has the motto.
paint = cv2.warpPerspective(sharp, turn, (w, h), flags=cv2.INTER_CUBIC)
paint = cv2.cvtColor(cv2.bilateralFilter(paint, 9, 26, 4), cv2.COLOR_BGR2LAB).astype(np.float32)
tone = blur(paint[..., 0], 9)
paint[..., 0] = np.clip(1.12 * (paint[..., 0] + 0.35 * (np.where(gilt, 165, tone) - tone)), 0, 255)
# The starch grains are coloured, so the hue is read a little wider than the light.
paint[..., 1:] = 128 + 1.4 * (blur(paint[..., 1:], 4.5) - 128)
colour = cv2.cvtColor(np.uint8(np.clip(paint, 0, 255)), cv2.COLOR_LAB2BGR)
np.savez_compressed(sys.argv[2], h=height / 1000, metres=1.34, colour=colour)
gy, gx = np.gradient(height, 1340 / w)
n = np.dstack([-gx, gy, np.ones_like(gx)])
n /= np.linalg.norm(n, axis=2, keepdims=True)
lamp = np.array([-0.6, 0.55, 0.58])
cv2.imwrite(sys.argv[2].replace(".npz", "-check.png"), np.uint8(np.clip(n @ lamp, 0, 1) * 235 + 15))
print("deepest", height.max().round(1), "mm")
