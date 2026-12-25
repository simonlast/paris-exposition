"""The whole fair for Mitsuba, from tools/fair.mjs: every shape once, with real finishes and every leaf.

Colours are the page's own. A shape that stands often is kept once and placed many times.
"""
import json
import os

import mitsuba as mi
import numpy as np

import finish
from neighbours import grows, holds

HOME = os.environ.get('FAIR', '.test/fair')
BARK, LEAVES = np.array([0.095, 0.079, 0.054], 'f4'), np.array(finish.CROWN, 'f4')
BRANCH, CROWN = (finish.MATT, 1.0, 0.0), (finish.LEAF, 1.0, 0.0, 'crown')


class Lists:
    def __init__(self, home=HOME):
        self.info = json.load(open(home + '/fair.json'))
        kinds = {'position': 'f4', 'index': 'u4', 'paint': 'u1', 'uv': 'f4', 'place': 'f4', 'tint': 'f4', 'growth': 'u1', 'thick': 'u1'}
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


def grown(V, F, growth, block, radius):
    """The leaves that its neighbours leave a tree, before it bends: each shrinks to where it begins, or is gone."""
    if not block:
        return V, F
    # All triangles of a leaf begin at its foot.
    foot = np.repeat(F[:, 0], 3)
    size = grows(V[foot], growth, block, radius)
    stays = size[::3] > 0
    corner = np.repeat(stays, 3)
    foot, tip, size = foot[corner], F.ravel()[corner], size[corner, None]
    return V[foot] + (V[tip] - V[foot]) * size, np.arange(3 * stays.sum(), dtype='u4').reshape(-1, 3)


def some(V, F, share):
    """Some of the leaves, whole ones. The triangles of a leaf share their first corner, so its place decides."""
    spot = np.round(V[F[:, 0]] * 1000).astype('i8') @ np.array([73856093, 19349663, 83492791])
    return F[(spot.astype('u8') * np.uint64(11400714819323198485) >> np.uint64(40)) / 2**24 < share]


def joined(lists):
    """Several lists of corners and triangles as one."""
    first = np.cumsum([0] + [len(V) for V, _ in lists])
    return np.concatenate([V for V, _ in lists]), np.concatenate([F + to.astype(F.dtype) for (_, F), to in zip(lists, first)])


def load(eye, near=30, mid=120, whole=120, bends=None, say=print):
    """Scenes for the light of what stands round `eye`: what is solid or thin, and clear panes by themselves.

    Trees within `near` metres have every leaf where the page has it. From there a tenth of the leaves
    stand for all, and beyond `mid` metres the crown keeps the form as grown, with the share of its leaves that
    its neighbours leave it. With `bends` the trees with every leaf that stand alone share so many crowns of each form,
    which moves the rim of a crown by some decimetres.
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
    for tree in L.info['trees']:
        wood, boughs = ((L.corners(tree[k]), L.faces(tree[k])) for k in ('wood', 'boughs'))
        far, shared = {}, {}
        # The page has the leaves in up to 33 lists, each through the whole crown. A ray would look through
        # all of them, one after the other, and takes ten times as long as through one.
        leaves, few = (joined([(L.corners(s), L.faces(s)) for s in tree[k]]) for k in ('leaves', 'far'))
        for row in tree['places']:
            M = np.array(row[:16], 'f4').reshape(4, 4).T[:3]
            habit, block = row[17], row[19]
            away = np.hypot(M[0, 3] - eye[0], M[2, 3] - eye[2])
            if away > mid:
                share = np.ceil(block % 1 * 8) / 8 if block else 1
                far.setdefault(share, []).append(M)
                continue
            close += away < near
            if away < near and bends and not block:
                habit = habit and (min(int(habit * bends), bends - 1) + .5) / bends
                shared.setdefault(habit, []).append(M)
                continue
            put = lambda V: bent(V, habit) @ M[:, :3].T + M[:, 3]
            limb = 'wood' if away < near else 'boughs'
            V, F = wood if away < near else boughs
            if block:
                thick = (L.thick[tree[limb]['thick']:][:len(V)] / np.float32(255)) ** 2
                F = F[holds(V, thick, L.growth, block, tree['radius'])[F].any(1)]
            pile.add(BRANCH, put(V), F, np.broadcast_to(BARK, V.shape))
            V, F = grown(*(leaves if away < near else few), L.growth, block, tree['radius'])
            if len(F):
                pile.add(CROWN, put(V), F, LEAVES)
        for n, (habit, those) in enumerate(shared.items()):
            white, as_ = np.ones((len(those), 3), 'f4'), lambda V: bent(V, habit)
            stand(f"b{tree['form']}-{n}", BRANCH, as_(wood[0]), wood[1], BARK, those, white)
            stand(f"c{tree['form']}-{n}", CROWN, as_(leaves[0]), leaves[1], LEAVES, those, white)
        for n, (share, those) in enumerate(far.items()):
            white = np.ones((len(those), 3), 'f4')
            stand(f"w{tree['form']}-{n}", BRANCH, *boughs, BARK, those, white)
            stand(f"l{tree['form']}-{n}", CROWN, few[0], some(*few, share), LEAVES, those, white)
    say(f'{pile.triangles / 1e6:.1f} M triangles once, {many / 1e6:.1f} M in {len(shapes)} places, {close} trees leaf by leaf')
    return pile.scene(shapes), panes.scene(), store
