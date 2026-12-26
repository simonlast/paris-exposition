"""Gives traced parts the numbers that shapes and copies have in a newer layout, and drops what is gone.

    python3 tools/light/surfaces/carry.py <renumber.pkl of changes.py> <folder of a square> ...

Squares that are traced again are removed. The folders are changed in place, and join.py takes them as if they had just
been traced.
"""
import os
import pickle
import shutil
import sys
from multiprocessing import Pool

import numpy as np

from join import opened, sizes_of
from pack import file_of


def renumbered(file, told):
    """A cell with the numbers of today, or nothing if all that it is about is gone."""
    copies, shapes, many, first = told['copies'], told['shapes'], told['many'], told['first'][0]
    head, raw = opened(file)
    many_of_copy = lambda c: many[np.searchsorted(first, c, 'right') - 1]
    sizes = sizes_of(head, lambda s: many[s], many_of_copy)
    out, parts, at = dict(head), [], 0
    for k, of in (('places', shapes), ('words', copies), ('faces', copies)):
        out[k] = []
        for one, size in zip(head[k], sizes[k]):
            if of[one[0]] >= 0:
                out[k].append([int(of[one[0]]), *one[1:]])
                parts.append(raw[at:at + size])
            at += size
    out['tiles'] = [[int(copies[c]), *rest] for c, *rest in head['tiles'] if copies[c] >= 0]
    out['shared'] = [[int(shapes[s]), level] for s, level in head['shared'] if shapes[s] >= 0]
    # Pictures stay as they are, as a place in them that nobody names harms nothing.
    if out['tiles']:
        parts.append(raw[at:])
    else:
        out['pages'] = out['masks'] = 0
    return file_of(out, parts) if out['words'] or out['tiles'] else None


def carry(given):
    renumber, folder = given
    told = pickle.load(open(renumber, 'rb'))
    if os.path.basename(folder.rstrip('/')).replace('_', ',') in told['again']:
        shutil.rmtree(folder)
        return 0
    if not os.path.exists(f'{folder}/part.pkl'):
        return 1
    part = pickle.load(open(f'{folder}/part.pkl', 'rb'))
    copies, shapes, (old, new) = told['copies'], told['shapes'], told['first']
    spans, at = [], 0
    with open(f'{folder}/cells.bin', 'rb') as cells, open(f'{folder}/new.bin', 'wb') as out:
        for *name, a, b in part['cells']:
            cells.seek(a)
            file = renumbered(cells.read(b - a), told)
            if file:
                out.write(file)
                spans.append((*name, at, at + len(file)))
                at += len(file)
    os.replace(f'{folder}/new.bin', f'{folder}/cells.bin')
    coarse = []
    for si, ci, p, words in part['coarse']:
        to = copies[old[si] + ci]
        if to >= 0:
            coarse.append((int(shapes[si]), int(to - new[shapes[si]]), p, words))
    part = dict(cells=spans, coarse=coarse, shared={int(shapes[s]) for s in part['shared'] if shapes[s] >= 0},
                bent={int(shapes[s]): some for s, some in part['bent'].items() if shapes[s] >= 0})
    pickle.dump(part, open(f'{folder}/part.pkl', 'wb'), protocol=5)
    return 1


if __name__ == '__main__':
    renumber, *folders = sys.argv[1:]
    with Pool(4) as pool:
        kept = sum(pool.imap(carry, [(renumber, folder) for folder in folders]))
    print(kept, 'of', len(folders), 'squares keep their light')
