"""Make public/paintings/provence-contes.webp, every picture of the Provence pavilion.

python3 tools/provence_pictures.py PLATES OUT.webp

PLATES holds the museum's 2000 pixel copies of A46192S and A47897S to A47900S,
and the 960 pixel copy of A45649S. The four plates of the fireplace were taken
square to it, minutes apart. They are laid over one another and averaged, which
halves the grain without softening anything. No line is drawn or sharpened.
See research/paintings.md.
"""
import sys

import cv2
import numpy as np

plates, out = sys.argv[1:3]
read = lambda name: cv2.imread(f"{plates}/{name}.jpg")
lin = lambda i: (np.clip(i, 0, 255).astype(np.float32) / 255) ** 2.2
srgb = lambda i: np.clip(i, 0, 1) ** (1 / 2.2) * 255
STONE = np.array([0.55, 0.625, 0.665])  # colour of the clean stone, linear, b g r


def tone(i):
    grey = cv2.GaussianBlur(cv2.cvtColor(i, cv2.COLOR_BGR2GRAY), (0, 0), 1.6)
    return cv2.createCLAHE(3, (8, 8)).apply(grey)


base = read("A47900S")
sift = cv2.SIFT_create(6000, contrastThreshold=0.02)
k0, d0 = sift.detectAndCompute(tone(base), None)


def laid(name):
    im = read(name)
    k, d = sift.detectAndCompute(tone(im), None)
    pairs = [a for a, b in cv2.BFMatcher().knnMatch(d, d0, k=2) if a.distance < 0.75 * b.distance]
    a = np.float32([k[m.queryIdx].pt for m in pairs])
    b = np.float32([k0[m.trainIdx].pt for m in pairs])
    h, _ = cv2.findHomography(a, b, cv2.USAC_MAGSAC, 3)
    return cv2.warpPerspective(im, h, (2000, 1484), flags=cv2.INTER_LANCZOS4)


others = [laid(n) for n in ("A47897S", "A47898S", "A47899S")]


def mean(x0, y0, x1, y1):
    """Each part is laid again on its own, since the parts lie at different depths."""
    ref = base[y0:y1, x0:x1].astype(np.float32)
    layers = [ref]
    a = tone(base)[y0:y1, x0:x1].astype(np.float32)
    for w in others:
        b = tone(w)[y0:y1, x0:x1].astype(np.float32)
        m = np.eye(3, dtype=np.float32)
        try:
            stop = (3, 200, 1e-6)
            _, m = cv2.findTransformECC(a, b, m, cv2.MOTION_HOMOGRAPHY, stop, None, 5)
        except cv2.error:
            continue
        flags = cv2.INTER_LANCZOS4 | cv2.WARP_INVERSE_MAP
        q = cv2.warpPerspective(w[y0:y1, x0:x1], m, (x1 - x0, y1 - y0), flags=flags).astype(np.float32)
        q = (q - q.mean((0, 1))) * ref.std((0, 1)) / q.std((0, 1)) + ref.mean((0, 1))
        layers.append(q)
    s = np.stack(layers)
    off = np.abs(s - np.median(s, 0)).max(-1, keepdims=True)
    w = 1 / (1 + (off / 18) ** 4)
    return (s * w).sum(0) / w.sum(0)


def gain(i, x0, y0, x1, y1):
    return STONE / np.median(lin(i[y0:y1, x0:x1]).reshape(-1, 3), 0)


mural = mean(420, 250, 1560, 640)
back = mean(600, 610, 1360, 1240)
hood = mean(230, 320, 470, 720)
thumb = mean(1520, 320, 1760, 720)
sheet = np.full((940, 1248, 3), 190, np.float32)


def put(i, x, y):
    sheet[y : y + i.shape[0], x : x + i.shape[1]] = i


put(srgb(lin(mural) * gain(mural, 700, 68, 960, 90) * 0.52)[40:345, 55:1095], 0, 0)
# The back wall lies deeper in shade towards the lintel.
low, high = gain(back, 585, 468, 720, 540), gain(back, 600, 235, 720, 250)
y = np.arange(back.shape[0])[:, None, None]
even = high + (low - high) * np.clip((y - 240) / 260, 0, 1)
even = np.where(y < 240, high * (1 + np.clip((240 - y) / 160, 0, 1) * 0.35), even)
put(srgb(lin(back) * even * 0.88), 0, 310)
put(srgb(lin(hood) * gain(hood, 170, 60, 215, 300) * 0.85), 764, 310)
put(srgb(lin(thumb) * gain(thumb, 40, 60, 70, 300) * 0.55), 1006, 310)



def rich(x0, y0, x1, y1, k, blue):
    """The glazes are as strong as beside the grey stone of A47900S. Stone and white stay as they are."""
    c = lin(sheet[y0:y1, x0:x1])
    grey = (c * np.float32([0.0722, 0.7152, 0.2126])).sum(2, keepdims=True)
    top = c.max(2, keepdims=True)
    much = np.clip(((top - c.min(2, keepdims=True)) / (top + 1e-6) - 0.12) / 0.35, 0, 1)
    c = np.maximum(grey + (1 + (k - 1) * much) * (c - grey), 0.002)
    sheet[y0:y1, x0:x1] = srgb(c * np.float32([blue, 1, 1]))


rich(0, 0, 1040, 305, 1.35, 1.06)
rich(764, 310, 1246, 710, 1.25, 1.04)

# The last salon, all from one plate taken against the light.
salon = read("A45649S").astype(np.float32)
for x0, y0, x1, y1, k, u, v in (
    (328, 118, 622, 238, 7.0, 764, 714),
    (274, 358, 315, 431, 2.6, 1062, 714),
    (643, 365, 675, 434, 1.5, 1110, 714),
    (413, 352, 545, 532, 2.6, 1044, 0),
):
    put(srgb(lin(cv2.bilateralFilter(salon[y0:y1, x0:x1], 5, 14, 2)) * k), u, v)

# The marble tablet by the gate, without the colour of the plate's grain.
w, h = 74, 180
corners = np.float32([[1034.5, 836.5], [1111.5, 839], [1110, 1024], [1035.5, 1025]])
flat = cv2.getPerspectiveTransform(corners, np.float32([[0, 0], [w, 0], [w, h], [0, h]]))
grey = cv2.warpPerspective(read("A46192S"), flat, (w, h), flags=cv2.INTER_AREA).mean(2).astype(np.float32)
grey = cv2.bilateralFilter(grey, 7, 14, 2)
grey = np.clip((grey - grey.mean()) / np.percentile(grey, 85) * 230 + 172, 0, 240)
put(grey[..., None] / 180 * np.float32([172, 184, 192]), 1150, 714)

cv2.imwrite(out, np.clip(sheet, 0, 255).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 90])
