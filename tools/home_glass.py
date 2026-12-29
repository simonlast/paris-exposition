"""Lay one bay of the painted dome of the Home du Jour flat out of A45450.

python3 tools/home_glass.py <folder with A45450.jpg, the 2000 pixel scan>

Writes public/paintings/home-dome.webp. The mast of the boat hides the lower left column of the
bay: it repeats the right one, mirrored, as the bay on the other side of the middle rib shows it.
The plain panes at the top are the mean of both bays, for less of the plate's grain. Where a rib
covers the glass, the row runs on with what lies beside the rib.
Nothing is sharpened. Credits stand in research/paintings.md.
"""
import math
import sys

import cv2
import numpy as np

# The camera of the comparison, as src/archive/surveys has it, for a frame of 2000 by 1484.
EYE, YAW, PITCH, ROLL, FOV, SHIFT = (-212.543, -0.614, -134.622), -1.8905, -0.0497, -0.172, 19.8595, 0.2634
WIDE, HIGH = 2000, 1484
# The house as in homeDuJour.ts: middle of the dome on the front wall, its radius, foot and rise.
AT, TURN, MIDDLE, RADIUS, FOOT, RISE = (-215.146, -166.526), math.radians(-6.1), 0.05, 1.96, 2.7, 1.77
# From the middle rib to the next one, and the other way.
BAYS, TOP = ((90, 55.5), (90, 124.5)), 64
SIZE = (512, 1024)


def seen(p):
    y, t, r = map(math.radians, (YAW, PITCH, ROLL))
    ahead = np.array([math.cos(t) * math.sin(y), math.sin(t), -math.cos(t) * math.cos(y)])
    right = np.array([math.cos(y), 0, math.sin(y)])
    up = np.array([-math.sin(t) * math.sin(y), math.cos(t), math.sin(t) * math.cos(y)])
    d = p - np.array(EYE)
    k = d @ ahead * 2 * math.tan(math.radians(FOV) / 2)
    a, b = d @ right / k, d @ up / k
    a, b = a * math.cos(r) + b * math.sin(r), -a * math.sin(r) + b * math.cos(r)
    return np.stack([WIDE / 2 + a * HIGH, HIGH / 2 - (b - SHIFT) * HIGH], -1)


def bay(photo, span):
    w, h = SIZE
    i, j = np.meshgrid((np.arange(w) + 0.5) / w, (np.arange(h) + 0.5) / h)
    th = np.radians(span[0] + (span[1] - span[0]) * i)
    ph = np.radians(TOP * (1 - j))
    u, v = MIDDLE + RADIUS * np.cos(ph) * np.cos(th), RADIUS * np.cos(ph) * np.sin(th)
    c, s = math.cos(TURN), math.sin(TURN)
    q = seen(np.stack([AT[0] + u * c - v * s, FOOT + RISE * np.sin(ph), AT[1] + u * s + v * c], -1))
    return cv2.remap(photo, q[..., 0].astype(np.float32), q[..., 1].astype(np.float32), cv2.INTER_CUBIC)


def main(folder):
    photo = cv2.GaussianBlur(cv2.imread(folder + '/A45450.jpg'), (0, 0), 0.55)
    w, h = SIZE
    flat, other = (bay(photo, span).astype(float) for span in BAYS)
    # The branches of the fir begin below this row in the other bay.
    top = int(0.39 * h)
    flat[:top] = (flat[:top] + other[:top]) / 2
    # Behind the mast.
    low, across = int(0.685 * h), int(0.3 * w)
    flat[low:, :across] = flat[low:, ::-1][:, :across]
    # The coloured grain of the plate is no paint. The leads and the drawing below stay as they are.
    fine, soft = cv2.GaussianBlur(flat, (0, 0), 2), cv2.GaussianBlur(flat, (0, 0), 5)
    lead = np.clip((150 - soft.mean(2, keepdims=True)) / 40, 0, 1)
    plain = np.arange(h)[:, None, None] < 0.635 * h
    flat = np.where(plain, soft + (fine - soft) * lead, fine)
    at = (np.arange(w) + 0.5) / w
    for j, row in enumerate(flat):
        rib = 0.103 / math.cos(math.radians(TOP * (1 - (j + 0.5) / h))) + 0.02
        for k in range(3):
            row[:, k] = np.interp(np.clip(at, rib, 1 - rib), at, row[:, k].copy())
    cv2.imwrite('public/paintings/home-dome.webp', flat.clip(0, 255).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 90])


main(sys.argv[1])
