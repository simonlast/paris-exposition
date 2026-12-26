"""The whole fair for Mitsuba, from tools/fair.mjs: every shape once, with real finishes and every leaf.

Colours are the page's own. A shape that stands often is kept once and placed many times.
"""
import json
import os

import mitsuba as mi
import numpy as np
from scipy.spatial import cKDTree

import finish

HOME = os.environ.get('FAIR', '.test/fair')
BARK, LEAVES = np.array([0.095, 0.079, 0.054], 'f4'), np.array(finish.CROWN, 'f4')
BRANCH, CROWN = (finish.MATT, 1.0, 0.0), (finish.LEAF, 1.0, 0.0, 'crown')


class Lists:
    def __init__(self, home=HOME):
        self.info = json.load(open(home + '/fair.json'))
        kinds = {'position': 'f4', 'index': 'u4', 'paint': 'u1', 'uv': 'f4', 'place': 'f4', 'tint': 'f4'}
        for name, kind in kinds.items():
            setattr(self, name, np.memmap(f'{home}/{name}.bin', kind, 'r'))

    def corners(self, s):
        return np.asarray(self.position[s['position']:s['position'] + 3 * s['corners']]).reshape(-1, 3)

    def faces(self, s):
        return np.asarray(self.index[s['index']:s['index'] + 3 * s['triangles']]).reshape(-1, 3)

    def paints(self, s):
        if 'paint' not in s:
            return None
        return np.asarray(self.paint[s['paint']:s['paint'] + 3 * s['corners']]).reshape(-1, 3) / np.float32(200)

    def placed(self, part):
        n = part['many']
        return (
            np.asarray(self.place[part['place']:part['place'] + 12 * n]).reshape(-1, 3, 4),
            np.asarray(self.tint[part['tint']:part['tint'] + 3 * n]).reshape(-1, 3),
        )


def smoothstep(x, a, b):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def bent(p, habit):
    """`bender` of src/plants/treeCrown.ts: no two trees of a form have the same crown."""
    if habit <= 0:
        return p
    a, b, c, d = (6.283 * ((habit * k) % 1) for k in (7.13, 13.71, 29.3, 53.9))
    x, y, z = p.astype('f8').T
    up, r = smoothstep(y, 1.5, 6), np.hypot(x, z)
    q = np.maximum(r, 0.001)
    ox, oz = x / q, z / q
    tx, tz = ox * ox - oz * oz, 2 * ox * oz
    hx, hz = tx * ox - tz * oz, tx * oz + tz * ox
    lobe = (
        -0.06
        + 0.15 * (tx * np.cos(a + 0.35 * y) + tz * np.sin(a + 0.35 * y))
        + 0.11 * (hx * np.cos(b - 0.5 * y) + hz * np.sin(b - 0.5 * y))
    ) * smoothstep(r, 0.3, 2.6)
    return np.stack([
        x + x * lobe + up * 0.4 * np.sin(0.5 * y + c),
        y + smoothstep(r, 0.8, 4.5) * (0.6 * (ox * np.cos(c) + oz * np.sin(c)) + 0.4 * (tx * np.cos(d) + tz * np.sin(d))),
        z + z * lobe + up * 0.4 * np.sin(0.43 * y + d),
    ], 1).astype('f4')


def packed(C):
    """Three colours in one number, by their roots, so that dark ones keep their steps."""
    a = (np.sqrt(np.clip(C, 0, 0.92)) * 255 + 0.5).astype('u4')
    return a[:, 0] | a[:, 1] << 8 | a[:, 2] << 16


class Store:
    """What every mesh is made of: a finish for each, and the paint of each of its triangles."""

    def __init__(self):
        self.rows, self.paints, self.many, self.tints = [], [], 0, {}

    def mesh(self, name, V, F, C, look):
        """`C` is the paint of every corner, or one for all."""
        m = mesh(name, V, F)
        self.rows.append((m, look, self.many if C.ndim > 1 else -1 - len(self.paints)))
        if C.ndim > 1:
            self.paints.append(packed(C[F].mean(1)))
            self.many += len(F)
        else:
            self.paints.append(packed(C[None]))
            self.rows[-1] = (m, look, -1 - self.many)
            self.many += 1
        return m


def mesh(name, V, F):
    none = lambda n: mi.TensorXf(np.zeros((0, n), 'f4'))
    m = mi.Mesh(name, mi.TensorXu(F.astype('u4')), mi.TensorXf(V.astype('f4')), none(3), none(2), face_normals=True)
    return m


class Pile:
    """Shapes that stand once, joined by finish into meshes of a few million triangles."""

    def __init__(self, store):
        self.store, self.all, self.done, self.triangles = store, {}, {}, 0

    def add(self, look, V, F, C):
        some = self.all.setdefault(look, [])
        some.append((V, F, C))
        self.triangles += len(F)
        if sum(len(F) for _, F, _ in some) > 2e6:
            self.join(look)

    def join(self, look):
        some = self.all.pop(look)
        at = np.cumsum([0] + [len(V) for V, *_ in some])
        name = f'pile{len(self.store.rows)}'
        self.done[name] = self.store.mesh(
            name,
            np.concatenate([V for V, *_ in some]),
            np.concatenate([F + np.uint32(a) for (_, F, _), a in zip(some, at)]),
            some[0][2] if some[0][2].ndim == 1 else np.concatenate([C for *_, C in some]),
            look,
        )

    def scene(self, more={}):
        for look in list(self.all):
            self.join(look)
        return mi.load_dict({'type': 'scene', **self.done, **more}) if self.done else None


def kept(V, F, share):
    """Some of the leaves, whole ones. The triangles of a leaf share their first corner, so its place decides."""
    if share >= 1:
        return slice(None)
    spot = np.round(V[F[:, 0]] * 1000).astype('i8') @ np.array([73856093, 19349663, 83492791])
    return (spot.astype('u8') * np.uint64(11400714819323198485) >> np.uint64(40)) / 2**24 < share


def joined(some):
    """Several lists of corners and triangles as one."""
    first = np.cumsum([0] + [len(V) for V, _ in some])
    return np.concatenate([V for V, _ in some]), np.concatenate([F + to.astype(F.dtype) for (_, F), to in zip(some, first)])


# How many of the leaves light meets, at most in so many steps, and never fewer than the last.
SHARES = 0.5 ** np.arange(0, 3.6, 0.5)


def leafy(L, most):
    """The share of its leaves that each tree keeps, so that no more than `most` square metres of leaf hang over
    each square metre of ground. One list for each form, in the order of its places.

    A crown of the page carries nine, and in a grove two or three of them lie over each other. Real trees there
    share their room: a whole grove has about five.
    """
    at, area, wide = [], [], []
    for tree in L.info['trees']:
        size, out = 0, 0
        for V, F in ((L.corners(s), L.faces(s)) for s in tree['leaves']):
            a, b, c = (V[F[:, k]] for k in range(3))
            leaf = np.linalg.norm(np.cross(b - a, c - a), axis=1) / 2
            size, out = size + leaf.sum(), out + (leaf * (a[:, [0, 2]] ** 2).sum(1)).sum()
        M = np.array([row[:16] for row in tree['places']], 'f4').reshape(-1, 4, 4)
        scale = np.linalg.norm(M[:, 0, :3], axis=1) * np.linalg.norm(M[:, 2, :3], axis=1)
        # An even disc has half the square of its radius as its mean square.
        at.append(M[:, 3, [0, 2]])
        area.append(size * scale)
        wide.append(np.sqrt(2 * out / size * scale))
    at, area, wide, many = np.concatenate(at), np.concatenate(area), np.concatenate(wide), [len(a) for a in at]
    over = area / (np.pi * wide**2)
    # Over some spots under each crown, what all crowns there carry.
    turn, far = np.arange(12) * 2.4, np.sqrt((np.arange(12) + 0.5) / 12)
    spots = at[:, None] + (wide[:, None] * far)[..., None] * np.stack([np.cos(turn), np.sin(turn)], -1)
    total = np.zeros(spots.shape[:2])
    tree = cKDTree(at)
    for k in range(12):
        near = tree.sparse_distance_matrix(cKDTree(spots[:, k]), wide.max(), output_type='coo_matrix')
        under = near.data < wide[near.row]
        total[:, k] = np.bincount(near.col[under], over[near.row[under]], len(at))
    # What is clipped, in a tub or a hedge, is as thick as it looks.
    share = np.where(wide > 2.5, most / np.maximum(total.mean(1), most), 0.5)
    share = SHARES[np.abs(np.log(SHARES) - np.log(share)[:, None]).argmin(1)]
    return np.split(share, np.cumsum(many)[:-1])


def load(eye, near=30, mid=120, whole=120, bends=None, most=None, say=print):
    """Scenes for the light of what stands round `eye`: what is solid or thin, and clear panes by themselves.

    Trees within `near` metres have every leaf where the page has it. From there a tenth of the leaves
    stand for all, and beyond `mid` metres the crown keeps the form as grown. With `bends` the trees with every leaf
    share so many crowns of each form. That takes a tenth of the room, and moves the rim of a crown by some decimetres.
    `most` is how many square metres of leaf may hang over one of ground. Nothing leaves all of them.
    """
    L = Lists()
    store = Store()
    pile, panes, shapes = Pile(store), Pile(Store()), {}
    tints = store.tints
    eye = np.asarray(eye, 'f4')

    def stand(name, look, V, F, C, M, T):
        """One shape in many places. Its tint is found again by the number of the place."""
        group = mi.load_dict({'type': 'shapegroup', 'm': store.mesh(name, V, F, C, look)})
        shapes[name] = group
        for i, m in enumerate(M):
            key = f'{name}-{i}'
            shapes[key] = mi.load_dict({
                'type': 'instance',
                'to_world': mi.ScalarTransform4f(np.vstack([m, [0, 0, 0, 1]])),
                'g': group,
            })
            tints[key] = T[i]

    many = 0
    for i, part in enumerate(L.info['parts']):
        shape, m = L.info['shapes'][part['shape']], L.info['materials'][part['material']]
        look = finish.look(m)
        if look is None or not shape['triangles']:
            continue
        V, F, C = L.corners(shape), L.faces(shape), L.paints(shape)
        M, T = L.placed(part)
        # Far off, only what is large there still shades or lights anything here.
        low, high = V.min(0), V.max(0)
        size = np.linalg.norm(M[:, :, :3], axis=1).max(1) * np.linalg.norm(high - low) / 2
        middle = M[:, :, :3] @ ((low + high) / 2) + M[:, :, 3]
        away = np.maximum(0, np.linalg.norm(middle - eye, axis=1) - size)
        stays = (away < whole) | (size > 0.03 * away)
        if not stays.any():
            continue
        M, T = M[stays], T[stays]
        C = np.ones_like(V) if C is None else C
        # A triangle takes some 110 bytes, a place 1500.
        if look != 'clear' and len(F) * (len(M) - 1) * 110 > 1500 * len(M) + 2**20:
            many += len(F)
            stand(f'p{i}', look, V, F, C, M, T)
            continue
        P = np.einsum('kij,vj->kvi', M[:, :, :3], V) + M[:, None, :, 3]
        to = np.arange(len(M))[:, None, None] * len(V)
        (panes if look == 'clear' else pile).add(
            look, P.reshape(-1, 3), (F[None] + to.astype('u4')).reshape(-1, 3), (C[None] * T[:, None]).reshape(-1, 3)
        )
    close = 0
    shares = leafy(L, most) if most else [np.ones(len(tree['places'])) for tree in L.info['trees']]
    for tree, share in zip(L.info['trees'], shares):
        wood, boughs = ((L.corners(tree[k]), L.faces(tree[k])) for k in ('wood', 'boughs'))
        far, shared = {}, {}
        for row, some in zip(tree['places'], share):
            M = np.array(row[:16], 'f4').reshape(4, 4).T[:3]
            away = np.hypot(M[0, 3] - eye[0], M[2, 3] - eye[2])
            if away > mid:
                far.setdefault(some, []).append(M)
                continue
            close += away < near
            if away < near and bends:
                habit = row[17] and (min(int(row[17] * bends), bends - 1) + .5) / bends
                shared.setdefault((habit, some), []).append(M)
                continue
            put = lambda V: bent(V, row[17]) @ M[:, :3].T + M[:, 3]
            V, F = wood if away < near else boughs
            pile.add(BRANCH, put(V), F, np.broadcast_to(BARK, V.shape))
            for s in tree['leaves' if away < near else 'far']:
                V, F = L.corners(s), L.faces(s)
                pile.add(CROWN, put(V), F[kept(V, F, some)], LEAVES)
        for n, ((habit, some), those) in enumerate(shared.items()):
            white, as_ = np.ones((len(those), 3), 'f4'), lambda V: bent(V, habit)
            stand(f"b{tree['form']}-{n}", BRANCH, as_(wood[0]), wood[1], BARK, those, white)
            # The page has the leaves in up to 33 lists, each through the whole crown. A ray would look through
            # all of them, one after the other, and takes ten times as long as through one.
            V, F = joined([(L.corners(s), L.faces(s)) for s in tree['leaves']])
            stand(f"c{tree['form']}-{n}", CROWN, as_(V), F[kept(V, F, some)], LEAVES, those, white)
        for n, (some, those) in enumerate(far.items()):
            white = np.ones((len(those), 3), 'f4')
            stand(f"w{tree['form']}-{n}", BRANCH, *boughs, BARK, those, white)
            for k, s in enumerate(tree['far']):
                V, F = L.corners(s), L.faces(s)
                stand(f"l{tree['form']}-{n}-{k}", CROWN, V, F[kept(V, F, some)], LEAVES, those, white)
    say(f'{pile.triangles / 1e6:.1f} M triangles once, {many / 1e6:.1f} M in {len(shapes)} places, {close} trees leaf by leaf')
    return pile.scene(shapes), panes.scene(), store
