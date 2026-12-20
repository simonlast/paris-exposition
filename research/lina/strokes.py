"""Measure the projected LINA and first OU stems in native A47154 pixels."""
import argparse
from pathlib import Path

import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter

ROWS = (1034, 1037, 1040, 1071)
LABELS = ('I', 'N.left', 'N.diagonal', 'N.right', 'A.left', 'A.right',
          'O.left', 'O.right', 'U.left', 'U.right')


def read(path, model=False, fraction=.5, panel=928):
    with Image.open(path) as im:
        if model:
            # tools/crops.mjs in a 1180 x 876 reference frame.
            if im.size != (1844, 500):
                raise ValueError(f'Unexpected pair size {im.size}')
            pixels = im.crop((panel, 46, panel + 900, 484))
            x0, y0 = 923 * 2560 / 1180, 434 * 1900 / 876
            dx, dy = 218 * 2560 / 1180 / 900, 106 * 1900 / 876 / 438
        else:
            if im.size != (2560, 1900):
                raise ValueError(f'Unexpected scan size {im.size}')
            x0, y0 = 2060, 995
            pixels = im.crop((x0, y0, 2400, 1100))
            dx = dy = 1
        gray = gaussian_filter(np.asarray(pixels.convert('L'), float), (1.15 / dy, .9 / dx))
    x = x0 + (np.arange(gray.shape[1]) + .5) * dx
    marks, light = {}, []
    for y in ROWS:
        j = (y + .5 - y0) / dy - .5
        a = int(j)
        row = gray[a] + (j - a) * (gray[a + 1] - gray[a])
        low, high = np.percentile(row[(x >= 2093) & (x < 2386)], [5, 95])
        light.append((low, high))
        level = low + (high - low) * fraction
        above = row > level
        i = np.flatnonzero(above[:-1] != above[1:])
        edges = x[i] + dx * (level - row[i]) / (row[i + 1] - row[i])
        # Pair rising and falling crossings, independent of the frame borders.
        begin = int(above[0])
        edges = edges[begin:len(edges) - int(above[-1])].reshape(-1, 2)
        centre = edges.mean(axis=1)
        for left, right, names in [(2097, 2186, LABELS[:6]), (2242, 2310, LABELS[6:])]:
            found = edges[(centre > left) & (centre < right)]
            if y == 1071 and left == 2097:
                # At the foot the N diagonal and its right stem touch.
                names = ('I', 'A.left', 'A.right')
                found = found[(found.mean(axis=1) < 2111) | (found.mean(axis=1) > 2145)]
            if len(found) != len(names):
                raise ValueError(f'{path}, native row {y}: expected {names}, saw {found.round(2)}')
            for name, (lo, hi) in zip(names, found):
                marks[y, name] = ((lo + hi) / 2, hi - lo)
    return marks, np.median(light, axis=0)


def errors(ref, test):
    diff = np.array([np.subtract(test[k], ref[k]) for k in ref])
    return np.sqrt(np.mean(diff ** 2, axis=0)), np.abs(diff).max(axis=0)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('pairs', type=Path, nargs='+')
    parser.add_argument('--check', action='store_true')
    parser.add_argument('--fraction', type=float, default=.5)
    args = parser.parse_args()
    ref, gray = read('public/photos/full/A47154.jpg', fraction=args.fraction)
    print('A47154', len(ref), 'controls, gray p5 and p95', gray.round(1))
    failed = []
    for path in args.pairs:
        test, gray = read(path, True, args.fraction)
        rms, peak = errors(ref, test)
        print(path, 'gray p5 and p95', gray.round(1), 'RMS x,width', rms.round(2),
              'max', peak.round(2))
        for name in LABELS:
            keys = [k for k in ref if k[1] == name]
            observed = np.median([ref[k] for k in keys], axis=0)
            delta = np.median([np.subtract(test[k], ref[k]) for k in keys], axis=0)
            print(f'{name:>10}', 'scan x,width', observed.round(2), 'delta', delta.round(2))
        if args.check and (rms[0] > 2 or rms[1] > 1.5 or peak[0] > 4 or peak[1] > 3):
            failed.append(path)
    if failed:
        raise SystemExit(f'Stroke mismatch in {failed}')
