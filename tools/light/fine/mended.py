"""Put what heal.py found in the files: python3 mended.py FOLDER HEALED [HEALED...]"""
import glob
import io
import json
import multiprocessing as mp
import os
import sys

import numpy as np
from PIL import Image

from layers import LOW, STOPS, picture, to_bytes

# A spot changes only where the difference would show.
STOP, SUN = 0.5, 0.3


def without_specks(V, more=0.9):
    """Single dark spots, darker than what lies on both sides of them whichever way one looks. A dark line stays."""
    M = V.shape[1]
    P = np.pad(V, ((0, 0), (2, 2), (2, 2)), mode='edge')
    around = lambda dy, dx: P[:, 2 + dy : 2 + dy + M, 2 + dx : 2 + dx + M]
    fill = np.full(V.shape, 99.0, 'f4')
    for dy, dx in ((0, 1), (1, 0), (1, 1), (1, -1)):
        sides = [np.maximum(around(dy * s, dx * s), around(2 * dy * s, 2 * dx * s)) for s in (-1, 1)]
        fill = np.minimum(fill, np.minimum(*sides))
    return np.where(fill - V > more, fill, V)


def calm(V, dim=-2.6):
    """In a dim place few paths find light, and spots differ by chance. There each takes the middle one of nine."""
    P = np.pad(V, ((0, 0), (1, 1), (1, 1)), mode='edge')
    nine = np.stack([P[:, i : i + V.shape[1], j : j + V.shape[2]] for i in range(3) for j in range(3)])
    middle = np.median(nine, 0)
    return np.where(middle < dim, middle, V)


def mend(job):
    file, layer, parts = job
    with open(file, 'rb') as f:
        raw = f.read()
    head = np.frombuffer(raw[:36], 'u4').copy()
    own, start = [], 36
    for size in head[4:]:
        own.append(raw[start : start + size])
        start += size
    grey = lambda b: np.array(Image.open(io.BytesIO(b)).convert('L')) if len(b) else None
    bright, sun, hue, edge = map(grey, own[1:])
    tile, line, V, lit = (np.concatenate([p[i] for p in parts]) for i in range(4))
    V = V.astype('f4')
    row = bright.shape[1] // 8
    at = np.arange(8)
    Y, X = (tile // row * 8)[:, None, None] + at[:, None], (tile % row * 8)[:, None, None] + at
    was = bright[Y, X] / 255 * STOPS + LOW, sun[Y, X] / 255
    # In the wide cubes of the coarser layers a wall shares its tile with what stands a step before or
    # behind it. A few darker spots there belong to that and would be stains on the wall.
    darker = was[0] - V[..., 1]
    other = np.abs(darker) > STOP
    if layer:
        other &= (darker < 0) | (other.mean((1, 2)) > 0.25)[:, None, None]
    # A tile that is wrong in many places is taken whole, or its spots would not go together.
    other |= (other.mean((1, 2)) > 0.25)[:, None, None]
    turned = lit & (np.abs(V[..., 0] - was[1]) > SUN)
    bright[Y, X] = np.where(other, to_bytes((V[..., 1] - LOW) / STOPS), bright[Y, X])
    sun[Y, X] = np.where(turned, to_bytes(V[..., 0]), sun[Y, X])
    all_, blocks = len(bright) // 8, bright.reshape(len(bright) // 8, 8, row, 8).transpose(0, 2, 1, 3).reshape(-1, 8, 8)
    clean = calm(without_specks(blocks / 255 * STOPS + LOW))
    bright = to_bytes((clean - LOW) / STOPS).reshape(all_, row, 8, 8).transpose(0, 2, 1, 3).reshape(bright.shape)
    # Colour and direction have every second spot, four pictures below each other.
    third = np.array([0, 2, 5, 7])
    tall, across = hue.shape[0] // 4, hue.shape[1] // 4
    y, x = (tile // across * 4)[:, None, None] + np.arange(4)[:, None], (tile % across * 4)[:, None, None] + np.arange(4)
    small, of = V[:, third][:, :, third], other[:, third][:, :, third]
    for i in (0, 1):
        hue[y + i * tall, x] = np.where(of, to_bytes(small[..., 2 + i] / 2.5), hue[y + i * tall, x])
    for i in (2, 3):
        # Which way it comes from is not worth a second trace: from all sides.
        hue[y + i * tall, x] = np.where(of, 128, hue[y + i * tall, x])
    k = np.flatnonzero((line >= 0) & turned.any((1, 2)))
    if edge is not None and len(k):
        near = np.minimum(np.rint(np.arange(32) / 4).astype(int), 7)
        tall, across = edge.shape[0] // 4, edge.shape[1] // 32
        s, part = line[k] // 4, line[k] % 4
        y, x = (part * tall + s // across * 32)[:, None, None] + np.arange(32)[:, None], (s % across * 32)[:, None, None] + np.arange(32)
        edge[y, x] = np.where(turned[k][:, near][:, :, near], to_bytes(V[k][:, near][:, :, near][..., 0]), edge[y, x])
    own[1:4] = picture(bright), picture(sun), picture(hue, 92)
    if edge is not None:
        own[4] = picture(edge)
    head[4:] = [len(p) for p in own]
    with open(file, 'wb') as f:
        f.write(head.tobytes() + b''.join(own))
    return layer, *map(int, os.path.basename(file)[2:-5].split('-')), int(other.sum()), int(turned.sum()), sum(map(len, own))


def main(folder, *healed):
    found = {}
    # A square that was looked at again after a later trace counts only as it was seen last.
    last = {os.path.basename(f): f for h in healed for f in glob.glob(f'{h}/**/heal-*.npz', recursive=True)}
    for file in sorted(last.values()):
        z = np.load(file)
        own = [int(n) for n in os.path.basename(file)[5:-4].split('-')]
        for layer in range(3):
            if f'{layer}-x' not in z:
                continue
            x, y, *rest = (z[f'{layer}-{key}'] for key in ('x', 'z', 'tile', 'edge', 'V', 'lit'))
            for at in np.unique(np.stack([x, y], 1), axis=0):
                # A face on the very border may name a tile next door, which a later trace has numbered anew.
                if tuple(at * 2**layer // 2) != ((own[0], own[1]) if layer < 2 else (own[0] // 2 * 2, own[1] // 2 * 2)):
                    continue
                k = np.flatnonzero((x == at[0]) & (y == at[1]))
                found.setdefault((layer, *map(int, at)), []).append([r[k] for r in rest])
    jobs = [(f'{folder}/{l}-{x}-{z}.fine', l, parts) for (l, x, z), parts in found.items()]
    with mp.Pool(4) as pool:
        done = pool.map(mend, jobs, chunksize=1)
    size = {(l, x, z): s for l, x, z, _, _, s in done}
    with open(f'{folder}/fine.json') as file:
        plan = json.load(file)
    for row in plan['squares']:
        row[5] = size.get(tuple(row[:3]), row[5])
    with open(f'{folder}/fine.json', 'w') as file:
        json.dump(plan, file)
    for layer in range(3):
        mine = [d for d in done if d[0] == layer]
        print('layer', layer, len(mine), 'files,', sum(d[3] for d in mine), 'spots of light and', sum(d[4] for d in mine), 'of sun changed')


if __name__ == '__main__':
    main(*sys.argv[1:])
