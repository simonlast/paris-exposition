"""Marks that separate plates share, and a brush for drawing paint larger.

Used by tools/metiers.py and tools/porch.py.
"""
from itertools import combinations

import cv2
import numpy as np

from restore import soft
from sgraffiti import along_the_pen

# Plates of one day share more than paint, so such pairs would count for less.
trust = {}


def shared(mean, plates, faint=(0, 0, 0.35, 0.7, 1, 1)):
    """The lightness on which separate plates agree, scale by scale.

    Marks weaker than faint are weather and emulsion at the broad scales."""
    scales = 1.2, 2.4, 5, 10, 20, 40

    def split(a):
        out = []
        for s in scales:
            b = soft(a, s)
            out.append(a - b)
            a = b
        return out, a

    bands, light = split(mean)
    plates = {n: (split(np.where(m > 0, a, mean))[0], m) for n, (a, m) in plates.items()}
    pairs = [(plates[a], plates[b], trust.get((a, b), 1.5)) for a, b in combinations(plates, 2)]
    boost = 1.35, 1.3, 1.15, 1, 1, 1
    for i, s in enumerate(scales):
        r = max(4, s * 2.2)
        both = power = count = 0
        for (x, mx), (y, my), k in pairs:
            m = mx * my * k
            both = both + soft(x[i] * y[i] * m, r)
            power = power + soft((x[i] ** 2 + y[i] ** 2) / 2 * m, r)
            count = count + soft(m, r)
        g = np.clip(both / (power + 1e-3), 0, 1)
        g = 3 * g / (1 + 2 * g)  # an average of plates holds more than a pair
        if faint[i]:
            strength = np.sqrt(np.maximum(both / np.maximum(count, 1e-3), 0))
            g = g * np.clip((strength - 0.6 * faint[i]) / (0.8 * faint[i]), 0, 1)
        light = light + bands[i] * soft(np.float32(g), max(1, s * 0.7)) * boost[i]
    return light


def brush(a, size, tooth=1):
    """Draw the wall larger with crisp lines and a faint tooth of lime and brush."""
    a = cv2.resize(np.float32(a), size, interpolation=cv2.INTER_CUBIC)
    light = a[..., 0]
    pen = light + 0.8 * (along_the_pen(light / 100, 5, 1.2, 3.2, 0.16) * 100 - light)
    pen = pen + 0.6 * (pen - soft(pen, 2.2))
    wide, high = size
    random = np.random.default_rng(1925)

    def noise(s):
        n = soft(np.float32(random.standard_normal((high, wide))), s)
        return n / n.std()

    # Fine noise drawn out along the forms, and slanted where the paint is flat.
    base = soft(light, 5)
    gx, gy = cv2.Sobel(base, cv2.CV_32F, 1, 0), cv2.Sobel(base, cv2.CV_32F, 0, 1)
    turn = 0.5 * np.arctan2(2 * (soft(gx * gy, 14) + 0.2), soft(gx * gx, 14) - soft(gy * gy, 14))
    yy, xx = np.mgrid[0:high, 0:wide].astype(np.float32)
    grain, stroke = noise(1), 0
    for d in range(-10, 11, 2):
        moved = cv2.remap(grain, np.float32(xx - np.sin(turn) * d), np.float32(yy + np.cos(turn) * d),
                          cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT)
        stroke = stroke + (1 - abs(d) / 12) * moved
    stroke /= stroke.std()
    wash = cv2.resize(noise(3)[: high // 4, : wide // 4], size, interpolation=cv2.INTER_CUBIC)
    a[..., 0] = pen + tooth * ((1 + 0.35 * noise(20)) * stroke * 0.5 + noise(1.1) * 0.45 + wash * 0.5)
    a[..., 2] += 0.3 * wash
    return np.clip(cv2.cvtColor(np.float32(a), cv2.COLOR_LAB2RGB), 0, 1)
