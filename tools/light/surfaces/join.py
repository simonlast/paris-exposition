"""Joins the squares into the files of the page.

    python3 tools/light/surfaces/join.py <layout> <public/light/surfaces/NAME> <folder of a square> ...

A cell that several squares have something for becomes one. What the page needs of the shapes themselves goes behind
the cells, and what it needs from the start into `start.gz`. What each patch looks like from afar goes into one part
for each neighbourhood, which the page fetches from near to far.
"""
import gzip
import hashlib
import json
import os
import pickle
import sys
import zlib

import numpy as np

import afar
from layout import Layout
from pack import PAGE, SIDES, corners_bytes, file_of, places_bytes
from samples import PATCH, means

# Corners of bent faces in one part of a file.
PART = 8000
# How many bytes go into one file.
MOST = 200e6
# How large a neighbourhood is, and from which size on a copy belongs to them all, in metres.
SIDE, LARGE = 128, 40


def opened(file):
    raw = gzip.decompress(file)
    long = int.from_bytes(raw[:4], 'little')
    return json.loads(raw[4:4 + long]), raw[8 * -(-(4 + long) // 8):]


def named_by(path):
    with open(path, 'rb') as f:
        return hashlib.file_digest(f, 'sha256').hexdigest()[:20]


def head_of(file):
    """Only the list a file begins with, without unpacking what lies behind it."""
    undo, raw, given = zlib.decompressobj(31), b'', 0
    while True:
        raw += undo.decompress(undo.unconsumed_tail or file[given:given + 65536], 1 << 20)
        given += 65536 if not undo.unconsumed_tail else 0
        long = 4 + int.from_bytes(raw[:4], 'little') if len(raw) > 4 else 5
        if len(raw) >= long:
            return json.loads(raw[4:long])


def copies_in(head):
    return {c for k in ('words', 'faces', 'tiles') for c, *_ in head[k]}


def sizes_of(told, many_of, many_of_copy):
    """How many bytes each entry of a cell has behind its list, in the order in which they lie there."""
    def count(many, runs, level):
        p = np.concatenate([np.arange(a, a + n) for a, n in zip(runs[::2], runs[1::2])])
        return int((-(-np.minimum(PATCH, many - p * PATCH) // 4 ** level)).sum())

    return dict(
        places=[8 * count(many_of(s), runs, level) for s, level, runs, _ in told['places']],
        words=[8 * count(many_of_copy(c), runs, level) for c, level, runs in told['words']],
        faces=[56 * len(ids) for _, ids in told['faces']],
        pages=[8 * PAGE ** 2] * told['pages'], masks=[4 * (4 * PAGE) ** 2] * told['masks'],
    )


def one_of(files, manys):
    """One cell of several. `manys` tells how many samples the shape of a copy has, and how many a shape has."""
    head = dict(places=[], words=[], faces=[], pages=0, masks=0, tiles=[], shared=[])
    parts = {k: [] for k in ('places', 'words', 'faces', 'pages', 'masks')}
    many_of_copy, many_of = manys

    for file in files:
        told, raw = opened(file)
        sizes = {k: sum(v) for k, v in sizes_of(told, many_of, many_of_copy).items()}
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


def tight(file, manys):
    """The same cell with its words and pages told only as finely as anybody can see, and number by number, each as its
    difference to the one before. A third smaller. The sun and its masks stay out, half of a cell under trees, as the page
    draws the sun live. src/light/cells.ts reads both ways."""
    head, raw = opened(file)
    sizes = {k: sum(v) for k, v in sizes_of(head, manys[1], manys[0]).items()}
    head |= dict(masks=0, tiles=[one[:8] for one in head['tiles']])
    parts, at = {}, 0
    for k, size in sizes.items():
        parts[k] = raw[at:at + size]
        at += size
    a, b = np.frombuffer(parts['words'], '<u4').reshape(-1, 2).T.astype('i8')
    b &= 0xffffff
    out = []
    for v, whole, most in ((a & 4095, 4095, 1023), (a >> 12 & 1023, 1023, 127), (a >> 22, 1023, 127), *[(b >> k & 255, 255, 63) for k in (0, 8, 16, 24)]):
        steps = np.diff(np.round(v * most / whole).astype('i8'), prepend=0)
        out += bytes_of(steps, 2 if most > 255 else 1)
    pages = afar.unpacked(np.frombuffer(parts['pages'], 'u1').reshape(-1, 4, PAGE, PAGE)).reshape(-1, 2, PAGE, PAGE, 4)
    pages[:, 1, ..., 3] = 0
    shown = []
    for which, channel, most in (*[(0, c, m) for c, m in enumerate((255, 127, 127))], *[(1, c, 63) for c in range(4)]):
        v = np.round(pages[:, which, ..., channel] * (most / 255)).astype('u1')
        steps = v.copy()
        steps[:, :, 1:] = v[:, :, 1:] - v[:, :, :-1]
        steps[:, 1:, 0] = v[:, 1:, 0] - v[:, :-1, 0]
        shown.append(steps.tobytes())
    return file_of({**head, 'tight': 1}, [parts['places'], *out, parts['faces'], *shown])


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

    def read(folder, a, b):
        with open(f'{folder}/cells.bin', 'rb') as f:
            f.seek(a)
            return f.read(b - a)

    manys = (lambda c: home.heads[np.searchsorted(home.first, c, 'right') - 1]['many']), (lambda s: home.heads[s]['many'])
    spans, met, named = [], 0, {}
    far = afar.Afar(home)
    for name in sorted(where):
        files = [read(*one) for one in where[name]]
        if name[0] == 4:
            for file in files:
                far.add(*opened(file))
            continue
        met += len(files) > 1
        spans.append([*name, *put(tight(files[0] if len(files) == 1 else one_of(files, manys), manys))])
        for file in files:
            named.setdefault(name, set()).update(copies_in(head_of(file)))
    for name, head, file in far.cells():
        spans.append([*name, *put(tight(file, manys))])
        named[name] = copies_in(head)
    del far
    light = sum(sizes)
    wheres, places, common = neighbourhoods(home, bases, sorted(set().union(*named.values())))
    sides = [[*(place or [None, None]), *put(neighbourhood(home, bases, some, common if place is None else own))]
             for place, some, own in places]
    around = sum(sizes) - light
    needs = {}
    for span in spans:
        key = tuple(sorted({int(wheres[c]) for c in named[tuple(span[:3])]}))
        span.append(needs.setdefault(key, len(needs)))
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
    # Each file is named by what is in it, so what a visitor has kept stays right for ever.
    for i, name in enumerate(names):
        names[i] = named_by(f'{target}/{name}') + '.light'
        os.replace(f'{target}/{name}', f'{target}/{names[i]}')
    first = file_of(dict(
        shapes=told, sides=[*SIDES[:4], *afar.SIDES], origin=[0, 0], cells=spans, files=names,
        near=dict(side=SIDE, all=sides, needs=[list(key) for key in needs]),
    ), [])
    open(f'{target}/start.gz', 'wb').write(first)
    # What src/baked/surfaces.json calls `start`.
    print('start', named_by(f'{target}/start.gz') + '.light')
    print(f'first file {len(first) / 1e6:.2f} MB, {len(spans)} cells {light / 1e6:.1f} MB, {met} of them from several squares,'
          f' {len(sides)} neighbourhoods {around / 1e6:.2f} MB,'
          f' of the shapes {(sum(sizes) - light - around) / 1e6:.1f} MB, {len(names)} files')


def neighbourhoods(home, bases, named):
    """Which neighbourhood each copy belongs to that has light, and for each its place, its copies, and the shapes
    that stand nowhere else. The first has the large copies, and the places of shapes that several have."""
    wheres = np.full(home.first[-1], -1)
    lit = np.zeros(len(wheres), bool)
    lit[named] = True
    for si, base in enumerate(bases):
        lit[home.first[si]:home.first[si + 1]] |= base.any((1, 2))
    known = np.concatenate([h['known'] for h in home.heads])
    wide = np.concatenate([h['wide'] for h in home.heads])
    square = np.floor(known[:, [0, 2]] / SIDE).astype(int)
    names = np.unique(square[lit & (wide < LARGE)], axis=0)
    places = [[None, np.flatnonzero(lit & (wide >= LARGE)), set()]]
    for name in names:
        places.append([name.tolist(), np.flatnonzero(lit & (wide < LARGE) & (square == name).all(1)), set()])
    for i, (_, some, _) in enumerate(places):
        wheres[some] = i
    common = set()
    for si in range(len(bases)):
        there = np.unique(wheres[home.first[si]:home.first[si + 1]])
        there = there[there >= 0]
        if len(there) == 1 and there[0]:
            places[there[0]][2].add(si)
        elif len(there):
            common.add(si)
    return wheres, places, common


def neighbourhood(home, bases, copies, own):
    """Each copy with its number, by what it is known, and its patches. Byte by byte, as differences to the one before."""
    shape = np.searchsorted(home.first, copies, 'right') - 1
    kinds, many = np.unique(shape, return_counts=True)
    number = copies - home.first[shape]
    step = np.where(np.diff(shape, prepend=-1), number, np.diff(number, prepend=0))
    known = np.concatenate([np.zeros((0, 3)), *[home.heads[s]['known'][number[shape == s]] for s in kinds]])
    at = np.round((known + 16384) / .002).astype('<i8')
    words = np.concatenate([np.zeros((0, 2), 'u4'), *[whole(bases[s][n]) for s, n in zip(shape, number)]])
    a, b = words.T
    rough = [
        (a & 4095) * 255 / 4095, (a >> 12 & 1023) * 127 / 1023, (a >> 22) * 127 / 1023,
        *[(b >> k & 255) * 63 / 255 for k in (0, 8, 16, 24)],
    ]
    own = sorted(own)
    head = dict(shapes=np.stack([kinds, many], 1).tolist(), own=own)
    return file_of(head, [
        *bytes_of(step, 2), *[row for k in range(3) for row in bytes_of(at[:, k], 3)],
        *[np.diff(np.round(v).astype(int), prepend=0).astype('u1').tobytes() for v in rough],
        *[places_bytes(home.heads[s], home.heads[s]['middles'], home.heads[s]['ways']) for s in own],
    ])


def bytes_of(numbers, many):
    return [(numbers >> 8 * k & 255).astype('u1').tobytes() for k in range(many)]


def whole(words):
    """Patches that nobody sees say the same as the one before, and never that it is dark there."""
    there = words.any(1)
    if not there.any():
        return words
    last = np.maximum.accumulate(np.where(there, np.arange(len(words)), -1))
    return words[np.where(last < 0, np.argmax(there), last)]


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
