"""Mends the frame of two paintings of the Cour des Métiers after tools/metiers.py.

    python3 tools/metiers_frame.py enseignement transports

Run it once on a fresh copy: it changes public/paintings/<name>.webp in place. Only the frame and the rim beside
it change. The pattern comes from Les Sports, which was photographed whole and straight on.
"""
import sys
from pathlib import Path

import cv2
import numpy as np

from paintings import soft

out = Path(__file__).resolve().parent.parent / 'public/paintings'
wide, high, edge = 2048, 1060, 58


def framed(a, x0, x1, y0, y1, fade):
    """Sets the frame of Les Sports into a part of the frame, in this panel's own border colour."""
    donor = cv2.imread(str(out / 'sports.webp')).astype(np.float32)
    mid = np.s_[8:edge - 8, wide // 4:-wide // 4]
    donor *= np.median(a[mid].reshape(-1, 3), 0) / np.median(donor[mid].reshape(-1, 3), 0)
    m = np.zeros((high, wide), np.float32)
    m[y0:y1, x0:x1] = 1
    m[:, x1 - fade:x1] *= np.linspace(1, 0, fade)
    return a * (1 - m[..., None]) + donor * m[..., None]


def transports(a):
    # The lower left corner lies outside A47170, and the plates that show it are far off. Laid flat, the
    # foot of the painting rose there in a wave of 2 cm. Bring it down to the straight line.
    x = [0, 60, 100, 150, 200, 250, 300, 350, 400, 440, wide]
    foot = np.interp(np.arange(wide), x, [1012, 1009, 1004, 993, 987, 985, 985, 990, 998, 1002, 1002])
    foot = soft(np.float32(foot)[None].repeat(3, 0), 8)[1]
    yy, xx = np.mgrid[:high, :wide].astype(np.float32)
    t = np.clip((yy - 760) / (1002 - 760), 0, 1)
    a = cv2.remap(a, xx, np.minimum(yy + t * (foot - 1002)[None], high - 1), cv2.INTER_CUBIC)
    a = framed(a, 40, 260, 0, 54, 20)
    return framed(a, 0, 460, 1002, high, 20)


def enseignement(a):
    # The outer 9 cm at the left are only on plates from far off, and came out blue beside the rest.
    lab = cv2.cvtColor(np.clip(a / 255, 0, 1).astype(np.float32), cv2.COLOR_BGR2LAB)
    ramp = np.clip((118 - np.arange(wide)) / 14, 0, 1) * (np.arange(wide) >= edge)
    for c in (1, 2):
        rows = lambda x0, x1: soft(np.repeat(np.median(lab[:, x0:x1, c], 1, keepdims=True), 5, 1), 30)[:, 2:3]
        lab[..., c] += (rows(118, 165) - rows(62, 102)) * ramp
    a = cv2.cvtColor(lab, cv2.COLOR_LAB2BGR) * 255
    a = framed(a, 40, 125, 0, edge, 10)
    return framed(a, 40, 125, high - edge, high, 10)


for name in sys.argv[1:]:
    a = cv2.imread(str(out / (name + '.webp'))).astype(np.float32)
    a = {'transports': transports, 'enseignement': enseignement}[name](a)
    cv2.imwrite(str(out / (name + '.webp')), np.uint8(np.clip(a, 0, 255) + 0.5), [cv2.IMWRITE_WEBP_QUALITY, 90])
