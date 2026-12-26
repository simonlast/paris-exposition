"""What stands otherwise than when the light was traced, and which squares have to be traced again for it.

    python3 tools/light/surfaces/changes.py <old layout> <old fair.json> <layout> <fair.json> <squares of the old> [<folder>]

Shapes may go live before their light is traced (docs/light-on-surfaces.md). `stale` in the last line is for
src/baked/surfaces.json: strips along the way of the sun where something came or went, so that the shadows on what
stayed are drawn live there. Into the folder go `again`, the squares to trace again, and `renumber.pkl`, by which
carry.py gives the parts of all others the numbers of today.
"""
import json
import pickle
import sys
from multiprocessing import get_context

import numpy as np

from layout import Layout, laid_of, rows
from shapes import moved

# The page looks through all strips for each dot.
STRIPS = 16
# Smaller things cast no shadow that anybody misses, in metres.
SMALL = .15
# Of so wide things only the triangles that are others count.
WIDE = 15
# How far what came or went changes the light of the sky, for each metre of its height, and at most.
REACH, FAR = 1.5, 30


def begin(home):
    global HOME
    HOME = home


def laid_in(i):
    return HOME.heads[i].get('laid') or laid_of(HOME.shape(i))


def known_by(home):
    with get_context('fork').Pool(4, begin, [home]) as pool:
        return pool.map(laid_in, range(len(home.heads)), chunksize=16)


def paired(old, new):
    """For each copy of the old layout its number in the new one, or -1, and the same for shapes. Several shapes can
    have the same triangles, one for each finish, and go with that which has the most copies in common."""
    by, taken = {}, set()
    for i, gist in enumerate(known_by(old)):
        by.setdefault(gist, []).append((i, rows(old.heads[i]['M'])))
    shapes, copies = np.full(len(old.heads), -1), np.full(old.first[-1], -1)
    for j, gist in enumerate(known_by(new)):
        at = {}
        for k, row in enumerate(rows(new.heads[j]['M'])):
            at.setdefault(row, []).append(k)
        some = [(sum(r in at for r in there), i, there) for i, there in by.get(gist, []) if i not in taken]
        if not some:
            continue
        _, i, there = max(some, key=lambda one: one[0])
        taken.add(i)
        shapes[i] = j
        for k, row in enumerate(there):
            if at.get(row):
                copies[old.first[i] + k] = new.first[j] + at[row].pop(0)
    return shapes, copies


def boxes(home, lost):
    """Boxes about these copies in the fair, as low and high corners."""
    out = []
    for i, head in enumerate(home.heads):
        some = lost[(lost >= home.first[i]) & (lost < home.first[i + 1])] - home.first[i]
        if not len(some):
            continue
        ends = np.stack([head['low'], head['high']])
        corners = np.array([[ends[a, 0], ends[b, 1], ends[c, 2]] for a in (0, 1) for b in (0, 1) for c in (0, 1)])
        for k in some:
            p = moved(head['M'][k].astype('f8'), corners)
            out.append((p.min(0), p.max(0), i, k))
    return out


def triangles(home, some):
    """The triangles of these copies in the fair, each corner to the centimetre and in an order of its own."""
    all_ = []
    for i, k in some:
        shape = home.shape(i)
        T = moved(home.heads[i]['M'][k].astype('f8'), shape.told['P'])[shape.I]
        T = np.round(T * 100).astype('i8')
        order = np.lexsort((T[..., 2], T[..., 1], T[..., 0]), axis=1)
        all_.append(np.take_along_axis(T, order[..., None], 1).reshape(-1, 9))
    return np.concatenate(all_ or [np.zeros((0, 9), 'i8')])


def others(a, b):
    """The triangles that only one of the two has, as boxes."""
    _, first, many = np.unique(np.concatenate([np.unique(a, axis=0), np.unique(b, axis=0)]), axis=0, return_index=True, return_counts=True)
    T = np.concatenate([np.unique(a, axis=0), np.unique(b, axis=0)])[first[many == 1]].reshape(-1, 3, 3) / 100
    return np.stack([T.min(1), T.max(1)], 1)


def trees(told):
    return {(t['form'], len(t['leaves']), *np.round(row[:18], 2)): row for t in told['trees'] for row in t['places']}


def tree_boxes(old, new):
    a, b = trees(old), trees(new)
    out = []
    for key in a.keys() ^ b.keys():
        M = np.array((a.get(key) or b.get(key))[:16]).reshape(4, 4)
        # Crowns are some 12 m high and 8 wide at the size of one.
        size = np.linalg.norm(M[:3, :3], axis=1).max()
        out.append(np.stack([M[3, :3] - [4 * size, 0, 4 * size], M[3, :3] + [4 * size, 12 * size, 4 * size]]))
    return np.array(out).reshape(-1, 2, 3)


def strips(those, sun):
    """Where the shadows of boxes fall: from and to along the way of the sun, and from and to across it."""
    flat = np.hypot(sun[0], sun[2])
    s = np.array([sun[0], sun[2]]) / flat
    c = np.stack([np.stack([those[:, i, 0], those[:, j, 2]], 1) for i in (0, 1) for j in (0, 1)], 1)
    along, across = c @ s, c @ np.array([-s[1], s[0]])
    # The ground lies at about nought, and the banks below.
    high = those[:, 1, 1] - np.minimum(those[:, 0, 1], 0)
    return np.stack([along.min(1) - high * flat / sun[1] - 1, along.max(1) + 1, across.min(1) - 1, across.max(1) + 1], 1)


def few(all_, most=STRIPS):
    """No more than so many strips that cover them all, with as little beside as may be."""
    area = lambda a: (a[..., 1] - a[..., 0]) * (a[..., 3] - a[..., 2])
    join = lambda a, b: np.stack([np.minimum(a[..., 0], b[..., 0]), np.maximum(a[..., 1], b[..., 1]),
                                  np.minimum(a[..., 2], b[..., 2]), np.maximum(a[..., 3], b[..., 3])], -1)
    # Thousands of small ones go by squares of 8 m first.
    if len(all_) > 2000:
        cell = np.floor(all_[:, [1, 2]] / 8).astype(int)
        _, of = np.unique(cell, axis=0, return_inverse=True)
        of = of.ravel()
        all_ = np.stack([[*(f(all_[of == k][:, i]) for i, f in enumerate((np.min, np.max, np.min, np.max)))] for k in range(of.max() + 1)])
    while len(all_) > 1:
        both = join(all_[:, None], all_[None])
        more = area(both) - area(all_)[:, None] - area(all_)[None]
        more[np.tril_indices(len(all_))] = np.inf
        i, j = np.unravel_index(np.argmin(more), more.shape)
        if len(all_) <= most and more[i, j] > 0:
            break
        all_ = np.concatenate([np.delete(all_, [i, j], 0), both[i, j][None]])
    return all_


def dirty(squares, those, strips_, own, sun):
    """The squares that boxes shade or darken, and those that hold a part of what is itself new."""
    s = np.array([sun[0], sun[2]]) / np.hypot(sun[0], sun[2])
    out = []
    far = np.minimum((those[:, 1, 1] - np.minimum(those[:, 0, 1], 0)) * REACH + 1, FAR) if len(those) else np.zeros(0)
    for told in squares:
        # What lies round the whole fair is hundreds of metres off.
        if told.startswith('round:'):
            continue
        x, z, side = map(float, told.split(','))
        low, high = np.array([x, z]), np.array([x, z]) + side
        beside = lambda a, r: bool(len(a)) and bool(((a[:, 1][:, [0, 2]] + r > low) & (a[:, 0][:, [0, 2]] - r < high)).all(1).any())
        c = np.array([low, high, [low[0], high[1]], [high[0], low[1]]])
        along, across = c @ s, c @ np.array([-s[1], s[0]])
        shaded = len(strips_) and ((strips_[:, 1] > along.min()) & (strips_[:, 0] < along.max())
                                   & (strips_[:, 3] > across.min()) & (strips_[:, 2] < across.max())).any()
        if shaded or beside(those, far[:, None]) or beside(own, 0):
            out.append(told)
    return out


def main(old, old_fair, new, new_fair, squares, folder=None, sun=None):
    if sun is None:
        import subprocess

        from trace import SAY
        sun = json.loads(subprocess.check_output(['node', '--input-type=module', '-e', SAY]))['sun']
    old, new = Layout(old), Layout(new)
    shapes, copies = paired(old, new)
    gone = boxes(old, np.flatnonzero(copies < 0))
    there = np.zeros(new.first[-1], bool)
    there[copies[copies >= 0]] = True
    came = boxes(new, np.flatnonzero(~there))
    large = lambda one: (one[1] - one[0]).max() >= WIDE
    those = [np.stack(one[:2]) for one in gone + came if SMALL < (one[1] - one[0]).max() and not large(one)]
    wide = others(triangles(old, [one[2:] for one in gone if large(one)]), triangles(new, [one[2:] for one in came if large(one)]))
    crowns = tree_boxes(json.load(open(old_fair)), json.load(open(new_fair)))
    those = np.concatenate([np.array(those).reshape(-1, 2, 3), wide, crowns])
    each = strips(those, sun) if len(those) else np.zeros((0, 4))
    squares = [one.strip() for one in open(squares) if one.strip()]
    again = dirty(squares, those, each, np.array([np.stack(one[:2]) for one in came]).reshape(-1, 2, 3), sun)
    print(f'{len(gone)} copies gone, {len(came)} new, {len(wide)} triangles of large ones and {len(crowns)} trees others,'
          f' {len(again)} of {len(squares)} squares to trace')
    for one in sorted(came, key=lambda one: -(one[1] - one[0]).max())[:12]:
        print('  new', new.heads[one[2]]['marks'][0]['name'], np.round(one[0], 1), np.round(one[1], 1))
    if folder:
        open(f'{folder}/again', 'w').write(''.join(one + '\n' for one in again))
        pickle.dump(dict(shapes=shapes, copies=copies, first=(old.first, new.first), again=set(again), many=[h['many'] for h in old.heads]),
                    open(f'{folder}/renumber.pkl', 'wb'))
    print('stale', json.dumps(np.round(few(each), 1).tolist()))
    return again


if __name__ == '__main__':
    main(*sys.argv[1:])
