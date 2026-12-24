"""Read the finished squares as the page does and hold them against the scene itself:
python3 check.py FOLDER [LOOKS] [X0 Z0 X1 Z1]

Visitors stand all over the fair and look every way. For what they see within 40 m this tells, by
squares of 67 m: how much has no light of its own, where sun and shade are the wrong way round, and
where it is black although open sky stands over it. The worst places are written down with their
points, to go and look at. Leaves have no stored light and count for nothing.
"""
import gzip
import io
import json
import os
import sys

import numpy as np
from PIL import Image

import common as C
from common import S, rise, side as across_sun
from layers import BLOCK, LOW, LUMA, ORIGIN, SIDE, STOPS, WIDE
from look import light
from seen import stands
from square import near

FAR = 40.0
NEAR = [30, 70]
SAYS = '{}: {:.2f} % without light, {:.2f} % sun wrong, {:.2f} % too black, {:.2f} % much darker than the truth, {:.2f} % much paler'


def opened(index, table):
    """The table of blocks, the words of each and its second faces. Old files have none of these."""
    blocks, most = index[table:], int(index[:table].max(initial=0))
    if len(blocks) == most * 64:
        return index[:table], blocks.reshape(-1, 4), np.zeros((most, 4), 'u4')
    blocks = blocks.reshape(-1, 17, 4)
    return index[:table], blocks[:, 1:].reshape(-1, 4), blocks[:, 0]


# A cube is cut into this many slices along the way its face looks, and a slice may hold a face of its own.
SLICES = 4


class Store:
    def __init__(self, folder):
        self.folder, self.held = folder, {}
        with open(f'{folder}/fine.json') as file:
            self.plan = json.load(file)
        self.there = {tuple(s[:3]) for s in self.plan['squares']}

    def square(self, at):
        if at not in self.held:
            if len(self.held) > 60:
                self.held.pop(next(iter(self.held)))
            self.held[at] = self.read(at) if at in self.there else None
        return self.held[at]

    def read(self, at):
        with open('{}/{}-{}-{}.fine'.format(self.folder, *at), 'rb') as file:
            raw = file.read()
        tiles, edges, ground, high, *sizes = np.frombuffer(raw[:36], 'u4').astype(int)
        parts, start = [], 36
        for size in sizes:
            parts.append(raw[start : start + size])
            start += size
        index = np.frombuffer(gzip.decompress(parts[0]), 'u4')
        grey = lambda b: np.asarray(Image.open(io.BytesIO(b)).convert('L'))
        table = -(-WIDE * high * WIDE * 6 // 4) * 4
        return dict(
            ground=ground, high=high, **dict(zip(('table', 'words', 'second'), opened(index, table))),
            bright=grey(parts[1]), sun=grey(parts[2]), edge=grey(parts[4]) if edges else None,
        )

    def tile(self, layer, p, n, axis):
        """Brightness (logarithm) and sun at points, and whether this layer holds them."""
        ahead = n[np.arange(len(p)), axis] > 0
        q = p.astype('f8').copy()
        q[np.arange(len(p)), axis] += np.where(ahead, -0.012, 0.012)
        r = (q - ORIGIN) / (SIDE * 2**layer)
        c = np.floor(r).astype(int)
        b = c // BLOCK
        s = b[:, [0, 2]] // WIDE
        bright, sun, found = np.zeros(len(p)), np.zeros(len(p)), np.zeros(len(p), bool)
        for x, z in np.unique(s, axis=0):
            one = self.square((layer, int(x), int(z)))
            if one is None:
                continue
            k = np.flatnonzero((s == [x, z]).all(1))
            y = b[k, 1] - one['ground']
            ok = (y >= 0) & (y < one['high'])
            k, y = k[ok], y[ok]
            i = (((b[k, 0] - x * WIDE) * one['high'] + y) * WIDE + b[k, 2] - z * WIDE) * 6 + axis[k] * 2 + ahead[k]
            slot = one['table'][i].astype(int)
            k, slot = k[slot > 0], slot[slot > 0]
            m = c[k] % BLOCK
            bit = (m[:, 0] * BLOCK + m[:, 1]) * BLOCK + m[:, 2]
            w = one['words'][(slot - 1) * 16 + bit // 32]
            flag = np.uint32(1) << (bit % 32).astype('u4')
            has = (w[:, 0] & flag) != 0
            k, w, flag, slot, bit = k[has], w[has], flag[has], slot[has], bit[has]
            f = r[k] - c[k]
            w = self.second(one, w, slot, bit, flag, f[np.arange(len(k)), axis[k]])[0]
            before = lambda words: np.bitwise_count(words & (flag - np.uint32(1))).astype(int)
            t = w[:, 1].astype(int) + before(w[:, 0])
            u = np.where(axis[k] == 0, f[:, 1], f[:, 0])
            v = np.where(axis[k] == 2, f[:, 1], f[:, 2])
            row = one['bright'].shape[1] // 8
            blend = lambda a, X, Y, size: self.blend(a, X, Y, u * (size - 1), v * (size - 1))
            X, Y = t % row * 8, t // row * 8
            bright[k] = blend(one['bright'], X, Y, 8) * STOPS + LOW
            sun[k] = blend(one['sun'], X, Y, 8)
            sharp = np.flatnonzero((w[:, 2] & flag) != 0)
            if len(sharp):
                e = (w[:, 3].astype(int) + before(w[:, 2]))[sharp]
                wide, tall = one['edge'].shape[1] // 32, one['edge'].shape[0] // 4
                at, part = e // 4, e % 4
                sun[k[sharp]] = self.blend(one['edge'], at % wide * 32, part * tall + at // wide * 32, u[sharp] * 28, v[sharp] * 28)
            found[k] = True
        return bright, sun, found

    @staticmethod
    def second(one, w, slot, bit, flag, deep):
        """The words of the slice that a point lies in, where that has a face of its own, and which have."""
        its = one['second'][slot - 1, np.minimum((deep * SLICES).astype(int), SLICES - 1)].astype(int)
        there = np.flatnonzero(its)
        other = one['words'][(its[there] - 1) * 16 + bit[there] // 32]
        has = (other[:, 0] & flag[there]) != 0
        w, own = w.copy(), np.zeros(len(w), bool)
        w[there[has]], own[there[has]] = other[has], True
        return w, own

    @staticmethod
    def blend(a, X, Y, u, v):
        i, j = u.astype(int), v.astype(int)
        f, g = u - i, v - j
        at = lambda di, dj: a[np.minimum(Y + j + dj, a.shape[0] - 1), np.minimum(X + i + di, a.shape[1] - 1)] / 255
        return (at(0, 0) * (1 - f) + at(1, 0) * f) * (1 - g) + (at(0, 1) * (1 - f) + at(1, 1) * f) * g

    def light(self, p, n, metres):
        """As fineLit in src/renderer/fine.ts."""
        start = np.where(metres < NEAR[0], 0, np.where(metres < NEAR[1], 1, 2))
        bright, sun, found = np.zeros(len(p)), np.zeros(len(p)), np.zeros(len(p), bool)
        order = np.argsort(-np.abs(n), 1, kind='stable')
        for which in (0, 1):
            axis = order[:, which]
            for layer in range(3):
                k = np.flatnonzero(~found & (start <= layer) & ((which == 0) | (np.abs(n[np.arange(len(p)), axis]) > 0.35)))
                if len(k):
                    b, s, f = self.tile(layer, p[k], n[k], axis[k])
                    bright[k[f]], sun[k[f]], found[k[f]] = b[f], s[f], True
        return bright, sun, found


def disc(rng, n):
    r, b = 0.00465 * np.sqrt(rng.random(n)), 6.2832 * rng.random(n)
    return S + (r * np.cos(b))[:, None] * across_sun + (r * np.sin(b))[:, None] * rise


def main(folder, looks=2000, *area):
    store, rng = Store(folder), np.random.default_rng(5)
    x0, z0, x1, z1 = map(float, area) if area else store.plan['within']
    whole = 67.2
    rows, worst = [], []
    for x in np.arange(ORIGIN[0] + np.floor((x0 - ORIGIN[0]) / whole) * whole, x1, whole):
        for z in np.arange(ORIGIN[2] + np.floor((z0 - ORIGIN[2]) / whole) * whole, z1, whole):
            layer1 = (1, round((x - ORIGIN[0]) / whole), round((z - ORIGIN[2]) / whole))
            if layer1 not in store.there:
                continue
            C.load(near(*layer1[1:], 160))
            C.stone = np.abs(C.albedo - np.array([0.36, 0.32, 0.26])).max(1) < 0.004
            eyes = stands(np.array([x, 0, z]), np.array([x + whole, 0, z + whole]), 0)
            if len(eyes) < 40:
                continue
            eye = eyes[rng.integers(len(eyes), size=int(looks))].astype('f4')
            turn, tilt = 6.2832 * rng.random(len(eye)), np.radians(rng.normal(-5, 14, len(eye)))
            way = np.stack([np.cos(turn) * np.cos(tilt), np.sin(tilt), np.sin(turn) * np.cos(tilt)], 1).astype('f4')
            q = C.scene.run(eye, way, output=1)
            prim, far = q['primID'].astype(int), q['tfar']
            hit = np.flatnonzero((prim >= 0) & (far < FAR) & (far > 0.3))
            hit = hit[(C.leaf[prim[hit]] == 0) & ~C.stone[prim[hit]]]
            t = np.asarray(C.tris[prim[hit]], 'f8')
            n = np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0])
            n /= np.maximum(np.linalg.norm(n, axis=1), 1e-12)[:, None]
            n *= -np.sign((n * way[hit]).sum(1))[:, None]
            p = eye[hit] + way[hit] * far[hit][:, None]
            own = ((p[:, [0, 2]] > [x, z]) & (p[:, [0, 2]] < [x + whole, z + whole])).all(1)
            hit, p, n = hit[own], p[own], n[own]
            bright, sun, found = store.light(p, n, far[hit])
            # What the scene itself says: 24 rays to the sun and 32 to the sky.
            o = (p + n * 0.012).astype('f4')
            free = lambda d: C.scene.run(o, d.astype('f4'), query='OCCLUDED') < 0
            true = np.mean([free(disc(rng, len(o))) for _ in range(24)], 0) * ((n @ S) > 0)
            sky = np.zeros(len(o))
            for _ in range(32):
                d = rng.normal(size=o.shape)
                d /= np.linalg.norm(d, axis=1)[:, None]
                d += n
                d /= np.maximum(np.linalg.norm(d, axis=1), 1e-6)[:, None]
                sky += (d[:, 1] > 0) * free(d) / 32
            # Eyes that landed in a closed booth see nothing that a visitor could.
            day = (sky > 0) | (true > 0)
            p, n, hit, bright, sun, found, true, sky = (a[day] for a in (p, n, hit, bright, sun, found, true, sky))
            facing = (n @ S) > 0.05
            wrong = found & facing & (np.abs(sun - true) > 0.6)
            black = found & (sky > 0.15) & (bright < np.log2(np.maximum(sky, 1e-3)) - 2)
            # The light of sky and bounces traced anew at these very points. A stop and a half shows as a patch.
            _, open_, back, _ = C.many(p + n * 0.012, n, 256, size=500, tell='  truth of')
            right = np.log2(np.maximum(light(np.concatenate([open_, back], 1)) @ LUMA, 2.0**LOW))
            off = np.where(found, bright - right, 0)
            dark, pale = off < -1.5, (off > 1.5) & (bright > -4)
            rows.append((*layer1[1:], len(p), *(100 * a.mean() for a in (~found, wrong, black, dark, pale))))
            print(SAYS.format('square {} {}: {} looks'.format(*rows[-1][:3]), *rows[-1][3:]), flush=True)
            for name, bad in (('without', ~found), ('sun', wrong), ('black', black), ('dark', dark), ('pale', pale)):
                for i in np.flatnonzero(bad)[:40]:
                    mesh = int(prim[hit[i]])
                    worst.append(dict(fault=name, eye=eye[hit[i]].round(2).tolist(), at=p[i].round(2).tolist(), face=n[i].round(2).tolist(), sun=[round(float(sun[i]), 2), round(float(true[i]), 2)], bright=round(float(bright[i]), 2), sky=round(float(sky[i]), 2), triangle=mesh))
    if rows:
        r = np.array(rows)
        w = r[:, 2] / r[:, 2].sum()
        print(SAYS.format(f'all {len(r)} squares', *(r[:, 3:] * w[:, None]).sum(0)))
    with open(f'{folder}/check.json', 'w') as file:
        json.dump(worst, file)


if __name__ == '__main__':
    main(*sys.argv[1:])
