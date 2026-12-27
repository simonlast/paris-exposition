"""Painted tiles of the bench behind the Spanish pavilion and the mosaic of its blind doors, copied from A45637.

  python3 tools/spain_bench.py PLATES    writes public/paintings/spain-{bench,door}.webp

PLATES holds the museum's 2000 px copy of A45637. The back, the inner side of an arm and
one length of the narrow strip are laid flat from their own corners. The near arm hides
the lower left of the back. The design is the same on both sides of its middle, so that
part is the mirror image of the lower right. src/places/outer/espagneGarden.ts has the
places of the three pieces in the picture. The mosaic is laid flat by the camera of the
photograph (src/places/outer/survey.ts). Pale reflections lie on its left border,
so the clear right one stands for both. Its foot, below the gable of shells, is hidden by a hedge.
"""
import pathlib, sys
import cv2
import numpy as np

root = pathlib.Path(__file__).resolve().parent.parent
plate = cv2.imread(str(pathlib.Path(sys.argv[1]) / 'A45637.jpg'))


def flat(corners, w, h):
    """Corners as read on an enlargement of the bench, 2.5 times, from (1080, 830)."""
    c = np.float32([(1080 + x / 2.5, 830 + y / 2.5) for x, y in corners])
    m = cv2.getPerspectiveTransform(c, np.float32([[0, 0], [w, 0], [w, h], [0, h]]))
    return cv2.warpPerspective(plate, m, (w, h), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)


def quiet(a):
    return cv2.fastNlMeansDenoisingColored(a, None, 4, 14, 5, 15)


def glaze(a, dark=(0.115, 0.05, 0.036), straw=(0.27, 0.49, 0.55)):
    """Take off the veil of the shade: the deepest blue and the clean straw ground of every
    piece come out alike. Slow changes of light across a piece go with it. Blue first."""
    v = np.where(a / 255 < 0.04045, a / 255 / 12.92, ((a / 255 + 0.055) / 1.055) ** 2.4)
    h, w = a.shape[:2]
    out = np.empty_like(v)
    broad = max(w, h) * 0.45
    for i in range(3):
        low, high = np.percentile(v[..., i], (3, 93))
        level = cv2.GaussianBlur(v[..., i], (0, 0), broad)
        t = v[..., i] * level.mean() / level
        out[..., i] = dark[i] + (t - low) / (high - low) * (straw[i] - dark[i])
    out = np.clip(out, 0.012, 0.8)
    return 255 * np.where(out < 0.0031308, out * 12.92, 1.055 * out ** (1 / 2.4) - 0.055)


# The back, 1.58 by 0.9 m.
W, H = 768, 437
back = quiet(flat([(280, 190), (1199, 135), (1201, 1060), (280, 1378)], W, H)).astype(np.float32)
x, y = np.meshgrid(np.arange(W), np.arange(H))
# Two flaws of the plate.
flaws = np.zeros((H, W), np.uint8)
for at in ((547, 67), (336, 102)):
    cv2.circle(flaws, at, 8, 255, -1)
back = cv2.inpaint(back.astype(np.uint8), flaws, 4, cv2.INPAINT_TELEA).astype(np.float32)
# Inferred, 14 cm of the width: behind the arm's end neither side shows the foot of the middle.
# The small curl is closed with its own other half, and between the two is the plain ground.
END, EYE = 456, 458
right = back.copy()
for c in range(384, END):
    right[:, c] = back[:, min(2 * EYE - c, W - 1)]
ground = back[218:234, 552:590].mean((0, 1))
bare = np.clip((424 - x) / 7 + 0.5, 0, 1)[..., None] * (x >= 384)[..., None]
right = right * (1 - bare) + ground * bare
# The stem ends in the same bud as on the arm, where its foot is seen: the bud from above, turned over.
bud = cv2.resize(back[4:60, 366:410][::-1], (56, 74), interpolation=cv2.INTER_CUBIC)
u, v = np.meshgrid(np.linspace(-1, 1, 56), np.linspace(-1, 1, 74))
round_ = np.clip((1 - np.hypot(u / 0.66, v)) * 6, 0, 1)[..., None]
foot = int(0.625 * H)
spot = right[foot:foot + 74, 388 - 28:388 + 28]
spot[:] = spot * (1 - round_) + bud * round_
top = np.clip((y - 0.60 * H) / 22, 0, 1)[..., None] * (x >= 384)[..., None] * (x < END)[..., None]
back = back * (1 - top) + right * top
# What the arm and its shrub cover, read on the flat picture, with a soft edge.
line = np.interp(x[0], (0, 330, 383, 384, W), (0.415 * H, 0.60 * H, 0.61 * H, 2 * H, 2 * H))
line = np.minimum(line, np.where(x[0] < 384, np.interp(x[0], (0, 100, 200, 300, 384), (0.45 * H, 0.485 * H, 0.52 * H, 0.565 * H, 0.60 * H)), 2 * H))
hides = np.clip((y - line) / 5 + 0.5, 0, 1)[..., None]
back = back * (1 - hides) + back[:, ::-1] * hides
arm = quiet(flat([(1209, 601), (1664, 640), (1662, 1134), (1209, 1058)], 240, 230)).astype(np.float32)
strip = quiet(flat([(76, 384), (180, 382), (179, 583), (74, 581)], 78, 120)).astype(np.float32)
sheet = np.zeros((448, 1024, 3), np.float32) + (134, 74, 58)
sheet[:H, :W] = glaze(back)
sheet[:230, 776:1016] = glaze(arm)
sheet[240:360, 776:854] = glaze(strip)
cv2.imwrite(str(root / 'public/paintings/spain-bench.webp'), np.clip(sheet, 0, 255).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 90])

# The mosaic, 1.24 m wide from 1.4 to 3.8 m, 400 pixels to the metre. Its buds stand either side
# of 221 in the plate.
w, h = 496, 960
m = cv2.getPerspectiveTransform(
    np.float32([(1107.1, 253.7), (1345.6, 198.0), (1340.1, 877.7), (1104.8, 870.3)]),
    np.float32([[27, 0], [507, 0], [507, 1040], [27, 1040]]))
door = quiet(cv2.warpPerspective(plate, m, (w, h), flags=cv2.INTER_CUBIC)).astype(np.float32)
dark = np.array([np.median(door[600:850, 400:450, i]) for i in range(3)])
u, v = np.arange(w), np.arange(h)
# The jamb hides a hand's breadth at the right. The plain border there is drawn out to the edge
# of the opening, then turned over for the left, where pale reflections lie on it.
arch = 192 * np.sqrt(np.clip(1 - ((200 - v) / 180) ** 2, 0, 1))
edge = 248 + np.where(v < 200, arch, np.where(v < 372, 192, np.where(v < 498, 216, 240)))
grey = cv2.GaussianBlur(door.max(2), (0, 0), 2)
seen = np.array([248 + (np.argmax(row[248:] > 80) or 200) for row in grey]) - 6
seen[840:] = seen[839]
seen = np.minimum(seen, edge)
flat_door = door.copy()
for r in v:
    inner = 248 + 0.62 * (edge[r] - 248)
    if seen[r] < inner:
        inner = 248
    at = np.interp(u, (0, inner, edge[r] + 4, w), (0, inner, seen[r], seen[r]))
    row = np.stack([np.interp(at, u, door[r, :, i]) for i in range(3)], 1)
    left = np.clip((w - inner - u) / 6 + 0.5, 0, 1)[:, None]
    flat_door[r] = row * (1 - left) + row[::-1] * left
door = flat_door
v = v[:, None]
# The gable of shells is built, so the picture is dark behind it.
v = np.arange(h)[:, None]
under = np.clip((v - 862 - np.minimum(np.abs(u[None] - 248), 150) * 0.32 - 30 * (np.abs(u[None] - 248) > 150)) / 4, 0, 1)[..., None]
door = door * (1 - under) + dark * under
light = np.where(door / 255 < 0.04045, door / 255 / 12.92, ((door / 255 + 0.055) / 1.055) ** 2.4)
for i, (low, high) in enumerate(((0.0145, 0.105), (0.0135, 0.105), (0.0125, 0.10))):
    a, b = np.percentile(light[150:850, 150:406, i], (8, 97))
    light[..., i] = np.clip(low + (light[..., i] - a) / (b - a) * (high - low), 0.006, 0.4)
# The outline of the opening from 1.42 m up fills the picture.
door = (255 * (1.055 * light ** (1 / 2.4) - 0.055))[32:952, 8:488]
cv2.imwrite(str(root / 'public/paintings/spain-door.webp'), np.clip(door, 0, 255).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 88])
