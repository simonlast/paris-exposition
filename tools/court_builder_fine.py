"""The fine carving and the worn gold of the builder on the court's pylon.

Hair, folds, tools and toes are drawn crisply in the plates and came out soft in the
estimate, while the skin is plain there and must not take up the grain. So the slopes
read from the shading count in full only where the plate is busy. The tone keeps what the
plates show within a hand's breadth: gold rubbed pale on the edges, olive in the folds.

  python tools/court_builder_fine.py plain.npz fine.npz builder-flat.png out.npz public/sculpture/court-builder
"""
import sys

import cv2
import numpy as np
from PIL import Image

plain, fine = np.load(sys.argv[1]), np.load(sys.argv[2])
grey = cv2.cvtColor(cv2.imread(sys.argv[3]), cv2.COLOR_BGR2GRAY).astype(np.float32) + 24
blur = lambda a, s: cv2.GaussianBlur(a, (0, 0), s)
tone = np.log(grey)
busy = np.sqrt(blur((blur(tone, 1.2) - blur(tone, 9)) ** 2, 16))
w = np.clip((busy - 0.035) / 0.035, 0.12, 1)
# The outer cells are the frame's edge, not carving.
w[:6] = w[-6:] = 0
w[:, :6] = w[:, -6:] = 0
w = blur(w, 6)
h = plain['h'] * (1 - w) + fine['h'] * w
n = plain['n'] * (1 - w[..., None]) + fine['n'] * w[..., None]
n /= np.linalg.norm(n, axis=2, keepdims=True)
np.savez(sys.argv[4], h=h, n=n, metres=plain['metres'])
worn = np.exp(np.clip(1.1 * (blur(tone, 0.8) - blur(tone, 90)), -0.6, 0.22))
Image.fromarray(np.uint8(np.clip(worn * 204, 0, 255))).convert('RGB').save(sys.argv[5] + '-tone.webp', quality=88, method=6)
print('busy share', round(float((w > 0.5).mean()), 2), 'tone', np.percentile(worn, [2, 50, 98]).round(2))
