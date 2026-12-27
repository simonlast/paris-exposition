"""Leaded pictures in the west windows of the Yugoslav pavilion, copied from A45637.

  python3 tools/yugoslavia_glass.py PLATES    writes public/paintings/yougoslavie-glass.webp

PLATES holds the museum's 2000 px copy of A45637. Each of the five lights is laid flat from the
inner corners of its frame, north to south. Paint is held against the wall beside the windows, so
the shade of the plate drops out. A standard tree hides the foot of the fourth light, and
corners of the third and fifth: the leads of a neighbour are carried on there, which is inferred.
"""
import pathlib, sys
import cv2
import numpy as np

root = pathlib.Path(__file__).resolve().parent.parent
plate = cv2.imread(str(pathlib.Path(sys.argv[1]) / 'A45637.jpg'))
W, H = 256, 576
LIME = np.array([0.68, 0.77, 0.81])  # blue, green and red of the wall in yougoslavie.ts, linear


def linear(a):
    a = np.asarray(a, np.float32) / 255
    return np.where(a < 0.04045, a / 12.92, ((a + 0.055) / 1.055) ** 2.4)


# Upper left, upper right, lower right and lower left, read on enlargements of six times that
# start at this pixel of the plate.
lights = [
    ((410, 540), [(85, 125), (478, 150), (520, 1240), (135, 1235)]),
    ((410, 540), [(710, 185), (1075, 205), (1120, 1245), (760, 1245)]),
    ((600, 560), [(125, 125), (465, 145), (465, 1165), (122, 1155)]),
    ((600, 560), [(645, 175), (965, 195), (1000, 1185), (645, 1175)]),
    ((600, 560), [(1135, 225), (1410, 235), (1415, 1205), (1140, 1200)]),
]
flat = []
for (left, top), corners in lights:
    c = np.float32([(left + x / 6, top + y / 6) for x, y in corners])
    m = cv2.getPerspectiveTransform(c, np.float32([[0, 0], [W, 0], [W, H], [0, H]]))
    flat.append(cv2.warpPerspective(plate, m, (W, H), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE))
# A green flaw of the plate in the third light.
flaw = np.zeros((H, W), np.uint8)
cv2.ellipse(flaw, (168, 404), (34, 26), 0, 0, 360, 255, -1)
flat[2] = cv2.inpaint(flat[2], flaw, 5, cv2.INPAINT_TELEA)
quiet = [cv2.fastNlMeansDenoisingColored(a, None, 5, 16, 5, 17).astype(np.float32) for a in flat]


def carry(to, source, outline):
    """Close what a leaf hides, given as an outline in the flat light, with the neighbour's leads."""
    mask = np.zeros((H, W), np.float32)
    cv2.fillPoly(mask, [np.int32(outline)], 1.0)
    mask = cv2.GaussianBlur(mask, (0, 0), 5)[..., None]
    quiet[to] = quiet[to] * (1 - mask) + source * mask


foot = quiet[4].copy()
carry(4, quiet[2].copy(), [(-20, 400), (30, 440), (70, 490), (120, 540), (150, 600), (-20, 600)])
carry(2, foot, [(280, 445), (200, 485), (110, 535), (95, 600), (280, 600)])
carry(3, quiet[4].copy(), [(-20, 365), (100, 340), (180, 390), (280, 415), (280, 600), (-20, 600)])
# Leaves and the frame lie over the lowest hand's breadth of these three. The first shows its own.
for k in (2, 3, 4):
    carry(k, quiet[0].copy(), [(-20, 536), (280, 536), (280, 600), (-20, 600)])
wall = np.median(linear(plate[545:560, 420:640]).reshape(-1, 3), 0)
sheet = np.hstack(quiet)
veil = np.percentile(linear(sheet), 1, axis=(0, 1)) * 0.7  # haze of the lens over the darkest panes
paint = np.clip((linear(sheet) - veil) / (wall - veil) * LIME, 0.004, 0.8)
out = np.where(paint < 0.0031308, paint * 12.92, 1.055 * paint ** (1 / 2.4) - 0.055) * 255
cv2.imwrite(str(root / 'public/paintings/yougoslavie-glass.webp'), out.clip(0, 255).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 88])
print(wall, out.mean((0, 1)))
