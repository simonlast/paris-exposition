"""Check the polarity of the cut glass. See reviews/M49-optics.md for the poses."""
import json
from pathlib import Path
import subprocess
import sys

import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, map_coordinates

data = json.loads(subprocess.check_output(['node', Path(__file__).with_name('pomoneFlutes.mjs')]))


def rectify(path, quad, original=False):
    m, b = [], []
    for (x, y), (u, v) in zip([(0, 0), (1068, 0), (1068, 870), (0, 870)], quad):
        m.extend([[x, y, 1, 0, 0, 0, -x*u, -y*u], [0, 0, 0, x, y, 1, -x*v, -y*v]])
        b.extend([u, v])
    h = np.linalg.solve(m, b)
    image = Image.open(path).convert('L')
    if not original and image.size != (1280, 950):
        raise ValueError('Expected 1280 × 950 from the optical study')
    chart = image.transform((1068, 870), Image.Transform.PERSPECTIVE, h, Image.Resampling.BICUBIC)
    return gaussian_filter(np.asarray(chart, float), .95)


# Nine equally spaced samples along the axis, then a stripe normal to it.
x, y, X, Y = np.array(data['lines']).T[:, :, None, None]
u, v = np.meshgrid(np.arange(.1, .91, .1), np.arange(-2.4, 2.41, .15))
theta = np.arctan2(Y-y, X-x)
U = x + (X-x)*u - v*np.sin(theta)
V = y + (Y-y)*u + v*np.cos(theta)


def report(label, chart):
    samples = map_coordinates(chart, [2*V, 2*U], order=1).mean(axis=2)
    if samples.min() <= 2:
        raise ValueError('Crest samples outside the image')
    crest = samples[:, 14:19].mean(axis=1)
    flank = .5 * (samples[:, :7].mean(axis=1) + samples[:, -7:].mean(axis=1))
    delta = crest-flank
    print(f'{label:30s} {(delta>0).sum():2d}/{len(samples)}  '
          f'{np.median(crest):.1f} / {np.median(flank):.1f}   {np.median(delta):+.1f}')


print('pose and source                 raised  crest / flank   paired difference')
for pose, quad in data['corners'].items():
    if pose in ['A', 'B']:
        plate = 'A47152S' if pose == 'A' else 'A47153S'
        report(plate, rectify(f'public/photos/full/{plate}.jpg', quad, original=True))
    else:
        for folder in sys.argv[1:]:
            path = Path(folder) / (pose + '.png')
            if pose == 'near' and not path.exists():
                continue
            report(str(path), rectify(path, quad))
