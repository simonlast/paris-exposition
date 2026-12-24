"""Let neighbouring tiles agree: python3 agree.py STORE X Z OUT [ROUND] [LOOKS]

Each tile was filled from what lies in its own cube, so where a face runs on from one cube to the next, from
one layer to a coarser one, or bends from one way of facing to another, two tiles may tell different light.
The eye finds every such border. Here one sum is solved for all tiles of a square at once: the light on both
sides of a border is the same, it stays near light traced anew where the tiles disagreed, and changes little
by little within a tile. Works on the finished files of any run. agreed.py puts it in.
A second round on what the first one left looks from other places and halves the rest.
"""
import os
import sys
import time

import numpy as np
import scipy.sparse as sp

import common as C
from check import Store
from heal import SIZE, above, looks, outside, traced
from joints import asked, read, runs_on, seen
from layers import ORIGIN, SIDE, values
from seen import stands
from square import near

# How much a border counts, against light traced anew, against staying as it is, and against a change that
# bends within a tile. EVEN is the same for the light itself, in tiles that have been looked at again.
BORDER, TRACED, STAY, BEND, EVEN = 15.0, 0.5, 0.02, 0.6, 0.3


def beside(p, n, eye, rng):
    """For each look two dots a hair apart on the same face, mostly on both sides of a border between cubes."""
    N = np.arange(len(p))
    axis = np.abs(n).argmax(1)
    along = (axis + rng.integers(1, 3, len(p))) % 3
    size = SIDE * 2.0 ** rng.choice(3, len(p), p=[0.6, 0.25, 0.15])
    r = (p[N, along] - ORIGIN[along]) / size
    # To the nearest border, as far as that is no more than a hand away. The others look right where they are.
    way = (np.round(r) - r) * size
    way = np.where(np.abs(way) < 0.1, way, 0)
    e = np.zeros((len(p), 3))
    e[N, along] = 1
    e -= (e * n).sum(1)[:, None] * n
    e /= np.maximum(e[N, along], 0.2)[:, None]
    ends = []
    for side in (-0.005, 0.005):
        aim = p + e * (way + side)[:, None] - eye
        aim /= np.linalg.norm(aim, axis=1)[:, None]
        ends.append(seen(eye, aim))
    (h, a, n1, far, l1), (g, b, n2, _, l2) = ends
    ok = h & g & ~l1 & ~l2 & (np.abs(a - p).max(1) < 0.2) & runs_on(a, n1, b, n2, far)
    return a[ok], n1[ok], b[ok], n2[ok], far[ok]


class Spots:
    """Numbers for the tiles that were asked, and how each answer is mixed from the spots of its tile."""

    def __init__(self, answers):
        code = lambda a: ((((a['layer'].astype('i8') << 12) | a['x']) << 12) | a['z']) << 32 | a['tile']
        self.code = code
        self.names = np.unique(np.concatenate([code(a)[a['tile'] >= 0] for a in answers]))

    def mix(self, a, rows, count, sign=1.0, M=8):
        of = np.searchsorted(self.names, self.code(a))
        u, v = a['u'] * (M - 1) / 7, a['v'] * (M - 1) / 7
        i, j = np.minimum(u.astype(int), M - 2), np.minimum(v.astype(int), M - 2)
        r, c, w = [], [], []
        for right in (0, 1):
            for down in (0, 1):
                r.append(rows)
                c.append(of * M * M + (j + down) * M + i + right)
                w.append(sign * np.abs(1 - right - (u - i)) * np.abs(1 - down - (v - j)))
        shape = count, len(self.names) * M * M
        return sp.csr_matrix((np.concatenate(w).astype('f4'), (np.concatenate(r), np.concatenate(c))), shape)

    def held(self, store, what):
        """What the spots of all these tiles hold, a row for each tile."""
        M = 8 if what == 'bright' else 4
        v, u = np.divmod(np.arange(M * M), M)
        n = len(self.names)
        each = lambda a: np.repeat(a, M * M)
        a = dict(layer=each(self.names >> 56), x=each(self.names >> 44 & 4095), z=each(self.names >> 32 & 4095), tile=each(self.names & 0xFFFFFFFF))
        # A hair inside, as the last spot has none beside it.
        a.update(u=np.tile(u * 6.9999 / (M - 1), n), v=np.tile(v * 6.9999 / (M - 1), n))
        return read(store, a, what).reshape(n, -1).astype('f4')

    def bends(self, M=8):
        """Differences between spots side by side within a tile."""
        at = np.arange(M * M).reshape(M, M)
        one = np.concatenate([np.stack([at[:, 1:].ravel(), at[:, :-1].ravel()], 1), np.stack([at[1:].ravel(), at[:-1].ravel()], 1)])
        k = np.arange(len(one))
        d = sp.csr_matrix((np.repeat([1.0, -1.0], len(one)), (np.tile(k, 2), one.T.ravel())), (len(one), M * M))
        return (d.T @ d).tocsr().astype('f4'), M * M


def solved(A, b, bend, size, even, was, start=None, steps=60):
    """Conjugate gradients for the change of every spot. `was` is what the spots hold now, a row for each tile,
    and `even` says which tiles are to become smoother themselves."""
    S, E = BEND * bend.toarray() + STAY * np.eye(size, dtype='f4'), EVEN * bend.toarray()
    At = A.T.tocsr()

    def f(d):
        d_ = d.reshape(-1, size)
        return At @ (A @ d) + (d_ @ S + (d_ @ E) * even[:, None]).ravel()

    scale = 1 / (np.asarray(A.multiply(A).sum(0)).ravel() + (np.diag(S) + np.diag(E) * even[:, None]).ravel())
    d = np.zeros(A.shape[1], 'f4') if start is None else start.copy()
    r = At @ b - ((was @ E) * even[:, None]).ravel() - f(d)
    z = scale * r
    p, rz = z, r @ z
    for _ in range(steps):
        q = f(p)
        a = rz / max(p @ q, 1e-20)
        d, r = d + a * p, r - a * q
        z = scale * r
        rz, old = r @ z, rz
        if rz < 1e-8 * old:
            break
        p = z + rz / old * p
    return d.astype('f4')


def main(folder, x, z, out, turn=0, count=15_000_000):
    t0 = time.time()
    tell = lambda *a: print(f'{time.time() - t0:5.0f} s', *a, flush=True)
    x, z, count = int(x), int(z), int(count)
    store, rng = Store(folder), np.random.default_rng(11 + int(turn))
    lo = ORIGIN[[0, 2]] + np.array([x, z]) * SIZE
    kept = near(x, z, 160)
    if not len(kept):
        return
    C.load(kept)
    C.stone = np.abs(C.albedo - np.array([0.36, 0.32, 0.26])).max(1) < 0.004
    eyes = stands(np.array([lo[0], 0, lo[1]]), np.array([lo[0] + SIZE, 0, lo[1] + SIZE]), 35)
    eyes = eyes[outside(eyes, rng)]
    if len(eyes) < 20:
        return tell('nobody stands here')
    parts = [looks(eyes, lo, lo + SIZE, rng, 3_000_000) for _ in range(count // 3_000_000)]
    parts += [above(lo, lo + SIZE, rng, 3_000_000)]
    p, n, eye = (np.concatenate(a).astype('f8') for a in zip(*parts))
    tell(len(p), 'looks')
    a, n1, b, n2, far = beside(p, n, eye, rng)
    first = rng.integers(0, 3, len(a))
    A, B = asked(store, a, n1, first), asked(store, b, n2, first)
    # A face that looks almost as much one way as another: drawn with smoother normals it may ask either.
    order = np.argsort(-np.abs(n1), 1, kind='stable')
    N = np.arange(len(a))
    less = 1 - (np.abs(n1[N, order[:, 0]]) - np.abs(n1[N, order[:, 1]])) / 0.3
    even = np.flatnonzero(less > 0)
    D = asked(store, a[even], n1[even], first[even], order[even][:, [1, 0, 2]])
    join = lambda s, t: {k: np.concatenate([s[k], t[k]]) for k in s}
    pick = lambda s, k: {key: v[k] for key, v in s.items()}
    # What is drawn may stand a finger off what was traced, and ask the cube or the slice next to that.
    off = rng.choice([-0.02, 0.02], len(a))[:, None]
    near_ = asked(store, a + off * n1, n1, first)
    A, B = join(join(A, pick(A, even)), A), join(join(B, D), near_)
    place, side = np.concatenate([a, a[even], a]), np.concatenate([n1, n1[even], n1])
    miss = (A['tile'] < 0) | (B['tile'] < 0)
    same = (A['tile'] == B['tile']) & (A['layer'] == B['layer']) & (A['x'] == B['x']) & (A['z'] == B['z'])
    k = np.flatnonzero(~miss & ~same)
    tell(len(a), 'pairs,', len(k), 'at borders,', round(100 * miss.mean(), 3), '% without light')
    A, B, place, side = pick(A, k), pick(B, k), place[k], side[k]
    # Of those the first answer is right, and the second follows it.
    turned = k >= len(a)
    count = BORDER * np.concatenate([np.ones(len(a)), 0.4 * less[even], np.full(len(a), 0.3)])[k]
    jump = read(store, A) - read(store, B)
    tell('jumps over .1 .2 .5 stops', *(round(100 * (np.abs(jump) > s).mean(), 1) for s in (0.1, 0.2, 0.5)), '%')
    spots = Spots([A, B])
    tiles = len(spots.names)
    # A border that few looks met holds as firmly as one in plain view.
    _, of, often = np.unique(spots.code(A) * 1000003 + spots.code(B), return_inverse=True, return_counts=True)
    count = count * np.clip(24 / often[of], 1, 12)
    # Where two disagree, new light tells who is right, there and in the rest of both tiles.
    off = np.zeros(tiles, bool)
    big = np.abs(jump) > 0.07
    for s in (A, B):
        off[np.searchsorted(spots.names, spots.code(s))[big]] = True
    Q = asked(store, p, n, rng.integers(0, 3, len(p)))
    of = np.searchsorted(spots.names, spots.code(Q)).clip(0, tiles - 1)
    there = (Q['tile'] >= 0) & (spots.names[of] == spots.code(Q))
    there &= off[of]
    often = np.bincount(of[there], minlength=tiles)
    k = np.flatnonzero(there & (rng.random(len(p)) < 160 / np.maximum(often[of], 1)))
    q, m = np.concatenate([p[k], place[big]]), np.concatenate([n[k], side[big]])
    Q = join(pick(Q, k), pick(A, big))
    tell(int(off.sum()), 'of', tiles, 'tiles disagree;', len(q), 'dots to trace')
    T = values(traced(q.astype('f4'), m.astype('f4'), 32)[0])
    # Where two tiles disagree, the same light counts for both.
    also = np.arange(len(k), len(q))
    T, Q = np.concatenate([T, T[also]]), join(Q, pick(B, big))
    q = np.concatenate([q, q[also]])
    said = read(store, Q)
    miss = np.clip(T[:, 1] - said, -1.5, 1.5)
    tell('off by', np.abs(miss).mean().round(3), 'stops there, on the whole', miss.mean().round(3))
    n_ = len(A['tile'])
    even = off.astype('f4')
    weigh, hold = np.ones(len(q), 'f4'), np.ones(n_, 'f4')

    def fit(what, M, wrong, turns):
        nonlocal weigh, hold
        one, two = spots.mix(A, np.arange(n_), n_, M=M), spots.mix(B, np.arange(n_), n_, M=M)
        edges, data = sp.diags(1.0 - turned) @ one - two, spots.mix(Q, np.arange(len(q)), len(q), M=M)
        bend, size = spots.bends(M)
        was = spots.held(store, what)
        jump = read(store, A, what) - read(store, B, what)
        d = np.zeros(tiles * size, 'f4')
        for turn in range(turns):
            tie, know = np.sqrt(count * hold), np.sqrt(TRACED * weigh)
            both = sp.vstack([sp.diags(tie) @ edges, sp.diags(know) @ data]).tocsr().astype('f4')
            goal = jump + turned * (one @ d)
            d = solved(both, np.concatenate([-goal * tie, wrong * know]).astype('f4'), bend, size, even, was, d)
            after = jump + one @ d - two @ d
            if M == 8:
                # A look that says something else than all others there belongs to another face. Most of those see
                # the bottom of a groove, narrower than a spot, which would be a dark stain on both its sides.
                apart = data @ d - wrong
                weigh = (1 / (1 + (apart / np.where(apart > 0, 0.15, 0.4)) ** 2)).astype('f4')
                # Two that will not agree do not lie on one face after all.
                hold = (1 / (1 + (after / 0.3) ** 2)).astype('f4')
            shares = lambda v: [round(100 * (np.abs(v) > s).mean(), 1) for s in ((0.1, 0.2, 0.5) if M == 8 else (0.05, 0.1))]
            tell(what, 'jumps', *shares(jump), '% then', *shares(after), 'off by', np.abs(data @ d - wrong).mean().round(3))
        return d.reshape(-1, M, M)

    light = fit('bright', 8, miss, 4)
    # Colour has every second spot of a tile. The same sum, with the weights just found.
    hues = [fit(name, 4, np.clip(T[:, i] - read(store, Q, name), -0.4, 0.4), 2) for i, name in ((2, 'red'), (3, 'blue'))]
    names = spots.names
    many = sum(np.bincount(np.searchsorted(names, spots.code(s)), minlength=tiles) for s in (A, B))
    os.makedirs(out, exist_ok=True)
    np.savez_compressed(
        f'{out}/agree-{x}-{z}', layer=names >> 56, x=names >> 44 & 4095, z=names >> 32 & 4095, tile=names & 0xFFFFFFFF, many=many,
        bright=light.astype('f2'), hue=np.stack(hues, 1).astype('f2'),
    )
    tell('done')


if __name__ == '__main__':
    main(*sys.argv[1:])
