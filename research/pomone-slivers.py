"""A47152S transom inset. Run from repository root with Python 3.10+, NumPy, SciPy, Pillow.
python3 research/pomone-slivers.py render.png [render.png...] [--second path/to/A47153S.jpg]
The render is a 1280x950 lossless capture of the native 640x475 crop, offset 900,690.
"""
from argparse import ArgumentParser
from csv import DictReader
from pathlib import Path

import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, map_coordinates

parser = ArgumentParser(description=__doc__)
parser.add_argument('captures', nargs='*', type=Path)
parser.add_argument('--second', type=Path, default=Path('research/photographs/full/A47153S.jpg'))
args = parser.parse_args()
marks = list(DictReader(Path(__file__).with_name('pomone-slivers.csv').open()))

# These highlights overlap the model's letter faces at 5–9 of 9 samples.
# The measured exposure is still reported but the cause is ambiguous.
occluded = {0, 1, 2, 3, 10, 11, 17, 18, 25}
enabled = np.array([i not in occluded for i in range(len(marks))])

def chart(path, corners, size):
    image = Image.open(path).convert('L')
    if image.size != size:
        raise ValueError(f'{path} expected {size}, got {image.size}')
    a, b = [], []
    for (x, y), (u, v) in zip([(0, 0), (1068, 0), (1068, 870), (0, 870)], corners):
        a.extend([[x,y,1,0,0,0,-u*x,-u*y], [0,0,0,x,y,1,-v*x,-v*y]])
        b.extend([u, v])
    h = np.linalg.solve(a, b)
    out = image.transform((1068,870), Image.Transform.PERSPECTIVE, h, Image.Resampling.BICUBIC)
    return gaussian_filter(np.asarray(out, float), 0.6)

def report(path, corners, size=(2560, 1900)):
    image = chart(path, corners, size)
    strengths = []
    # Average 11 points along the shaft, then subtract the average of
    # two tracks sampled 2 cm on either side. No per-capture recentering.
    u, v = np.mgrid[-2.5:2.6:0.5, -2:3:2]
    for row in marks:
        x, y, d = map(float, (row['x'], row['y'], row['degrees']))
        a = np.deg2rad(d)
        xx = x + np.cos(a)*u - np.sin(a)*v
        yy = y + np.sin(a)*u + np.cos(a)*v
        values = map_coordinates(image, [2*yy, 2*xx], order=1).mean(axis=0)
        strengths.append(values[1] - (values[0] + values[2])*0.5)
    q = np.array(strengths)
    print(path, 'exposed median',round(np.median(q[enabled]),1),
          'positive above 8',f'{sum(q[enabled]>8)}/{sum(enabled)}',
          'all median',round(np.median(q),1))
    for key in dict.fromkeys(m['group'] for m in marks):
        m = np.array([r['group']==key for r in marks]) & enabled
        if m.any():
            print(' ',key,np.round(q[m],1))

    # The dark boundary should lie below the two flanks. These points
    # are independent of the candidate geometry. Keep the ends in the
    # test even when they cross metalwork in the rendered capture.
    for label, points in [
        ('O return', [(215,332), (213,336), (210.5,339), (210.5,342),
                      (211,346), (215,350), (216.5,352), (219,354)]),
        ('N margin', [(310.8,360.4), (312.9,358.8), (316.1,356.9),
                      (319.3,354.8), (322.7,352.9), (326.3,351)]),
    ]:
        tangent = np.gradient(np.array(points), axis=0)
        normal = tangent[:, ::-1] * [-1, 1] / np.linalg.norm(tangent, axis=1)[:, None]
        xy = np.array(points)[:,None] + normal[:,None]*np.array([-2,0,2])[:,None]
        left, middle, right = map_coordinates(image, [2*xy[:,:,1], 2*xy[:,:,0]], order=1).T
        dark = .5*(left + right) - middle
        print(' ',label,'median',round(np.median(dark),1),
              'above 8',f'{sum(dark>8)}/{len(dark)}')

report(Path('public/photos/full/A47152S.jpg'),[(940,741),(1503,709),(1498,1190),(940,1197)])
if args.second:
    report(args.second, [(930.87,745.29),(1494.81,712.33),(1490.4,1194.23),(931.46,1202.05)])
for path in args.captures:
    report(path, [(76.19,70.40),(1215.51,10.03),(1215.34,980.38),(76.44,1002.75)], (1280,950))
