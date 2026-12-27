"""Flowers of the toy village's arches, read where they stand on A47245S.

The front of the north arch is laid flat with the camera of src/places/gates/survey.ts. White paint is
what is lighter than its surroundings, so cast shadows fall away. Whole sprays seen elsewhere on
the arch fill what the fence, the notices or the arch itself hide. The blue ground with its
grain is a picture of its own.

    python3 tools/toyArch.py
"""
import math
import re

import cv2
import numpy as np

W, H = 1320, 1100
GROUND = "tools/toyArchGround.webp"
HALF = {
    "outer": [(3.24, 0), (3.24, 1.73), (3.17, 2.1), (3.04, 2.53), (2.8, 3.39), (2.47, 3.95), (2.1, 4.41),
              (1.77, 4.77), (1.12, 5.24), (0.5, 5.49), (0, 5.55)],
    "inner": [(2.05, 0), (2.03, 1.23), (1.97, 1.83), (1.85, 2.44), (1.73, 2.86), (1.57, 3.35), (1.39, 3.85),
              (1.12, 4.25), (0.73, 4.61), (0.35, 4.8), (0, 4.86)],
}
HALF["second"] = [(x * 0.84, y * 0.93) for x, y in HALF["inner"]]
TURN = math.radians(-6.2)


def camera(plate):
    text = open("src/places/gates/survey.ts").read()
    text = text[text.index("id: '%s'" % plate):][:700]
    return {k: float(re.search(r"\b%s: ([-\d.]+)" % k, text).group(1))
            for k in ("x", "y", "z", "yaw", "pitch", "roll", "fov", "shift")}


def flat(photo, c, z):
    """Sheet of 6.6 by 5.5 parts of the arch, 5 mm to the pixel, on the plane z of the village."""
    high, wide = photo.shape[:2]
    j, i = np.mgrid[0:H, 0:W]
    u = 0.45 + ((i + 0.5) / W * 6.6 - 3.3) * 1.03
    up = (1 - (j + 0.5) / H) * 5.5 * 1.066 - c["y"]
    e = -175 + u * math.cos(TURN) - z * math.sin(TURN) - c["x"]
    s = 132.5 + u * math.sin(TURN) + z * math.cos(TURN) - c["z"]
    a, p, k = (math.radians(c[n]) for n in ("yaw", "pitch", "roll"))
    ahead = e * math.sin(a) * math.cos(p) + up * math.sin(p) - s * math.cos(a) * math.cos(p)
    right = (e * math.cos(a) + s * math.sin(a)) / ahead
    top = (-e * math.sin(a) * math.sin(p) + up * math.cos(p) + s * math.cos(a) * math.sin(p)) / ahead
    right, top = right * math.cos(k) + top * math.sin(k), top * math.cos(k) - right * math.sin(k)
    f = 0.5 / math.tan(math.radians(c["fov"] / 2))
    x, y = (0.5 + right * f * high / wide) * wide, (0.5 + c["shift"] - top * f) * high
    return cv2.remap(photo, x.astype("f"), y.astype("f"), cv2.INTER_CUBIC)


def area(name, inset=0):
    m = np.zeros((H, W), np.uint8)
    half = HALF[name]
    line = [(x, y) for x, y in half] + [(-x, y) for x, y in reversed(half)]
    cv2.fillPoly(m, [np.array([((x + 3.3) * 200, (5.5 - y) * 200) for x, y in line], np.int32)], 1)
    return cv2.erode(m, np.ones((3, 3), np.uint8), iterations=inset) if inset else m


def paint(sheet):
    """How white each point is painted, from 0 to 1, whatever light falls on it."""
    grey = cv2.GaussianBlur(cv2.cvtColor(sheet, cv2.COLOR_BGR2GRAY), (0, 0), 1.3)
    # A median over 30 cm is the blue ground: flowers cover far less than half of it.
    ground = cv2.resize(cv2.medianBlur(cv2.resize(grey, None, fx=0.5, fy=0.5), 31), (W, H))
    over = (grey.astype("f") - ground) / np.maximum(ground, 40)
    # The paint is as white in the shade as in the sun: measure each spray against its own peak.
    peak = cv2.GaussianBlur(cv2.dilate(np.clip(over, 0, 0.6), np.ones((41, 41), np.uint8)), (0, 0), 12)
    return np.clip((over / np.maximum(peak, 0.16) - 0.38) / 0.22, 0, 1)


def sprays(mask, known):
    """Whole groups of blossoms that lie clear of every edge."""
    near = cv2.dilate((mask > 0.4).astype(np.uint8), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (9, 9)))
    n, label, box, _ = cv2.connectedComponentsWithStats(near)
    for i in range(1, n):
        x, y, w, h, size = box[i]
        cut = label[y:y + h, x:x + w] == i
        if 260 < size < 16000 and known[y:y + h, x:x + w][cut].all():
            yield x, y, mask[y:y + h, x:x + w] * cut


def main():
    photo, c = cv2.imread("public/photos/full/A47245S.jpg"), camera("A47245S")
    front = flat(photo, c, -8.02)
    ring = area("outer", 6) & (1 - area("inner"))
    known = ring.copy()
    # Fence, the notice at the right and the edge of the shadow beside it.
    known[930:] = 0
    known[660:790, 1260:] = 0
    first = paint(front)
    # Slim slivers are edges of shadows and joints of boards, not flowers.
    n, label = cv2.connectedComponents((first > 0.1).astype(np.uint8))
    for i in range(1, n):
        _, size, _ = cv2.minAreaRect(np.argwhere(label == i)[:, ::-1].astype("f"))
        if max(size) > 22 and max(size) > 3.6 * max(1, min(size)):
            first[label == i] = 0
    mask = np.zeros((H, W), "f")
    taken = np.zeros((H, W), np.uint8)
    found = list(sprays(first * known, known))
    mask = first * cv2.erode(known, np.ones((3, 3), np.uint8))
    taken |= known
    rest = np.ones((H, W), np.uint8) & (1 - cv2.dilate(taken, np.ones((9, 9), np.uint8)))
    # Repeat sprays over the hidden parts, about as thick as they stand on the arch.
    dice = np.random.default_rng(1925)
    room = cv2.dilate((mask > 0.3).astype(np.uint8), np.ones((25, 25), np.uint8))
    big = [m for _, _, m in found if m.sum() > 260]
    for _ in range(6000):
        m = big[dice.integers(len(big))]
        m = np.rot90(m, 2) if dice.random() < 0.5 else m
        h, w = m.shape
        x, y = dice.integers(0, W - w), dice.integers(0, H - h)
        cut = m > 0.3
        if not rest[y:y + h, x:x + w][cut].all() or room[y:y + h, x:x + w][cut].any():
            continue
        part = mask[y:y + h, x:x + w]
        np.maximum(part, m, out=part)
        room[y:y + h, x:x + w] |= cv2.dilate(cut.astype(np.uint8), np.ones((25, 25), np.uint8))
    print(len(found), "sprays read,", len(big), "repeated")
    ground = cv2.imread(GROUND).astype("f")
    white = np.array([214, 228, 232], "f")
    a = cv2.GaussianBlur(mask, (0, 0), 0.6)[..., None] * 0.86
    out = np.clip(ground * (1 - a) + white * a, 0, 255).astype(np.uint8)
    cv2.imwrite("public/paintings/jouet-arch-1.webp", out, [cv2.IMWRITE_WEBP_QUALITY, 88])


if __name__ == "__main__":
    main()
