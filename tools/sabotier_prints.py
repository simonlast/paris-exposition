"""Prints of the clog-maker's house from two colour plates of the same view, A45700S and A45701S.

  python3 tools/sabotier_prints.py <folder with A45700S.jpg and A45701S.jpg at 2000 px>

The poster hangs twice in the porch, so four pictures of it are laid over each other and averaged.
That takes out the grain of the plates and adds nothing. The notice and the faces of the glass case
are averaged from two pictures each. Corners were read by hand on A45700S.
"""

import sys

import cv2
import numpy as np

A, B = (cv2.imread(f"{sys.argv[1]}/{n}.jpg") for n in ("A45700S", "A45701S"))
grey = lambda im, s: cv2.GaussianBlur(cv2.cvtColor(im, cv2.COLOR_BGR2GRAY), (0, 0), s)

# The two plates were exposed from places a little apart. Matched points near a print carry it over.
sift = cv2.SIFT_create(8000, contrastThreshold=0.01)
(ka, da), (kb, db) = (sift.detectAndCompute(grey(im, 1.6), None) for im in (A, B))
pairs = [a for a, b in cv2.BFMatcher().knnMatch(da, db, k=2) if a.distance < 0.8 * b.distance]
pa = np.float32([ka[m.queryIdx].pt for m in pairs])
pb = np.float32([kb[m.trainIdx].pt for m in pairs])
_, kept = cv2.findFundamentalMat(pa, pb, cv2.FM_RANSAC, 2, 0.999)
pa, pb = pa[kept.ravel() > 0], pb[kept.ravel() > 0]


def carry(quad, pad):
    (x0, y0), (x1, y1) = np.min(quad, 0) - pad, np.max(quad, 0) + pad
    near = (pa[:, 0] > x0) & (pa[:, 0] < x1) & (pa[:, 1] > y0) & (pa[:, 1] < y1)
    return cv2.findHomography(pa[near], pb[near], cv2.RANSAC, 2.0)[0]


def views(quad, w, h, pad):
    quad = np.float32(quad)
    M = cv2.getPerspectiveTransform(quad, np.float32([(0, 0), (w, 0), (w, h), (0, h)]))
    H = carry(quad, pad)
    warp = lambda im, m: cv2.warpPerspective(im, m, (w, h), flags=cv2.INTER_CUBIC)
    return [warp(A, M), warp(B, M @ np.linalg.inv(H))]


def average(pictures, weights, light):
    """Bring every picture onto the first: place, then the light that falls across it."""
    first = pictures[0].astype(np.float32)
    h, w = first.shape[:2]
    total, sum_ = np.zeros_like(first), 0.0
    for im, weight in zip(pictures, weights):
        if im is not pictures[0]:
            W = np.eye(2, 3, dtype=np.float32)
            stop = (cv2.TERM_CRITERIA_COUNT | cv2.TERM_CRITERIA_EPS, 200, 1e-6)
            try:
                a, b = (cv2.normalize(grey(i, 2.5), None, 0, 255, cv2.NORM_MINMAX) for i in (pictures[0], im))
                _, W = cv2.findTransformECC(a, b, W, cv2.MOTION_AFFINE, stop)
            except cv2.error:
                print("not aligned")
            im = cv2.warpAffine(im, W, (w, h), flags=cv2.INTER_CUBIC | cv2.WARP_INVERSE_MAP, borderMode=cv2.BORDER_REPLICATE)
        im = im.astype(np.float32)
        wide = lambda i: cv2.GaussianBlur(i, (0, 0), light) + 4
        total += im * (wide(first) / wide(im)) * weight
        sum_ += weight
    return total / sum_


def save(name, im, white, calm):
    """Set the lightest paper to `white`, which removes the shade of the porch."""
    top = np.percentile(im.max(2), 99)
    im = np.clip(im * (white / top), 0, 255).astype(np.uint8)
    if calm:
        im = cv2.fastNlMeansDenoisingColored(im, None, calm, calm * 2.5, 5, 15)
    cv2.imwrite(f"public/paintings/{name}.webp", im, [cv2.IMWRITE_WEBP_QUALITY, 88])
    print(name, im.shape[1::-1], "%02x%02x%02x" % tuple(int(v) for v in im.reshape(-1, 3).mean(0)[::-1]))


south = [(877.3, 894.5), (1024.5, 899), (1026.8, 1124.5), (879.5, 1131)]
west = [(1550.5, 896.4), (1696.4, 884), (1700.5, 1123), (1553.6, 1119.5)]
poster = views(south, 610, 805, 10) + views(west, 610, 805, 10)
save("sabotier-poster", average(poster, (1, 1, 0.6, 0.25), 60), 205, 3)

notice = views([(1175.6, 853.3), (1226.4, 856.3), (1227.4, 929.4), (1176.5, 928.2)], 270, 390, 40)
save("sabotier-notice", average(notice, (1, 1), 60), 190, 4)

# Both faces of the case side by side, east then north.
case = [(1083.2, 1042.2), (1168.6, 1041.4), (1168.8, 1164.8), (1083.4, 1158.8)]
face = [(1168.6, 1041.4), (1276.6, 1040.8), (1277.2, 1158.8), (1168.8, 1164.8)]
sheet = np.hstack([average(views(q, 512, 440, 60), (1, 1), 40) for q in (case, face)])
save("sabotier-case", sheet, 225, 4)
