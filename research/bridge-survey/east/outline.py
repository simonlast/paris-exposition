"""Projected eastern groups against the two native scans. Pass raw comparison directories."""
import sys
from pathlib import Path

import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter
from scipy.signal import correlate

ROOT = Path(__file__).resolve().parents[3]


def check(key, origin, cut, sigma, threshold):
    x, y = origin
    left, top, right, bottom = cut
    box = left - x, top - y, right - x, bottom - y
    plate = key.split('-')[0]
    with Image.open(ROOT / f'public/photos/full/{plate}.jpg') as photo:
        luminance = np.asarray(photo.crop(cut).convert('L'), dtype=float)
    darkness = gaussian_filter(luminance, sigma)
    print(plate, 'window', cut)
    for directory in sys.argv[1:]:
        with Image.open(Path(directory) / f'{key}.png') as comparison:
            rgb = np.asarray(comparison.crop(box).convert('RGB'), dtype=float)
        # Gold is warm even in shade. Reject the sky and stone around it.
        model = rgb[:, :, 0] - rgb[:, :, 2] > 26
        n = model.sum()
        scores = []
        for cutoff in [threshold - 5, threshold, threshold + 5]:
            mask = darkness < cutoff
            overlap = (mask & model).sum()
            scores.append(overlap / (mask.sum() + n - overlap))
        mask = darkness < threshold
        # A diagnostic of image displacement. No shifting for the reported IoU.
        heat = correlate(mask.astype(float), model.astype(float), mode='full', method='fft')
        dy, dx = np.unravel_index(heat.argmax(), heat.shape) - np.array(mask.shape) + 1
        print(directory, 'area', n, 'vs', mask.sum(), 'IoU', np.round(scores, 3),
              'correlation peak', dx, dy)


# Stop above the occluding arcade on 751. Stop above the plinth on A73764X.
if __name__ == '__main__':
    check('751-arts', (3450, 1540), (3975, 1660, 4315, 1840), 1.6, 202)
    check('A73764X-combat', (1652, 436), (1702, 481, 1832, 595), 1, 178)
