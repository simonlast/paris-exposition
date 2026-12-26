"""What of the fair a beam of the walk's sun meets, and nothing else, so that its scene stays small."""
import os
import sys
from concurrent.futures import ThreadPoolExecutor
from functools import lru_cache

import mitsuba as mi
import numpy as np

sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', 'tracer'))

import finish
from fair import Lists, bent, grown, holds, joined, mesh

# No crown bends further out than this.
BEND = 3
# So many corners are placed at once.
MANY = 4_000_000
# So many trees are kept as they stand, some 15 MB each.
TREES = 200


def around(V):
    low, high = V.min(0), V.max(0)
    return (low + high) / 2, np.linalg.norm(high - low) / 2


class Fair:
    def __init__(self, axes):
        self.L, (self.U, self.V, _) = Lists(), axes
        L, self.parts, middles, sizes = self.L, [], [], []
        for part in L.info['parts']:
            shape = L.info['shapes'][part['shape']]
            if not shape['triangles'] or finish.look(L.info['materials'][part['material']]) in (None, 'clear'):
                continue
            middle, size = around(L.corners(shape))
            M = L.placed(part)[0]
            self.parts.append((shape, M))
            middles.append(M[:, :, :3] @ middle + M[:, :, 3])
            # No turn or stretch makes a body wider than this.
            sizes.append(np.linalg.norm(M[:, :, :3], ord=2, axis=(1, 2)) * size)
        self.ends = np.cumsum([0] + [len(m) for m in middles])
        self.middles, self.sizes = self.flat(np.concatenate(middles)), np.concatenate(sizes)
        self.trees, self.hands = [], ThreadPoolExecutor(os.cpu_count())
        for tree in L.info['trees']:
            middle, size = around(np.concatenate([L.corners(tree['wood']), *(L.corners(s) for s in tree['leaves'])]))
            rows = np.array([row[:20] for row in tree['places']], 'f4')
            M = rows[:, :16].reshape(-1, 4, 4).transpose(0, 2, 1)[:, :3]
            sizes = np.linalg.norm(M[:, :, :3], ord=2, axis=(1, 2)) * (size + BEND)
            self.trees.append((tree, M, self.flat(M[:, :, :3] @ middle + M[:, :, 3]), sizes))

    def flat(self, P):
        """Where points lie as the sun sees them."""
        return np.stack([P @ self.U, P @ self.V], -1)

    # The next beam mostly meets the same trees.
    @lru_cache(TREES)
    def tree(self, t, i, leaves):
        """Wood and leaves of one tree where it stands, three corners for each triangle."""
        L, (tree, M, *_) = self.L, self.trees[t]
        habit, block = tree['places'][i][17], tree['places'][i][19]
        limb = 'wood' if leaves else 'boughs'
        V, F = L.corners(tree[limb]), L.faces(tree[limb])
        if block:
            thick = (L.thick[tree[limb]['thick']:][:len(V)] / np.float32(255)) ** 2
            F = F[holds(V, thick, L.growth, block, tree['radius'])[F].any(1)]
        crown = joined([(L.corners(s), L.faces(s)) for s in tree['leaves' if leaves else 'far']])
        put = lambda V, F: (bent(V, habit) @ M[i, :, :3].T + M[i, :, 3])[F].reshape(-1, 3).astype('f4')
        return [put(V, F) for V, F in ((V, F), grown(*crown, L.growth, block, tree['radius'])) if len(F)]

    def scene(self, low, high, leaves):
        """All that stands between two corners of the sun's picture. With `leaves` trees have every one."""
        L, found = self.L, []

        def meets(middles, sizes):
            return ((middles + sizes[:, None] > low) & (middles - sizes[:, None] < high)).all(1)

        def add(P, F):
            at = self.flat(P)[F]
            stays = ((at.max(1) > low) & (at.min(1) < high)).all(1)
            if stays.any():
                found.append(P[F[stays]].reshape(-1, 3).astype('f4'))

        those = meets(self.middles, self.sizes)
        for (shape, M), a, b in zip(self.parts, self.ends, self.ends[1:]):
            here = np.flatnonzero(those[a:b])
            if not len(here):
                continue
            V, F = L.corners(shape), L.faces(shape)
            for some in np.array_split(here, max(1, len(here) * len(V) // MANY)):
                P = np.einsum('kij,vj->kvi', M[some, :, :3], V) + M[some, None, :, 3]
                to = np.arange(len(some))[:, None, None] * len(V)
                add(P.reshape(-1, 3), (F[None] + to).reshape(-1, 3))
        trees = [(t, i, leaves) for t, (*_, m, s) in enumerate(self.trees) for i in np.flatnonzero(meets(m, s))]

        def plant(which):
            for P in self.tree(*which):
                add(P, np.arange(len(P)).reshape(-1, 3))

        list(self.hands.map(plant, trees))
        if not found:
            return None
        V = np.concatenate(found)
        return mi.load_dict({'type': 'scene', 'all': mesh('all', V, np.arange(len(V), dtype='u4').reshape(-1, 3))})
