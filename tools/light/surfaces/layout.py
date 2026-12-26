"""Lays out the samples and pictures of every shape, once for the whole fair, so that each square finds the same.

    python3 tools/light/surfaces/layout.py <shapes> <eyes.npy> <folder> [<older folder>]

`eyes` are all places where a visitor can stand. Writes `layout.bin`, every shape as demand.py has it, and
`layout.pkl`, which says where in it each lies, where its copies stand and what the page knows it by. A shape that
an older layout has keeps its samples and faces, so that light traced for those still fits (changes.py).
"""
import hashlib
import pickle
import sys
import time
import zlib
from multiprocessing import Pool
from types import SimpleNamespace

import numpy as np
from scipy.spatial import cKDTree

from demand import Shape, in_metres
from samples import means
from shapes import marks_of, moved, shapes

MARK = np.array([.31, .47, .73])


def begin(eyes, older):
    global TREE, OLDER, KNOWN
    TREE = cKDTree(np.load(eyes))
    OLDER, KNOWN = older and Layout(older[0]), older and older[1]


def gist_of(shape):
    """What only a shape with the same triangles and the same size has."""
    gist = hashlib.md5()
    for a, kind in ((shape.told['P'], 'f4'), (shape.told['N'], 'f4'), (shape.I, 'i4'), (np.round(shape.size, 5), 'f4')):
        gist.update(np.ascontiguousarray(a, kind))
    return gist.hexdigest()


def laid_of(shape):
    """And only one whose samples lie in the same places and order."""
    return gist_of(shape) + hashlib.md5(np.ascontiguousarray(shape.at, 'f4')).hexdigest()


def gist_in(i):
    return gist_of(OLDER.shape(i))


def rows(M):
    return [m.tobytes() for m in np.round(np.asarray(M, 'f8') * 1000).astype('i8')]


def lay(given):
    i, told = given
    if OLDER:
        fresh = SimpleNamespace(told=told, I=told['I'], size=told['size'])
        same = KNOWN.get(gist_of(fresh))
        if same:
            # Several finishes can share the triangles, each with copies of its own.
            own = set(rows(told['M']))
            shape = OLDER.shape(max(same, key=lambda j: len(own.intersection(rows(OLDER.heads[j]['M'])))))
            shape.told.update({k: told[k] for k in ('marks', 'P', 'N')})
            shape.M, shape.size = told['M'], told['size']
            shape.less = np.log2(np.maximum((np.linalg.norm(shape.M[:, :3, :3], axis=2) / shape.size).max(1), 1e-6))
            return packed(shape)
    return packed(Shape(told, TREE, np.random.default_rng(i)))


def packed(shape):
    """The shape without what only laying it out needs, and what is told of it."""
    M, low, high = shape.M, shape.low, shape.high
    wide = np.linalg.norm((high - low) * shape.size) / 2 * 2.0 ** shape.less
    head = dict(
        marks=shape.told['marks'], many=shape.many, size=shape.size, low=low, high=high, kinds=shape.kinds.astype('i1'), less=shape.less,
        M=M.astype('f4'), middle=np.stack([moved(m, (low + high) / 2) for m in M]), wide=wide,
        known=np.stack([moved(m, low + MARK * (high - low)) for m in M]).astype('f4'), faces=len(shape.faces), bent=shape.bent,
        laid=laid_of(shape),
        middles=means((shape.at / shape.size).astype('f4'), 4), ways=means((shape.way * shape.size).astype('f4'), 4),
    )
    body = {k: v for k, v in vars(shape).items() if k not in ('eyes', 'rng', 'told', 'P', 'N')}
    for k in ('at', 'way', 'beside', 'beside_way'):
        body[k] = body[k].astype('f4')
    body['I'] = body['I'].astype('i4')
    body['told'] = {k: shape.told[k].astype('f4') for k in 'PN'}
    body['faces'] = [{k: v.astype({'j': 'i4', 'uv': 'f4'}[k]) if k in ('j', 'uv') else v for k, v in f.items()} for f in shape.faces]
    return head, zlib.compress(pickle.dumps(body, protocol=5), 1)


def shape_of(body, eyes):
    shape = Shape.__new__(Shape)
    vars(shape).update(pickle.loads(zlib.decompress(body)), eyes=eyes, rng=None)
    shape.P, shape.N = in_metres(shape.told['P'].astype('f8'), shape.told['N'].astype('f8'), shape.size)
    return shape


class Layout:
    """All shapes of a folder. `first` is the number of each one's first copy among all copies."""

    def __init__(self, folder):
        self.heads, self.spans = pickle.load(open(f'{folder}/layout.pkl', 'rb'))
        self.first = np.append(0, np.cumsum([len(h['M']) for h in self.heads]))
        self.file = f'{folder}/layout.bin'

    def shape(self, i, eyes=None):
        a, b = self.spans[i]
        with open(self.file, 'rb') as f:
            f.seek(a)
            return shape_of(f.read(b - a), eyes)


def shorten(source, heads):
    """Leaves of each mark as many numbers as tell its shape from all others of that name, and some to spare."""
    alike = {}
    for mark in marks_of(source):
        alike.setdefault(mark['name'], []).append(mark['numbers'])
    many = {}
    for name, all_ in alike.items():
        a, n = np.unique(np.array(all_, 'f8'), axis=0), 6
        while n < a.shape[1] and len(np.unique(np.round(a[:, :n], 2), axis=0)) < len(a):
            n *= 2
        many[name] = 2 * n
    for head in heads:
        head['marks'] = [dict(name=m['name'], numbers=m['numbers'][:many[m['name']]]) for m in head['marks']]


def main(source, eyes, folder, older=None):
    start, heads, spans, at = time.time(), [], [], 0
    if older:
        some = range(len(Layout(older).heads))
        with Pool(4, begin, [eyes, (older, {})]) as pool:
            known = {}
            for i, gist in zip(some, pool.imap(gist_in, some, chunksize=16)):
                known.setdefault(gist, []).append(i)
            older = older, known
        print(f'{time.time() - start:.0f} s: {len(older[1])} shapes known', flush=True)
    with Pool(4, begin, [eyes, older]) as pool, open(f'{folder}/layout.bin', 'wb') as out:
        for i, (head, body) in enumerate(pool.imap(lay, enumerate(shapes(source)))):
            heads.append(head)
            out.write(body)
            spans.append((at, at + len(body)))
            at += len(body)
            if i % 1000 == 999:
                print(f'{time.time() - start:.0f} s: {i + 1} shapes, {at / 1e6:.0f} MB', flush=True)
    shorten(source, heads)
    pickle.dump((heads, spans), open(f'{folder}/layout.pkl', 'wb'), protocol=5)
    patches = [len(h['kinds']) for h in heads]
    copies = [len(h['M']) for h in heads]
    print(f'{time.time() - start:.0f} s: {len(heads)} shapes, {sum(copies)} copies, {sum(h["many"] for h in heads) / 1e6:.2f} M samples,'
          f' {sum(patches)} patches, {sum(a * b for a, b in zip(patches, copies)) / 1e6:.2f} M patches of copies, {at / 1e6:.0f} MB')


if __name__ == '__main__':
    main(*sys.argv[1:5])
