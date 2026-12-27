"""Crop report sheets to the printed photograph for the comparison viewer.

The untouched sheets stay beside them with their imprint. A crop is
measured from the paper margin, so a slightly turned plate loses its edges
and never gains any. Boxes are native sheet pixels: left, top, right, bottom.

python3 tools/plates.py        write the crops
python3 tools/plates.py find   print measured boxes for new sheets
"""
import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image

root = Path(__file__).resolve().parent.parent
photos = root / 'public/photos'
plates = json.loads((root / 'src/archive/surveys/plateCrops.json').read_text())


def measure(path):
    """Largest block in which most of every edge is darker than paper."""
    a = np.asarray(Image.open(path).convert('L')).astype(int)
    ink = a < 205
    rows = ink[:, a.shape[1] // 5 : -a.shape[1] // 5].mean(1) > 0.55
    y = runs(rows)
    cols = ink[y[0] : y[1]].mean(0) > 0.45
    x = runs(cols)
    return [x[0] + 5, y[0] + 5, x[1] - 5, y[1] - 5]


def runs(on):
    """Longest stretch, bridging pale gaps of up to an eighth of the sheet."""
    best, start, last = (0, 0), None, None
    for i in np.flatnonzero(on):
        if start is None or i - last > len(on) / 8:
            start = i
        last = i
        if last - start > best[1] - best[0]:
            best = (int(start), int(last) + 1)
    return best


if __name__ == '__main__':
    if sys.argv[1:] == ['find']:
        for path in sorted((photos / 'cnum').glob('*.gif')):
            print(path.name, measure(path))
    else:
        for key, (sheet, box) in plates.items():
            im = Image.open(photos / sheet).convert('RGB').crop(box)
            im.save(photos / 'plates' / (key + '.jpg'), quality=92, subsampling=0)
            print(key, box[2] - box[0], box[3] - box[1])
