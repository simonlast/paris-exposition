"""Cut traced tiles in squares that load by themselves: python3 squares.py TILES.npz OUTFOLDER

A square is 12 blocks wide (33.6 m at a step of 5 cm), a block 8 cubes. Each block that holds anything
has, for each way a face can look, 16 words of 32 cubes: which cubes hold a tile, how many tiles come
before, and the same for tiles with an edge of the sun. A tile's number is the count of set bits before
it, so empty air costs nothing. A face is looked up a little behind itself, so that one lying on the
border of two cubes has one home.

Each square is one gzipped file: the blocks (u32, 0 = empty), the words (4 x u32), pages of 128 x 128
with 16 x 16 tiles (root of the light, sun), pages with 4 x 4 blocks of 32 x 32 finer suns.
"""
import gzip
import json
import os
import sys

import numpy as np

from look import looks, top

BLOCK, WIDE, PAGE = 8, 12, 128


def homes(cells, axis, ahead, rim, side, dims):
    """Move tiles that lie on the border before them into the cube behind, where that one is free."""
    behind = np.where(ahead, -1, 1)
    deep = rim.mean(1)
    on = np.where(ahead, deep < 0.012, deep > side - 0.012)
    code = lambda c, way: ((c[:, 0] * dims[1] + c[:, 1]) * dims[2] + c[:, 2]) * 6 + way
    way = axis * 2 + ahead
    taken = code(cells, way)
    moved = cells.copy()
    k = np.flatnonzero(on)
    moved[k, axis[k]] += behind[k]
    ok = ((moved[k] >= 0) & (moved[k] < dims)).all(1)
    goal = code(moved[k], way[k])
    _, first = np.unique(goal, return_index=True)
    alone = np.zeros(len(k), bool)
    alone[first] = True
    ok &= alone & ~np.isin(goal, taken)
    moved[k[~ok]] = cells[k[~ok]]
    return moved


def paged(tiles, across):
    """Tiles laid side by side in pages of 128 x 128."""
    n, size = len(tiles), tiles.shape[1]
    pages = -(-n // across**2)
    full = np.zeros((pages * across**2, size, size, 4), 'u1')
    full[:n] = tiles
    full = full.reshape(pages, across, across, size, size, 4).transpose(0, 1, 3, 2, 4, 5)
    return full.reshape(pages, PAGE, PAGE, 4)


def main(source, out):
    z = np.load(source)
    ids, dims, h, lo = z['ids'], z['dims'], float(z['h']), z['lo']
    light = looks(z['T'].astype('f4'))
    edge = np.full(len(ids), -1)
    edge[z['crossed']] = np.arange(len(z['crossed']))
    room, way = ids // 6, ids % 6
    cells = np.stack([room // (dims[1] * dims[2]), room // dims[2] % dims[1], room % dims[2]], 1)
    cells = homes(cells, way // 2, way % 2, z['rim'], 7 * h, dims)
    high = -(-int(dims[1]) // BLOCK)
    square = cells[:, [0, 2]] // (BLOCK * WIDE)
    os.makedirs(out, exist_ok=True)
    listed, held, sent = [], 0, 0
    for x, y in np.unique(square, axis=0):
        mine = np.flatnonzero((square == [x, y]).all(1))
        c = cells[mine] - np.array([x, 0, y]) * BLOCK * WIDE
        b, r = c // BLOCK, c % BLOCK
        block = ((b[:, 0] * high + b[:, 1]) * WIDE + b[:, 2]) * 6 + way[mine]
        bit = (r[:, 0] * BLOCK + r[:, 1]) * BLOCK + r[:, 2]
        order = np.lexsort([bit, block])
        mine, block, bit = mine[order], block[order], bit[order]
        used, slot = np.unique(block, return_inverse=True)
        blocks = np.zeros(WIDE * high * WIDE * 6, 'u4')
        blocks[used] = np.arange(len(used)) + 1
        word = slot * 16 + bit // 32
        flag = np.uint32(1) << (bit % 32).astype('u4')
        crossed = edge[mine] >= 0
        words = np.zeros((len(used) * 16, 4), 'u4')
        for at, some in ((0, slice(None)), (2, crossed)):
            np.bitwise_or.at(words[:, at], word[some], flag[some])
            count = np.bincount(word[some], minlength=len(words))
            words[:, at + 1] = np.cumsum(count) - count
        sun = z['sun'][edge[mine][crossed]]
        full = np.pad(sun, ((0, -len(sun) % 4), (0, 3), (0, 3)), mode='edge') if len(sun) else np.zeros((0, 32, 32), 'u1')
        fine = full.reshape(-1, 4, 32, 32).transpose(0, 2, 3, 1)
        parts = [blocks, words, paged(light[mine], 16), paged(fine, 4)]
        raw = b''.join(p.tobytes() for p in parts)
        packed = gzip.compress(raw, 6)
        name = f'{x}-{y}.bin'
        with open(os.path.join(out, name), 'wb') as file:
            file.write(packed)
        listed.append(dict(at=[int(x), int(y)], file=name, blocks=len(used), pages=len(parts[2]), edges=len(parts[3]), tiles=len(mine)))
        held += len(raw)
        sent += len(packed)
    about = dict(lo=[float(v) for v in lo], step=h, high=high, wide=WIDE, block=BLOCK, top=top, squares=listed)
    with open(os.path.join(out, 'squares.json'), 'w') as file:
        json.dump(about, file)
    print(len(listed), 'squares', len(ids), 'tiles', round(held / 1e6, 1), 'MB held', round(sent / 1e6, 1), 'MB to load')


if __name__ == '__main__':
    main(*sys.argv[1:3])
