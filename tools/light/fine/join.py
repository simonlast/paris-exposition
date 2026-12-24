"""Put the squares that square.py traced together for the page: python3 join.py FOLDER

Writes the squares of layer 2, each from up to four parts, and `fine.json`, the list of all.
"""
import glob
import json
import os
import re
import sys

import numpy as np

from layers import BLOCK, LOW, ORIGIN, SIDE, STOPS, WIDE, write


def main(out):
    parts = {}
    for file in glob.glob(f'{out}/2-*-*.npz'):
        x, z = map(int, re.findall(r'-(\d+)', os.path.basename(file)))
        parts.setdefault((x // 2, z // 2), []).append(file)
    listed = [row for file in sorted(glob.glob(f'{out}/list-*.npy')) for row in np.load(file).tolist()]
    side = SIDE * 2 * BLOCK * WIDE
    done = np.array([list(map(int, re.findall(r'-(\d+)', os.path.basename(f)))) for fs in parts.values() for f in fs])
    for files in parts.values():
        z = [np.load(f) for f in files]
        cells, way, V = (np.concatenate([p[k] for p in z]) for k in ('cells', 'way', 'V'))
        none = np.full(len(cells), -1)
        for s in write(out, 2, cells.astype('i8'), way.astype('i8'), V.astype('f4'), none, np.zeros((0, 29, 29), 'u1')):
            listed.append([*s['at'], s['tiles'], s['edges'], s['bytes']])
    # Squares of air have the number 3 for a layer.
    for file in glob.glob(f'{out}/air-*.fine'):
        listed.append([3, *map(int, re.findall(r'-(\d+)', os.path.basename(file))), 0, 0, os.path.getsize(file)])
    low, high = done.min(0), done.max(0) + 1
    within = [float(ORIGIN[a] + s[i] * side) for s in (low, high) for i, a in ((0, 0), (1, 2))]
    with open(f'{out}/fine.json', 'w') as file:
        json.dump(dict(origin=ORIGIN.tolist(), side=SIDE, low=LOW, stops=STOPS, within=within, squares=listed), file)
    for layer in range(4):
        own = [s for s in listed if s[0] == layer]
        print('layer', layer, len(own), 'squares', sum(s[3] for s in own), 'tiles', round(sum(s[5] for s in own) / 1e6, 1), 'MB')


if __name__ == '__main__':
    main(sys.argv[1])
