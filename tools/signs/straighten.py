"""Straighten a sign from a photograph onto its wall, with a grid in metres.

  python3 tools/signs/straighten.py frame.json photo.jpg out.png \
    --box=-2.7,0,1.5,1.2 --scale 500 --grid 0.1

frame.json comes from tools/signs/frame.mjs. --box is the part of the wall to
show, left, foot, right and top, in the frame of the sign. Read the left and
right edge of each letter off the grid. Needs numpy and pillow.
"""
import argparse
import json

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageOps

a = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
a.add_argument('frame')
a.add_argument('photo')
a.add_argument('out')
a.add_argument('--box', required=True)
a.add_argument('--scale', type=float, default=300, help='pixels per metre')
a.add_argument('--grid', type=float, default=0.5)
a.add_argument('--blur', type=float, default=0.6, help='grain filter in photo pixels')
a = a.parse_args()

image = Image.open(a.photo).convert('RGB')
W, H = image.size
data = json.load(open(a.frame))
lens, frame = data['m'], np.array(data['frame']).reshape(4, 4).T
x, y, z = np.radians([lens['pitch'], -lens['yaw'], lens.get('roll', 0)])
cx, sx, cy, sy, cz, sz = np.cos(x), np.sin(x), np.cos(y), np.sin(y), np.cos(z), np.sin(z)
turn = (
    np.array([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]])
    @ np.array([[1, 0, 0], [0, cx, -sx], [0, sx, cx]])
    @ np.array([[cz, -sz, 0], [sz, cz, 0], [0, 0, 1]])
).T
eye = np.array([lens['x'], lens['ground'] + lens['eye'], lens['z']])
t = 1 / np.tan(np.radians(lens['fov']) / 2)


def seen(u, v):
    p = turn @ ((frame @ np.array([u, v, 0, 1]))[:3] - eye)
    right = t / lens['aspect'] * p[0] / -p[2]
    up = (t * p[1] + lens.get('shift', 0) * 2 * p[2]) / -p[2]
    return (right + 1) / 2 * W, (1 - up) / 2 * H


left, foot, right, top = map(float, a.box.split(','))
w, h = round((right - left) * a.scale), round((top - foot) * a.scale)
rows, values = [], []
for (X, Y), (u, v) in zip([(0, h), (w, h), (w, 0), (0, 0)], [(left, foot), (right, foot), (right, top), (left, top)]):
    U, V = seen(u, v)
    rows += [[X, Y, 1, 0, 0, 0, -U * X, -U * Y], [0, 0, 0, X, Y, 1, -V * X, -V * Y]]
    values += [U, V]
warp = np.linalg.solve(np.array(rows, float), np.array(values, float))
soft = image.filter(ImageFilter.GaussianBlur(a.blur)) if a.blur else image
flat = ImageOps.autocontrast(
    soft.transform((w, h), Image.Transform.PERSPECTIVE, warp, Image.Resampling.BICUBIC), cutoff=0.4
)
pen = ImageDraw.Draw(flat)
for k in range(int(np.ceil(left / a.grid)), int(right / a.grid) + 1):
    X = (k * a.grid - left) * a.scale
    pen.line([X, 0, X, h], fill=(255, 80, 80))
    pen.text((X + 2, 1), f'{k * a.grid:.2f}', fill=(220, 0, 0))
for k in range(int(np.ceil(foot / a.grid)), int(top / a.grid) + 1):
    Y = (top - k * a.grid) * a.scale
    pen.line([0, Y, w, Y], fill=(80, 80, 255))
    pen.text((1, Y + 1), f'{k * a.grid:.2f}', fill=(0, 0, 220))
flat.save(a.out)
