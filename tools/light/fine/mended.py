"""Put what heal.py found in the files: python3 mended.py FOLDER HEALED [HEALED...]"""
import glob
import gzip
import io
import json
import multiprocessing as mp
import os
import sys

import numpy as np
from PIL import Image

from check import opened
from layers import LOW, STOPS, WIDE, laid, picture, to_bytes

# A spot changes only where the difference would show.
STOP, SUN = 0.25, 0.3
# What is narrower than a spot of the two finer layers may be this much darker than its sides.
GROOVE = 1.0, 1.0, None


def without_specks(V, more=0.9, line=None):
    """Single dark spots, darker than what lies on both sides of them whichever way one looks.

    A dark line stays, no more than `line` stops darker than its two sides. The black bottom of a groove as wide
    as a brush would otherwise fill a whole spot and come out as a row of dashes; the groove is drawn live."""
    M = V.shape[1]
    P = np.pad(V, ((0, 0), (2, 2), (2, 2)), mode='edge')
    around = lambda dy, dx: P[:, 2 + dy : 2 + dy + M, 2 + dx : 2 + dx + M]
    fill, across = np.full(V.shape, 99.0, 'f4'), np.full(V.shape, -99.0, 'f4')
    for dy, dx in ((0, 1), (1, 0), (1, 1), (1, -1)):
        sides = [np.maximum(around(dy * s, dx * s), around(2 * dy * s, 2 * dx * s)) for s in (-1, 1)]
        fill = np.minimum(fill, np.minimum(*sides))
        # Only straight ways, and only where the tile knows both sides.
        if 0 in (dy, dx) and line is not None:
            both = np.minimum(around(dy, dx), around(-dy, -dx))
            inner = np.zeros(V.shape, bool)
            inner[:, dy : M - dy, dx : M - dx] = True
            across = np.where(inner, np.maximum(across, both), across)
    if line is not None:
        V = np.maximum(V, across - line)
    return np.where(fill - V > more, fill, V)


def calm(V, dim=-2.6):
    """In a dim place few paths find light, and spots differ by chance. There each takes the middle one of nine."""
    P = np.pad(V, ((0, 0), (1, 1), (1, 1)), mode='edge')
    nine = np.stack([P[:, i : i + V.shape[1], j : j + V.shape[2]] for i in range(3) for j in range(3)])
    middle = np.median(nine, 0)
    return np.where(middle < dim, middle, V)


def tiles(grey, size, count):
    """A picture of tiles side by side, tile by tile."""
    high, wide = grey.shape[0] // size, grey.shape[1] // size
    return grey.reshape(high, size, wide, size).transpose(0, 2, 1, 3).reshape(-1, size, size)[:count]


def seconds(layer, head, own, faces):
    """Second faces (heal.py) get their tiles at the end, and blocks of their own that name them."""
    count, ground, high = int(head[0]), int(head[2]), int(head[3])
    table, words, second = opened(np.frombuffer(gzip.decompress(own[0]), 'u4'), -(-WIDE * high * WIDE * 6 // 4) * 4)
    words, second = words.reshape(-1, 16, 4), second.copy()
    if faces:
        block, way, bit, cut, V = (np.concatenate([f[i] for f in faces]) for i in range(5))
        at = (((block[:, 0] % WIDE) * high + block[:, 1] - ground) * WIDE + block[:, 2] % WIDE) * 6 + way
        home = table[at].astype(int) - 1
        # Two squares can have looked at the same tile of the widest layer.
        name = (home * 4 + cut) * 512 + bit
        name, k = np.unique(name, return_index=True)
        V = V[k].astype('f4')
        blocks, slot = np.unique(name // 512, return_inverse=True)
        bit = name % 512
        fresh = np.zeros((len(blocks), 16, 4), 'u4')
        np.bitwise_or.at(fresh[..., 0], (slot, bit // 32), np.uint32(1) << (bit % 32).astype('u4'))
        each = np.bitwise_count(fresh[..., 0]).astype('i8').ravel()
        fresh[..., 1] = (count + np.cumsum(each) - each).reshape(-1, 16)
        assert (second[blocks // 4, blocks % 4] == 0).all()
        second[blocks // 4, blocks % 4] = len(words) + 1 + np.arange(len(blocks))
        words, second = np.concatenate([words, fresh]), np.concatenate([second, np.zeros((len(blocks), 4), 'u4')])
        grey = lambda b: np.array(Image.open(io.BytesIO(b)).convert('L'))
        across = min(512, count + len(k))
        side = lambda old, size, new: laid(np.concatenate([tiles(old, size, count), new]), across)[..., 0]
        third = np.array([0, 2, 5, 7])
        small = V[:, third][:, :, third]
        plain = np.full(small.shape[:3], 128, 'u1')
        hue = np.split(grey(own[3]), 4)
        new = to_bytes(small[..., 2] / 2.5), to_bytes(small[..., 3] / 2.5), plain, plain
        own[1] = picture(side(grey(own[1]), 8, to_bytes((calm(without_specks(V[..., 1], line=GROOVE[layer])) - LOW) / STOPS)))
        own[2] = picture(side(grey(own[2]), 8, to_bytes(V[..., 0])))
        own[3] = picture(np.concatenate([side(h, 4, n) for h, n in zip(hue, new)]), 92)
        head[0] = count + len(k)
    own[0] = gzip.compress(table.tobytes() + np.concatenate([second[:, None], words], 1).tobytes(), 9, mtime=0)


def mend(job):
    file, layer, parts, faces = job
    with open(file, 'rb') as f:
        raw = f.read()
    head = np.frombuffer(raw[:36], 'u4').copy()
    own, start = [], 36
    for size in head[4:]:
        own.append(raw[start : start + size])
        start += size
    changed = mended(layer, own, parts) if parts else (0, 0)
    seconds(layer, head, own, faces)
    head[4:] = [len(p) for p in own]
    with open(file, 'wb') as f:
        f.write(head.tobytes() + b''.join(own))
    new = sum(len(f[0]) for f in faces)
    return layer, *map(int, os.path.basename(file)[2:-5].split('-')), *changed, new, int(head[0]), sum(map(len, own))


def mended(layer, own, parts):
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
    clean = calm(without_specks(blocks / 255 * STOPS + LOW, line=GROOVE[layer]))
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
    return int(other.sum()), int(turned.sum())


def main(folder, *healed):
    found, faces = {}, {}
    # A square that was looked at again after a later trace counts only as it was seen last.
    last = {os.path.basename(f): f for h in healed for f in glob.glob(f'{h}/**/heal-*.npz', recursive=True)}
    for file in sorted(last.values()):
        z = np.load(file)
        own = [int(n) for n in os.path.basename(file)[5:-4].split('-')]
        for layer in range(3):
            mine = lambda at: tuple(np.array(at) * 2**layer // 2) == ((own[0], own[1]) if layer < 2 else (own[0] // 2 * 2, own[1] // 2 * 2))
            if f'{layer}-more-block' in z:
                parts = [z[f'{layer}-more-{key}'] for key in ('block', 'way', 'bit', 'slice', 'V')]
                square = parts[0][:, [0, 2]] // WIDE
                for at in np.unique(square, axis=0):
                    if mine(at):
                        k = np.flatnonzero((square == at).all(1))
                        faces.setdefault((layer, *map(int, at)), []).append([r[k] for r in parts])
            if f'{layer}-x' not in z:
                continue
            x, y, *rest = (z[f'{layer}-{key}'] for key in ('x', 'z', 'tile', 'edge', 'V', 'lit'))
            for at in np.unique(np.stack([x, y], 1), axis=0):
                # A face on the very border may name a tile next door, which a later trace has numbered anew.
                if not mine(at):
                    continue
                k = np.flatnonzero((x == at[0]) & (y == at[1]))
                found.setdefault((layer, *map(int, at)), []).append([r[k] for r in rest])
    with open(f'{folder}/fine.json') as file:
        plan = json.load(file)
    # Every file, as the page wants room for second faces in each.
    squares = [tuple(row[:3]) for row in plan['squares'] if row[0] < 3]
    jobs = [('{}/{}-{}-{}.fine'.format(folder, *at), at[0], found.get(at, []), faces.get(at, [])) for at in squares]
    with mp.Pool(4) as pool:
        done = pool.map(mend, jobs, chunksize=1)
    size = {d[:3]: d[-2:] for d in done}
    for row in plan['squares']:
        row[3], row[5] = size.get(tuple(row[:3]), (row[3], row[5]))
    with open(f'{folder}/fine.json', 'w') as file:
        json.dump(plan, file)
    for layer in range(3):
        mine = [d for d in done if d[0] == layer]
        print('layer', layer, len(mine), 'files,', sum(d[3] for d in mine), 'spots of light and', sum(d[4] for d in mine), 'of sun changed,', sum(d[5] for d in mine), 'second faces,', sum(d[6] for d in mine), 'tiles')


if __name__ == '__main__':
    main(*sys.argv[1:])
