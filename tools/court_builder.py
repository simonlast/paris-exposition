"""The carving on the pylon of the Cour des Métiers, from two plates.

A47122S and A47125S show two faces of the pylon with the same carving. Both are laid
flat, the second is fitted to the first, and the mean loses most of the grain.

  python tools/court_builder.py mean.png
  python tools/sculpture/relief.py mean.png builder.npz --quad 4,14,636,14,636,2126,4,2126
         --size 640,2140 --metres 0.396 --shrink 0.4 --light 0.6,0.8 --broad 0.5
  python tools/court_builder_head.py builder.npz builder-flat.png plain.npz
  python tools/sculpture/relief.py ... the same with --again --fine 3.4 --wide 12
  python tools/court_builder_head.py builder.npz builder-flat.png fine.npz
  python tools/court_builder_fine.py plain.npz fine.npz builder-flat.png fitted.npz public/sculpture/court-builder
  python tools/sculpture/panel.py fitted.npz public/sculpture/court-builder
         --faces 40000 --far 4000 --map 2048 --back 0.004 --whole --depth 0.65 --fine --halo 0.45
"""
import sys

import cv2
import numpy as np

W, H = 640, 2130


def lay(name, corners):
    plate = cv2.imread(f'public/photos/full/{name}.jpg')
    m = cv2.getPerspectiveTransform(np.float32(corners), np.float32([[0, 0], [W, 0], [W, H], [0, H]]))
    return np.float32(cv2.warpPerspective(plate, m, (W, H), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE))


blur = lambda a, s: cv2.GaussianBlur(np.float32(a), (0, 0), s)


def drawing(a):
    g = blur(a.mean(2), 6)
    return g - blur(g, 60)


first = lay('A47122S', [[239.7, 498.2], [399.6, 500.8], [395.9, 1012.2], [234.1, 1017]])
second = lay('A47125S', [[1566, 397], [1727, 391], [1743, 926], [1577, 921]])
m = np.eye(3, dtype=np.float32)
for soft in (7, 3):
    fit, m = cv2.findTransformECC(drawing(first), drawing(second), m, cv2.MOTION_HOMOGRAPHY, (3, 300, 1e-6), None, soft)
inverse = cv2.INTER_CUBIC | cv2.WARP_INVERSE_MAP
second = cv2.warpPerspective(second, m, (W, H), flags=inverse, borderMode=cv2.BORDER_REPLICATE)
# What is left is a pixel or two, from the depth of the carving.
bytes_ = lambda a: np.uint8(np.clip(drawing(a) * 4 + 128, 0, 255))
flow = blur(cv2.DISOpticalFlow_create(1).calc(bytes_(first), bytes_(second), None), 25)
y, x = np.mgrid[0:H, 0:W].astype(np.float32)
second = cv2.remap(second, x + flow[..., 0], y + flow[..., 1], cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
level = lambda a: a * (140 / a.mean((0, 1)))
cv2.imwrite(sys.argv[1], np.uint8(np.clip(0.6 * level(first) + 0.4 * level(second), 0, 255)))
print('fit', round(fit, 3))
