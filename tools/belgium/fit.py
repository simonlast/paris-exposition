"""Two heads the image model drew off the plate, moved back on to it. Pixels of their own tile."""

import cv2
import numpy as np


def fit(k, n, p):
    H, w = p.shape
    y, x = np.mgrid[:H, :w].astype('f4')
    mx, my, wide = x.copy(), y.copy(), np.ones_like(x)
    # crown on the plate, crown as drawn, chin, and the columns of the head
    crown = dict(A=(281, 267, 354, 705, 866), R=(167, 157, 300, 215, 425)).get(k)
    if crown is None:
        return n, p
    a, b, chin, left, right = crown
    soft = np.clip((x - left) / 25, 0, 1) * np.clip((right - x) / 12, 0, 1)
    my += soft * np.where(y < chin, (chin - y) * (1 - (chin - b) / (chin - a)), 0)
    if k == 'R':
        # his hair hangs wider on the left than it was drawn
        rows = [160, 170, 185, 205, 222, 245, 295, 345, 372]
        drawn = cv2.remap(p, x, my.astype('f4'), cv2.INTER_LINEAR)
        ours = np.array([200 + np.argmax(r[200:340] > 60) for r in drawn], 'f4')
        ours = cv2.GaussianBlur(ours[:, None], (0, 0), 3)[:, 0]
        plate = np.interp(y[:, 0], rows, [310, 298, 289, 267, 250, 246, 240, 228, 226])
        face = np.full(H, 318.0)
        o, e, f = ours[:, None], plate[:, None], face[:, None]
        on = (y > 160) & (y < 372)
        s = (f - o) / (f - e)
        mx = np.where(on & (x < f), np.where(x > e, f - (f - x) * s, x - e + o), mx).astype('f4')
        wide = np.where(on & (x < f) & (x > e), s, 1).astype('f4')
    n = cv2.remap(n, mx, my.astype('f4'), cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
    p = cv2.remap(p, mx, my.astype('f4'), cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
    n[..., 0] *= wide
    return n / np.linalg.norm(n, axis=2, keepdims=True), p
