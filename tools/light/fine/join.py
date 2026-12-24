"""Put the squares that square.py traced together for the page: python3 join.py OUT RUN [RUN...]

A RUN holds one folder per machine. What a later one traced takes the place of an earlier one. Writes the squares of layer 2, each from up to four parts, and `fine.json`, the list of all.
"""
import glob
import json
import os
import re
import shutil
import sys

import numpy as np

from layers import BLOCK, LOW, ORIGIN, SIDE, STOPS, WIDE, write


def gathered(out, runs):
    """A square's rim can hold a few tiles that belong to the next one. So two machines can write a file
    of the same name, and the one that traced the square has far more in it."""
    listed = {}
    for run in runs:
        found = {}
        for file in glob.glob(f'{run}/*/*'):
            name = os.path.basename(file)
            if re.fullmatch(r'(\d|air)-\d+-\d+\.(fine|npz)', name):
                if name not in found or os.path.getsize(file) > os.path.getsize(found[name]):
                    found[name] = file
        for name, file in found.items():
            shutil.copy(file, f'{out}/{name}')
        rows = {}
        for file in glob.glob(f'{run}/*/list-*.npy'):
            for row in np.load(file).tolist():
                at = tuple(row[:3])
                rows[at] = max(rows.get(at, row), row, key=lambda r: r[3])
        listed.update(rows)
    return list(listed.values())


def main(out, *runs):
    os.makedirs(out, exist_ok=True)
    listed = gathered(out, runs)
    parts = {}
    for file in sorted(glob.glob(f'{out}/2-*-*.npz')):
        x, z = map(int, re.findall(r'-(\d+)', os.path.basename(file)))
        parts.setdefault((x // 2, z // 2), []).append(file)
    side = SIDE * 2 * BLOCK * WIDE
    done = np.array([list(map(int, re.findall(r'-(\d+)', os.path.basename(f)))) for fs in parts.values() for f in fs])
    for at, files in parts.items():
        z = [np.load(f) for f in files]
        cells, way, V = (np.concatenate([p[k] for p in z]) for k in ('cells', 'way', 'V'))
        # The next square has its own tiles for its rim.
        owner = cells[:, [0, 2]] // (BLOCK * WIDE)
        own = np.array([tuple(o) == at or tuple(o) not in parts for o in owner.tolist()])
        cells, way, V = cells[own], way[own], V[own]
        none = np.full(len(cells), -1)
        for s in write(out, 2, cells.astype('i8'), way.astype('i8'), V.astype('f4'), none, np.zeros((0, 29, 29), 'u1')):
            listed.append([*s['at'], s['tiles'], s['edges'], s['bytes']])
    # Squares of air have the number 3 for a layer.
    for file in glob.glob(f'{out}/air-*.fine'):
        listed.append([3, *map(int, re.findall(r'-(\d+)', os.path.basename(file))), 0, 0, os.path.getsize(file)])
    low, high = done.min(0), done.max(0) + 1
    within = [float(ORIGIN[a] + s[i] * side) for s in (low, high) for i, a in ((0, 0), (1, 2))]
    with open(f'{out}/fine.json', 'w') as file:
        json.dump(dict(origin=ORIGIN.tolist(), side=SIDE, low=LOW, stops=STOPS, within=within, traced=done.tolist(), squares=listed), file)
    for layer in range(4):
        own = [s for s in listed if s[0] == layer]
        print('layer', layer, len(own), 'squares', sum(s[3] for s in own), 'tiles', round(sum(s[5] for s in own) / 1e6, 1), 'MB')


if __name__ == '__main__':
    main(*sys.argv[1:])
