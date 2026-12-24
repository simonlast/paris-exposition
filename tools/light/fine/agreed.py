"""Put what agree.py found in the files: python3 agreed.py FOLDER FOUND [FOUND...]"""
import glob
import io
import multiprocessing as mp
import sys

import numpy as np
from PIL import Image

from layers import STOPS, picture, to_bytes


def put(job):
    file, parts = job
    with open(file, 'rb') as f:
        raw = f.read()
    head = np.frombuffer(raw[:36], 'u4').copy()
    own, start = [], 36
    for size in head[4:]:
        own.append(raw[start : start + size])
        start += size
    tile, many, light, hue = (np.concatenate([p[i] for p in parts]) for i in range(4))
    # A tile on the border of two places was solved in both. The one that saw more of it counts more.
    names, of = np.unique(tile, return_inverse=True)
    share = np.bincount(of, many)
    mean = lambda v: np.add.reduceat((v * (many / share[of])[:, None])[np.argsort(of, kind='stable')], np.searchsorted(np.sort(of), np.arange(len(names))))
    light = mean(light.reshape(len(tile), -1)).reshape(-1, 8, 8)
    hue = mean(hue.reshape(len(tile), -1)).reshape(-1, 2, 4, 4)
    grey = lambda b: np.array(Image.open(io.BytesIO(b)).convert('L'))
    bright, colour = grey(own[1]), grey(own[3])
    row, at = bright.shape[1] // 8, np.arange(8)
    Y, X = (names // row * 8)[:, None, None] + at[:, None], (names % row * 8)[:, None, None] + at
    bright[Y, X] = to_bytes((bright[Y, X] / 255 * STOPS + light) / STOPS)
    row, at, high = colour.shape[1] // 4, np.arange(4), colour.shape[0] // 4
    Y, X = (names // row * 4)[:, None, None] + at[:, None], (names % row * 4)[:, None, None] + at
    for i in (0, 1):
        colour[Y + i * high, X] = to_bytes(colour[Y + i * high, X] / 255 + hue[:, i] / 2.5)
    own[1], own[3] = picture(bright), picture(colour, 92)
    head[4:] = [len(p) for p in own]
    with open(file, 'wb') as f:
        f.write(head.tobytes() + b''.join(own))
    return len(names)


def main(folder, *found):
    parts = {}
    for file in sorted(f for one in found for f in glob.glob(f'{one}/**/agree-*.npz', recursive=True)):
        z = np.load(file)
        place = np.stack([z['layer'], z['x'], z['z']], 1)
        rest = [z[k] for k in ('tile', 'many', 'bright', 'hue')]
        for at in np.unique(place, axis=0):
            k = np.flatnonzero((place == at).all(1))
            parts.setdefault(tuple(map(int, at)), []).append([r[k] for r in rest])
    with mp.Pool(4) as pool:
        done = pool.map(put, [('{}/{}-{}-{}.fine'.format(folder, *at), p) for at, p in parts.items()], chunksize=1)
    print(sum(done), 'tiles of', len(done), 'files agree with those beside them')


if __name__ == '__main__':
    main(*sys.argv[1:])
