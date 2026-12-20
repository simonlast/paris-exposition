"""Vertical plinth line in the Rol capture. Run from repository root."""
from pathlib import Path
import json
import sys

import numpy as np
from PIL import Image

P = np.array(json.loads(Path(__file__).with_name('P.json').read_text())).reshape(4, 4).T
h = np.linspace(-5.37, -5.85, 60)
p = P @ np.stack((np.full_like(h, -4.906), h, np.full_like(h, .249), np.ones_like(h)))
x, y = ((p[:2] / p[3] - [[6520], [2960]]) / 2).astype(int)

for file in ['public/photos/full/751.jpg', *sys.argv[1:]]:
    with Image.open(file) as im:
        if im.size == (8470, 6167):
            im = im.crop((6520, 2960, 8470, 5000))
        if im.size == (1950, 2040):
            im = im.resize((975, 1020), Image.Resampling.LANCZOS)
        if im.size != (975, 1020):
            raise ValueError('Expected the 751 native plate or stone crop')
        gray = np.asarray(im.convert('L'), float)
    row = gray[y[:, None], x[:, None] + np.arange(-9, 10)]
    background = .5 * (np.median(row[:, :4], 1) + np.median(row[:, -4:], 1))
    contrast = row[:, 6:13].max(1) - background
    print(file, 'peak contrast [10%, median, 90%]', np.round(np.percentile(contrast, [10, 50, 90]), 2),
          'upper, mid, lower', np.round(np.median(contrast.reshape(3, 20), 1), 2))
