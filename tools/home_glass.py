"""Lay one bay of the painted dome of the Home du Jour flat out of A45450.

python3 tools/home_glass.py <folder with A45450.jpg, the 2000 pixel scan>

Writes public/paintings/home-dome.webp. The mast of the boat hides the lower left column of the
bay: it repeats the right one, mirrored, as the bay on the other side of the middle rib shows it.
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
SPAN, TOP = (86.4, 57.6), 64
SIZE = (256, 512)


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


def main(folder):
    photo = cv2.imread(folder + '/A45450.jpg')
    w, h = SIZE
    i, j = np.meshgrid((np.arange(w) + 0.5) / w, (np.arange(h) + 0.5) / h)
    th = np.radians(SPAN[0] + (SPAN[1] - SPAN[0]) * i)
    ph = np.radians(TOP * (1 - j))
    u, v = MIDDLE + RADIUS * np.cos(ph) * np.cos(th), RADIUS * np.cos(ph) * np.sin(th)
    c, s = math.cos(TURN), math.sin(TURN)
    q = seen(np.stack([AT[0] + u * c - v * s, FOOT + RISE * np.sin(ph), AT[1] + u * s + v * c], -1))
    flat = cv2.remap(photo, q[..., 0].astype(np.float32), q[..., 1].astype(np.float32), cv2.INTER_CUBIC)
    # The coloured grain of the plate is no paint.
    flat = cv2.GaussianBlur(flat, (0, 0), 1.6)
    # Behind the mast.
    low, across = int(0.74 * h), int(0.27 * w)
    flat[low:, :across] = flat[low:, ::-1][:, :across]
    cv2.imwrite('public/paintings/home-dome.webp', flat, [cv2.IMWRITE_WEBP_QUALITY, 90])


main(sys.argv[1])
