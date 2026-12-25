"""Joins the squares into the files of the page.

    python3 tools/light/surfaces/join.py <layout> <public/light/surfaces/NAME> <folder of a square> ...

A cell that several squares have something for becomes one. What the page needs of the shapes themselves goes behind
the cells, and what it needs from the start into `start.gz`.
"""
import gzip
import json
import os
import pickle
import sys

import numpy as np

from layout import Layout
from pack import PAGE, SIDES, corners_bytes, file_of, places_bytes
from samples import PATCH, means

# Corners of bent faces in one part of a file.
PART = 8000
# How many bytes go into one file.
MOST = 200e6


def opened(file):
    raw = gzip.decompress(file)
    long = int.from_bytes(raw[:4], 'little')
    return json.loads(raw[4:4 + long]), raw[8 * -(-(4 + long) // 8):]


def one_of(files, manys):
    """One cell of several. `manys` tells how many samples the shape of a copy has, and how many a shape has."""
    head = dict(places=[], words=[], faces=[], pages=0, masks=0, tiles=[], shared=[])
    parts = {k: [] for k in ('places', 'words', 'faces', 'pages', 'masks')}
    many_of_copy, many_of = manys

    def count(many, runs, level):
        p = np.concatenate([np.arange(a, a + n) for a, n in zip(runs[::2], runs[1::2])])
        return int((-(-np.minimum(PATCH, many - p * PATCH) // 4 ** level)).sum())

    for file in files:
        told, raw = opened(file)
        sizes = dict(
            places=sum(8 * count(many_of(s), runs, level) for s, level, runs, _ in told['places']),
            words=sum(8 * count(many_of_copy(c), runs, level) for c, level, runs in told['words']),
            faces=sum(56 * len(ids) for _, ids in told['faces']),
            pages=8 * PAGE ** 2 * told['pages'], masks=4 * (4 * PAGE) ** 2 * told['masks'],
        )
        assert sum(sizes.values()) == len(raw)
        at = 0
        for k, size in sizes.items():
            parts[k].append(raw[at:at + size])
            at += size
        for *one, page, left, top, mask, a, b in told['tiles']:
            head['tiles'].append([*one, page + head['pages'], left, top, mask + 4 * head['masks'] if mask >= 0 else -1, a, b])
        for k in ('places', 'words', 'faces', 'pages', 'masks'):
            head[k] += told[k]
        head['shared'] += [one for one in told['shared'] if one not in head['shared']]
    return file_of(head, [b for k in ('places', 'words', 'faces', 'pages', 'masks') for b in parts[k]])


def main(home, target, *folders):
    home = Layout(home)
    parts = [pickle.load(open(f'{f}/part.pkl', 'rb')) for f in folders]
    bases = [np.zeros((len(h['M']), len(h['kinds']), 2), '<u4') for h in home.heads]
    where, shared, bent = {}, set(), {}
    for folder, part in zip(folders, parts):
        for *name, a, b in part['cells']:
            where.setdefault(tuple(name), []).append((folder, a, b))
        for si, ci, p, words in part['coarse']:
            bases[si][ci, p] = words
        shared |= part['shared']
        for si, some in part['bent'].items():
            bent.setdefault(si, set()).update(some)
    del parts
    os.makedirs(target, exist_ok=True)
    names, sizes = [], []

    def put(file):
        if not names or sizes[-1] + len(file) > MOST:
            names.append(f'cells{len(names) or ""}.bin')
            sizes.append(0)
            open(f'{target}/{names[-1]}', 'wb').close()
        with open(f'{target}/{names[-1]}', 'ab') as out:
            out.write(file)
        sizes[-1] += len(file)
        return len(names) - 1, sizes[-1] - len(file), sizes[-1]

    def bytes_of(folder, a, b):
        with open(f'{folder}/cells.bin', 'rb') as f:
            f.seek(a)
            return f.read(b - a)

    manys = (lambda c: home.heads[np.searchsorted(home.first, c, 'right') - 1]['many']), (lambda s: home.heads[s]['many'])
    spans, met = [], 0
    for name in sorted(where):
        files = [bytes_of(*one) for one in where[name]]
        met += len(files) > 1
        spans.append([*name, *put(files[0] if len(files) == 1 else one_of(files, manys))])
    light = sum(sizes)
    told = [dict(
        marks=h['marks'], many=h['many'], size=np.round(h['size'], 6).tolist(), low=h['low'].tolist(), high=h['high'].tolist(),
        faces=h['faces'], copies=len(h['M']), kinds=kinds_of(h['kinds'].astype(int)),
    ) for h in home.heads]
    for si in sorted(shared | set(bent)):
        shape, h = home.shape(si), home.heads[si]
        if si in shared:
            at, way = (shape.at / shape.size).astype('f4'), (shape.way * shape.size).astype('f4')
            told[si]['shared'] = put(file_of({}, [places_bytes(h, means(at, l), means(way, l)) for l in range(4)]))
        if si in bent:
            told[si]['bent'] = bent_parts(shape, bent[si], put)
    first = file_of(dict(shapes=told, sides=SIDES, origin=[0, 0], cells=spans, files=names), [
        *[places_bytes(h, h['middles'], h['ways']) for h in home.heads],
        *[h['known'].astype('<f4').tobytes() for h in home.heads],
        *[b.tobytes() for b in bases],
    ])
    open(f'{target}/start.gz', 'wb').write(first)
    print(f'first file {len(first) / 1e6:.2f} MB, {len(spans)} cells {light / 1e6:.1f} MB, {met} of them from several squares,'
          f' of the shapes {(sum(sizes) - light) / 1e6:.1f} MB, {len(names)} files')


def kinds_of(kinds):
    begin = np.flatnonzero(np.diff(kinds, prepend=-1))
    return np.stack([np.diff(np.append(begin, len(kinds))), kinds[begin]], 1).ravel().tolist()


def bent_parts(shape, used, put):
    """The corners of bent faces, in parts that the page fetches as it comes near."""
    out, face = [], 0
    while face < shape.bent:
        first, many, some = face, 0, []
        while face < shape.bent and (not many or many + len(some[-1]['place']) <= PART):
            some.append(corners_of(shape, shape.faces[face]))
            many += len(some[-1]['place'])
            face += 1
        if not used.isdisjoint(range(first, face)):
            out.append([first, *put(file_of([len(one['place']) for one in some], [corners_bytes(one, shape.size) for one in some]))])
    return out


def corners_of(shape, face):
    """What the page is told of the corners of a bent face: places as the shape has them, ways, and how far
    round each lies."""
    i, first = np.unique(shape.I[face['j']], return_index=True)
    round_ = face['uv'][..., 0].ravel()[first] / face['wide'][0] if face['rolled'] else np.zeros(len(i))
    # On a ring the end is the beginning.
    return dict(place=shape.told['P'][i], way=shape.told['N'][i], round=round_ % 1 if face['round'] else round_)


if __name__ == '__main__':
    main(*sys.argv[1:])
