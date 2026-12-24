"""Cut traced tiles in three layers of squares that load by themselves:
python3 layers.py OUTFOLDER LAYER=TILES.npz ...

Layer 0 has a spot each 5 cm, layer 1 each 10, layer 2 each 20. A finer tile is kept only where it
says something that the coarser one does not. A square is 12 blocks wide, a block 8 cubes, a cube 7
steps, all counted from one corner of the whole fair, so that squares traced apart fit together.

Each block that holds anything has, for each way a face can look, 16 words of 32 cubes: which cubes
hold a tile, how many tiles come before, and the same for tiles with an edge of the sun. A tile's
number is the count of set bits before it, so empty air costs nothing.

One file a square: its numbers, the index (gzipped), then pictures in WebP: how bright (the logarithm)
and how much sun (8 x 8 spots a tile), colour and direction (4 x 4 spots, four pictures below each
other), and the edges of the sun (32 x 32 spots, four pictures below each other).
"""
import gzip
import io
import json
import os
import sys

import numpy as np
from PIL import Image

from look import light

BLOCK, WIDE = 8, 12
# The corner that all layers count from, and the size of the finest cube.
ORIGIN, SIDE = np.array([-816.0, -11.7, -800.0]), 0.35
# The ground of the fair with its gates: x, z, x, z. The river between the quays is part of it.
GROUND = [-420.0, -260.0, 330.0, 520.0]
# Brightness runs over nine stops up to 4 times the open sky.
LOW, STOPS = -7.0, 9.0
LUMA = np.array([0.2126, 0.7152, 0.0722], 'f4')
# A cube is cut into this many slices along the way its face looks, and a slice may hold a face of its own.
SLICES = 4


def opened(index, table):
    """The table of blocks, the words of each and its second faces. Old files have none of these."""
    blocks, most = index[table:], int(index[:table].max(initial=0))
    if len(blocks) == most * 64:
        return index[:table], blocks.reshape(-1, 4), np.zeros((most, 4), 'u4')
    blocks = blocks.reshape(-1, 17, 4)
    return index[:table], blocks[:, 1:].reshape(-1, 4), blocks[:, 0]


def values(T):
    """Sun, logarithm of the brightness, red and blue against it, direction."""
    e = np.maximum(light(T[..., 1:7]), 2.0**LOW)
    y = e @ LUMA
    way = T[..., 7:10] if T.shape[-1] > 7 else np.zeros((*T.shape[:-1], 3), 'f4')
    return np.concatenate([T[..., :1], np.log2(y)[..., None], e[..., :1] / y[..., None], e[..., 2:] / y[..., None], way], -1)


def parted(ids, dims):
    r = ids // 6
    return np.stack([r // (dims[1] * dims[2]), r // dims[2] % dims[1], r % dims[2]], 1), ids % 6


def said(cells, way, coarse, V):
    """What the layer above says at the spots of these tiles, and whether it says anything."""
    c2, w2, V2 = coarse
    code = lambda c, w: (((c[:, 0].astype('i8') << 14 | c[:, 1]) << 14) | c[:, 2]) * 6 + w
    keys = code(c2, w2)
    order = np.argsort(keys)
    at = np.searchsorted(keys[order], code(cells // 2, way)).clip(0, len(keys) - 1)
    k = order[at]
    known = keys[k] == code(cells // 2, way)
    n, axis = np.arange(len(cells)), way // 2
    first, second = np.where(axis == 0, 1, 0), np.where(axis == 2, 1, 2)
    out = np.empty_like(V)
    for a in range(0, len(n), 20000):
        s = slice(a, a + 20000)
        B = V2[k[s]]
        u = ((cells[n[s], first[s]] % 2)[:, None] * 7 + np.arange(8)) / 2
        v = ((cells[n[s], second[s]] % 2)[:, None] * 7 + np.arange(8)) / 2
        i, j = np.minimum(u.astype(int), 6), np.minimum(v.astype(int), 6)
        f, g = (u - i)[:, None, :, None], (v - j)[:, :, None, None]
        m = np.arange(len(B))[:, None, None]
        J, I = j[:, :, None], i[:, None, :]
        out[s] = (B[m, J, I] * (1 - f) + B[m, J, I + 1] * f) * (1 - g) + (B[m, J + 1, I] * (1 - f) + B[m, J + 1, I + 1] * f) * g
    return out, known


def needed(V, say, known):
    e = np.abs(say - V)
    n = lambda x, most: x.reshape(len(e), -1).sum(1) > most
    return ~known | n(e[..., 1] > 0.05, 3) | n(e[..., 0] > 0.06, 1) | n(e[..., 2:4] > 0.08, 6) | n(e[..., 4:7] > 0.12, 12)


def picture(a, quality=None):
    """Without a quality nothing is lost. A lossy picture smooths its blocks into each other, and dark
    tiles then ran up to three spots into bright ones that only happen to lie beside them in the file."""
    file = io.BytesIO()
    how = dict(lossless=True, quality=60) if quality is None else dict(quality=quality)
    Image.fromarray(a).save(file, 'WEBP', method=4, **how)
    return file.getvalue()


def laid(tiles, across, high=None):
    """Tiles side by side in rows."""
    n, size = len(tiles), tiles.shape[1]
    rows = max(1, -(-n // across))
    full = np.zeros((rows * across, size, size, *tiles.shape[3:]), 'u1')
    full[:n] = tiles
    return full.reshape(rows, across, size, size, -1).transpose(0, 2, 1, 3, 4).reshape(rows * size, across * size, -1)


def to_bytes(x):
    return (np.clip(x, 0, 1) * 255 + 0.5).astype('u1')


def write(out, layer, cells, way, V, edge, suns):
    """`cells` count from the corner of the fair, in cubes of this layer."""
    blocks = cells // BLOCK
    square = blocks[:, [0, 2]] // WIDE
    listed = []
    axis = way // 2
    first, second = np.where(axis == 0, 1, 0), np.where(axis == 2, 1, 2)
    third = [round(7 * i / 3) for i in range(4)]
    for x, z in np.unique(square, axis=0):
        mine = np.flatnonzero((square == [x, z]).all(1))
        b, r = blocks[mine] - np.array([x * WIDE, 0, z * WIDE]), cells[mine] % BLOCK
        ground = int(b[:, 1].min())
        high = int(b[:, 1].max()) - ground + 1
        block = ((b[:, 0] * high + b[:, 1] - ground) * WIDE + b[:, 2]) * 6 + way[mine]
        bit = (r[:, 0] * BLOCK + r[:, 1]) * BLOCK + r[:, 2]
        order = np.lexsort([bit, block])
        mine, block, bit = mine[order], block[order], bit[order]
        used, slot = np.unique(block, return_inverse=True)
        table = np.zeros(-(-WIDE * high * WIDE * 6 // 4) * 4, 'u4')
        table[used] = np.arange(len(used)) + 1
        word = slot * 16 + bit // 32
        flag = np.uint32(1) << (bit % 32).astype('u4')
        crossed = edge[mine] >= 0
        words = np.zeros((len(used) * 16, 4), 'u4')
        for at, some in ((0, slice(None)), (2, crossed)):
            np.bitwise_or.at(words[:, at], word[some], flag[some])
            count = np.bincount(word[some], minlength=len(words))
            words[:, at + 1] = np.cumsum(count) - count
        v = V[mine]
        n = np.arange(len(mine))
        # Fewer tiles than a row make a narrower picture.
        across = min(512, len(mine))
        bright = laid(to_bytes((v[..., 1] - LOW) / STOPS), across)[..., 0]
        sun = laid(to_bytes(v[..., 0]), across)[..., 0]
        small = v[:, third][:, :, third]
        turn = [np.take_along_axis(small[..., 4:7], o[mine][:, None, None, None], 3)[..., 0] for o in (first, second)]
        # 128 is no direction at all, exactly.
        turned = [np.rint(np.clip(t, -1, 1) * 127 + 128).astype('u1') for t in turn]
        hue = np.concatenate([laid(q, across)[..., 0] for q in (to_bytes(small[..., 2] / 2.5), to_bytes(small[..., 3] / 2.5), *turned)])
        own = suns[edge[mine][crossed]]
        parts = [gzip.compress(table.tobytes() + words.tobytes(), 9), picture(bright), picture(sun), picture(hue, 92)]
        if len(own):
            full = np.pad(own, ((0, -len(own) % 4), (0, 3), (0, 3)), mode='edge').reshape(-1, 4, 32, 32).transpose(0, 2, 3, 1)
            sheet = laid(full, min(128, len(full)))
            parts.append(picture(np.concatenate([sheet[..., i] for i in range(4)])))
        name = f'{layer}-{x}-{z}.fine'
        head = [len(mine), len(own), ground, high, *[len(p) for p in parts], *[0] * (5 - len(parts))]
        with open(os.path.join(out, name), 'wb') as file:
            file.write(np.array(head, 'u4').tobytes() + b''.join(parts))
        size = sum(map(len, parts))
        held = len(table) * 4 + words.nbytes + len(mine) * 192 + -(-len(own) // 4) * 4096
        listed.append(dict(at=[layer, int(x), int(z)], tiles=len(mine), edges=len(own), bytes=size, held=held, parts=[len(p) for p in parts]))
    return listed


def main(out, *given):
    os.makedirs(out, exist_ok=True)
    layers = {int(g.split('=')[0]): g.split('=')[1] for g in given}
    above, listed, within = None, [], [1e9, 1e9, -1e9, -1e9]
    for layer in sorted(layers, reverse=True):
        z = np.load(layers[layer])
        ids, dims = z['ids'], z['dims'].astype('i8')
        side = SIDE * 2**layer
        assert abs(float(z['h']) * 7 - side) < 1e-4
        for i, a in ((0, 0), (1, 2)):
            within[i] = min(within[i], float(z['lo'][a]))
            within[i + 2] = max(within[i + 2], float(z['lo'][a] + dims[a] * side))
        shift = (z['lo'] - ORIGIN) / side
        assert np.abs(shift - np.rint(shift)).max() < 0.01, 'The place does not lie on the cubes of the fair'
        cells, way = parted(ids, dims)
        cells = cells + np.rint(shift).astype('i8')
        V = values(z['T'].astype('f4'))
        edge = np.full(len(ids), -1)
        edge[z['crossed']] = np.arange(len(z['crossed']))
        keep = np.ones(len(ids), bool)
        if above is not None:
            say, known = said(cells, way, above, V)
            keep = needed(V, say, known) | (edge >= 0)
        if 'seen' in z.files:
            keep &= z['seen']
        k = np.flatnonzero(keep)
        mine = write(out, layer, cells[k], way[k], V[k], edge[k], z['sun'])
        listed += mine
        add = lambda key: sum(s[key] for s in mine)
        print('layer', layer, 'tiles', len(k), 'of', len(ids), 'edges', add('edges'), 'to load', round(add('bytes') / 1e6, 2), 'MB', 'held', round(add('held') / 1e6, 1), 'MB', [round(sum(s['parts'][i] for s in mine if len(s['parts']) > i) / 1e6, 2) for i in range(5)], flush=True)
        above = cells, way, V
    # The places of 67 m that this fills. The page lets the light end softly at the rim of all of them.
    x0, z0, x1, z1 = (int(round((v - ORIGIN[a]) / (SIDE * 2 * BLOCK * WIDE))) for v, a in zip(within, (0, 2, 0, 2)))
    traced = [[x, z] for x in range(x0, x1) for z in range(z0, z1)]
    with open(os.path.join(out, 'fine.json'), 'w') as file:
        json.dump(dict(origin=ORIGIN.tolist(), side=SIDE, low=LOW, stops=STOPS, within=within, traced=traced, squares=[[*s['at'], s['tiles'], s['edges'], s['bytes']] for s in listed]), file)


if __name__ == '__main__':
    main(*sys.argv[1:])
