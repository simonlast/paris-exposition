"""Cut a pale figure from a plain dark ground, in about two seconds.

  python outline.py photo.png cut.png --on "x,y x,y|x,y" --off "x,y x,y"

Strokes are lines through points, parted by |, on a picture 480 across. Regions
grow from both kinds of stroke until they meet at the strongest edges. Use
cut.py where the ground is busy. Look at cut-check.png.
"""
import argparse
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage
from skimage.segmentation import watershed

p = argparse.ArgumentParser()
p.add_argument('photo'), p.add_argument('out')
p.add_argument('--on', required=True), p.add_argument('--off', required=True)
p.add_argument('--lit', type=float, default=105, help='brighter than this is always figure')
a = p.parse_args()
photo = Image.open(a.photo).convert('RGB')
k = photo.width / 480
grey = ndimage.gaussian_filter(np.asarray(photo.convert('L')).astype(np.float32), 1)
edge = np.hypot(*(ndimage.sobel(np.sqrt(grey), axis=i) for i in (0, 1)))


def strokes(text):
    m = Image.new('L', photo.size, 0)
    d = ImageDraw.Draw(m)
    for line in text.split('|'):
        q = [tuple(float(c) * k for c in t.split(',')) for t in line.split()]
        if len(q) > 1:
            d.line(q, fill=1, width=int(5 * k))
        else:
            d.ellipse([q[0][0] - 4, q[0][1] - 4, q[0][0] + 4, q[0][1] + 4], fill=1)
    return np.asarray(m) > 0


seed = np.zeros(grey.shape, np.int32)
seed[strokes(a.off)] = 2
seed[strokes(a.on)] = 1
seed[(ndimage.minimum_filter(grey, 9) > a.lit) & (seed == 0)] = 1
figure = ndimage.binary_opening(watershed(edge, seed) == 1, iterations=2)
label, _ = ndimage.label(figure)
figure = label == 1 + int(np.argmax(np.bincount(label.ravel())[1:]))
alpha = np.clip(ndimage.gaussian_filter(figure.astype(np.float32), 1.2) * 2 - 0.9, 0, 1)
rgb = np.asarray(photo)
Image.fromarray(np.dstack([rgb, (alpha * 255).astype(np.uint8)])).save(a.out)
red = np.array([210, 40, 60]) * (1 - alpha[..., None])
Image.fromarray((rgb * alpha[..., None] + red).astype(np.uint8)).save(a.out.replace('.png', '-check.png'))
