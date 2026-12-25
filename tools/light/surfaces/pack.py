"""Packs the traced light of a square into cells as src/light/cells.ts reads them. join.py makes one of all.

    python3 tools/light/surfaces/pack.py <layout> <folder>

Writes `cells.bin`, and `part.pkl` with where each cell is, one number for each patch, and what the cells need.
"""
import gzip
import json
import os
import pickle
import sys
import time
from multiprocessing import Value, get_context

import numpy as np
from scipy.spatial import cKDTree

from demand import TILE
from layout import Layout
from samples import PATCH, STEP, means
from shapes import moved

LUMA = np.array([.2126, .7152, .0722], 'f4')
# Side of the cells for each fineness, 5 cm to 80 cm a spot.
SIDES = [8, 16, 32, 64, 256]
PAGE = TILE + 1


# ---- numbers

def tone(E):
    """Brightness in twelve stops from 2 ** -9, and how red and how blue."""
    Y = np.maximum(E @ LUMA, 2.**-9)
    hue = np.clip(E[..., [0, 2]] / Y[..., None] / 2.5, 0, 1)
    return np.clip((np.log2(Y) + 9) / 12, 0, 1), hue


def words_of(E, way, sun):
    bright, hue = tone(E)
    bright, hue = np.round(bright * 4095).astype('u4'), np.round(hue * 1023).astype('u4')
    turn = np.round(np.clip((way + 1.008) / 2.008, 0, 1) * 255).astype('u4')
    last = np.round(np.clip(sun, 0, 1) * 255).astype('u4')
    return np.stack([
        bright | hue[..., 0] << 12 | hue[..., 1] << 22, turn[..., 0] | turn[..., 1] << 8 | turn[..., 2] << 16 | last << 24,
    ], -1)


def page_of(E, way, sun, rng, fine):
    """Two pictures of four bytes, with a grain that hides their steps. From afar nobody could see those,
    and without the grain the files are half as large."""
    bright, hue = tone(E)
    grain = rng.random(bright.shape) if fine < 3 else np.full(bright.shape, .5)
    eight = lambda v, g=0.5: np.clip(np.floor(v * 255 + g), 0, 255).astype('u1')
    turn = np.clip((way + 1.008) / 2.008, 0, 1)
    one = np.stack([eight(bright, grain), eight(hue[..., 0], grain), eight(hue[..., 1], 1 - grain), np.zeros(bright.shape, 'u1')], -1)
    return one, np.concatenate([eight(turn, grain[..., None]), eight(np.clip(sun, 0, 1))[..., None]], -1)


# ---- what is shut in, and grain

def smoothed(at, way, copy, space, E, V, sun, stray, clear, k=12):
    """Samples that lie inside something take the light of those round them. The others lose their grain:
    neighbours count as far as they differ by no more than chance can explain."""
    six = np.concatenate([at / space[:, None], way * 1.5, copy[:, None] * 1e4], 1)
    if not len(six):
        return E, V, sun
    far, who = cKDTree(six).query(six, k=min(k, len(six)), distance_upper_bound=6, workers=4)
    if far.ndim == 1:
        return E, V, sun
    who = np.where(np.isfinite(far), who, 0)
    near = np.where(np.isfinite(far), np.exp(-np.minimum(far, 9) ** 2 / 2), 0) * clear[who]
    Y = np.maximum(E @ LUMA, 1e-5)
    chance = (np.log(Y[who] / Y[:, None]) / (3 * np.hypot(stray / Y, (stray / Y)[who].T).T + .02)) ** 2
    sunny = ((sun[who] - sun[:, None]) / .15) ** 2
    alike = near * np.exp(-np.minimum(chance + sunny, 60) / 2)
    shut = clear < .15
    share = np.where(shut[:, None], near, alike)
    share[~shut, 0] = np.maximum(share[~shut, 0], 1e-3)
    share[:, 0] += 1e-6
    share /= share.sum(1, keepdims=True)
    mix = lambda a: np.einsum('ij,ij...->i...', share, a[who])
    fill = mix(sun)
    return mix(E), mix(V), np.where(shut, fill, sun)


def filled(a, clear):
    """What a picture lacks, from what lies nearest, by halves."""
    if clear.min() >= .15:
        return a
    shares, sums = [clear[..., None]], [a * clear[..., None]]
    while max(shares[-1].shape[:2]) > 1:
        w, s = shares[-1], sums[-1]
        pad = [(0, w.shape[0] % 2), (0, w.shape[1] % 2), (0, 0)]
        w, s = np.pad(w, pad), np.pad(s, pad)
        shares.append(w[::2, ::2] + w[1::2, ::2] + w[::2, 1::2] + w[1::2, 1::2])
        sums.append(s[::2, ::2] + s[1::2, ::2] + s[::2, 1::2] + s[1::2, 1::2])
    out = sums[-1] / np.maximum(shares[-1], 1e-9)
    for w, s in zip(shares[-2::-1], sums[-2::-1]):
        up = out.repeat(2, 0).repeat(2, 1)[:w.shape[0], :w.shape[1]]
        share = np.minimum(w / .15, 1)
        out = share * s / np.maximum(w, 1e-9) + (1 - share) * up
    return out


def calmed(a, stray, share, reach=3):
    """Lets each spot of a picture share its light with those round it, as far as they differ by no more than chance
    explains. A spot of 80 cm that is off by a tenth is a cloud on the wall, as the finer ones are mixed from it where
    light changes slowly, and what cleans grain takes it for a real one."""
    W, H = a.shape[:2]
    if max(W, H) < 3:
        return a
    Y = np.maximum(a[..., :3] @ LUMA, 1e-5)
    off = stray / Y
    sums, all_ = np.zeros_like(a[..., :6]), np.zeros((W, H), 'f4')
    for i in range(-reach, reach + 1):
        for j in range(-reach, reach + 1):
            if abs(i) >= W or abs(j) >= H:
                continue
            here = np.s_[max(0, -i):W - max(0, i), max(0, -j):H - max(0, j)]
            there = np.s_[max(0, i):W - max(0, -i), max(0, j):H - max(0, -j)]
            apart = np.log(Y[there] / Y[here]) / (2.5 * np.hypot(off[here], off[there]) + .01)
            w = np.exp(-(i * i + j * j) / (2 * 1.7 ** 2) - np.minimum(apart * apart, 60) / 2) * (share[there] > .1)
            sums[here] += w[..., None] * a[there][..., :6]
            all_[here] += w
    ok = (share > .1) & (all_ > 0)
    a = a.copy()
    a[ok, :6] = sums[ok] / all_[ok, None]
    return a


def cleaned(E, V):
    """Takes the grain out of a picture of light."""
    if min(E.shape[:2]) < 8:
        return E, V
    import pyoidn

    Y = np.maximum(E @ LUMA, 1e-6)[..., None]
    out = pyoidn.denoise(np.ascontiguousarray(E, 'f4'), hdr=True)
    # The way is told by how much light comes from each side.
    turn = pyoidn.denoise(np.ascontiguousarray((V + 1.01) / 2.02 * Y, 'f4'), hdr=True)
    clean = np.maximum(out @ LUMA, 1e-6)[..., None]
    return out, turn / clean * 2.02 - 1.01


def map_coordinates_all(a, x, y):
    x, y = np.clip(x, 0, a.shape[0] - 1), np.clip(y, 0, a.shape[1] - 1)
    i, j = np.minimum(x.astype(int), max(a.shape[0] - 2, 0)), np.minimum(y.astype(int), max(a.shape[1] - 2, 0))
    k, l = np.minimum(i + 1, a.shape[0] - 1), np.minimum(j + 1, a.shape[1] - 1)
    s, t = (x - i)[:, None], (y - j)[:, None]
    return (a[i, j] * (1 - t) + a[i, l] * t) * (1 - s) + (a[k, j] * (1 - t) + a[k, l] * t) * s


# ---- files

def runs(patches):
    """First and count of numbers that follow one another."""
    patches = np.asarray(patches)
    begin = np.flatnonzero(np.diff(patches, prepend=-9) != 1)
    many = np.diff(np.append(begin, len(patches)))
    return np.stack([patches[begin], many], 1).ravel().tolist()


def eight_sides(n):
    n = n / np.maximum(np.abs(n).sum(1, keepdims=True), 1e-9)
    x, y = n[:, 0], n[:, 1]
    under = n[:, 2] < 0
    sign = lambda v: np.where(v < 0, -1, 1)
    x, y = np.where(under, (1 - np.abs(y)) * sign(x), x), np.where(under, (1 - np.abs(x)) * sign(y), y)
    return np.round(np.stack([x, y], 1) * 127).astype('i1')


def places_bytes(shape, at, way):
    size = np.maximum(shape['high'] - shape['low'], 1e-12)
    share = np.round(np.clip((at - shape['low']) / size, 0, 1) * 65535).astype('<u2')
    out = np.zeros((len(at), 8), 'u1')
    out[:, :6] = share.view('u1').reshape(-1, 6)
    out[:, 6:] = eight_sides(way).view('u1')
    return out.tobytes()


def named(place):
    """What `nameOf` in src/marquetry/samples.ts makes of places in metres."""
    cells = np.floor(np.asarray(place, 'f8') / .002).astype('i8') & 0xffffffff
    h = np.full(len(cells), 0x9e3779b9, 'u8')
    for k in range(3):
        h = (h ^ cells[:, k].astype('u8')) * 0x85ebca6b & 0xffffffff
        h ^= h >> 13
    return h.astype('<u4')


def corners_bytes(corners, size):
    """The corners of a bent face: name, way, and how far round."""
    out = np.zeros((len(corners['place']), 8), 'u1')
    out[:, :4] = named(corners['place'] * np.round(size, 6)).view('u1').reshape(-1, 4)
    out[:, 4:6] = eight_sides(corners['way']).view('u1')
    out[:, 6:] = np.round(np.clip(corners['round'], 0, 1) * 16383).astype('<u2').view('u1').reshape(-1, 2)
    return out[np.lexsort(out.T[::-1])].tobytes()


def picture(a):
    """Channel by channel, each number as its difference to the one on the left."""
    a = a[..., None] if a.ndim == 2 else a
    d = a.copy()
    d[:, 1:] = a[:, 1:] - a[:, :-1]
    d[1:, 0] = a[1:, 0] - a[:-1, 0]
    return d.transpose(2, 0, 1).tobytes()


def file_of(head, parts):
    text = json.dumps(head, separators=(',', ':'), default=lambda v: v.item()).encode()
    raw = len(text).to_bytes(4, 'little') + text
    raw += b'\0' * (-len(raw) % 8)
    return gzip.compress(raw + b''.join(parts), 7, mtime=0)


def shelves(sizes, side):
    """Puts rectangles on pages of a side. Returns page, left and top of each, and how many pages."""
    order = sorted(range(len(sizes)), key=lambda i: (-sizes[i][1], -sizes[i][0]))
    out, rows, tops = [None] * len(sizes), [], []
    for i in order:
        w, h = sizes[i]
        for row in rows:
            if row[2] + w <= side and h <= row[3]:
                break
        else:
            page = next((p for p, top in enumerate(tops) if top + h <= side), None)
            if page is None:
                page = len(tops)
                tops.append(0)
            row = [page, tops[page], 0, h]
            tops[page] += h
            rows.append(row)
        out[i] = (row[0], row[2], row[1])
        row[2] += w
    return out, len(tops)


class Cells:
    def __init__(self):
        self.all = {}

    def at(self, fine, p):
        x, z = int(np.floor(p[0] / SIDES[fine])), int(np.floor(p[2] / SIDES[fine]))
        return self.all.setdefault((fine, x, z), dict(words=[], tiles=[]))


def alone(nth):
    """Each hand keeps to one core, or their threads wait for one another."""
    with nth.get_lock():
        core, nth.value = nth.value, nth.value + 1
    cores = sorted(os.sched_getaffinity(0))
    os.sched_setaffinity(0, {cores[core % len(cores)]})


def pictures(asked):
    """The tiles of a face, clean and whole, from what was traced for them. A level is one piece, however many
    tiles it has, and the coarsest comes first, as finer ones are mixed from it where light changes slowly."""
    begins, lies, clear, E, V, sun, mixed, seen, edged = (
        GIVEN[k] for k in ('begins', 'lies', 'clear', 'E', 'V', 'sun', 'mixed', 'seen', 'edged'))
    stray = GIVEN['stray']
    numbers, tiles = asked
    levels, under, out = {}, None, []
    for i, level, *one in tiles:
        levels.setdefault(level, []).append((i, *one))
    for level in sorted(levels, reverse=True):
        some = levels[level]
        xs, ys = min(t[1] for t in some), min(t[2] for t in some)
        W = max((t[1] - xs) * TILE + t[3] for t in some)
        H = max((t[2] - ys) * TILE + t[4] for t in some)
        a, share = np.zeros((W, H, 8), 'f4'), np.zeros((W, H), 'f4')
        rest = np.zeros((W, H), '?')
        part = lambda x, y, w, h: np.s_[(x - xs) * TILE:(x - xs) * TILE + w, (y - ys) * TILE:(y - ys) * TILE + h]
        for i, x, y, w, h, _ in some:
            k = slice(begins[i, 0], begins[i, 0] + w * h)
            l, at = lies[k], part(x, y, w, h)
            c = np.where(l >= 0, np.maximum(clear[l], 1e-6), 0).reshape(w, h)
            a[at] += np.concatenate([E[l], V[l], sun[l, None], stray[l, None]], 1).reshape(w, h, 8) * c[..., None]
            share[at] += c
            rest[at] |= mixed[k].reshape(w, h) & seen[i]
        own = share > .1
        rest &= ~own
        if rest.any() and under:
            X, Y = np.nonzero(rest)
            b, bx, by = under
            a[X, Y] = map_coordinates_all(b, (X + xs * TILE) / 2 - bx, (Y + ys * TILE) / 2 - by)
            share[X, Y] = 1
            a[~rest] /= np.maximum(share[~rest], 1e-9)[:, None]
        else:
            a /= np.maximum(share, 1e-9)[..., None]
        if share.max() < .1:
            # All of it lies inside something, or nobody sees it.
            continue
        if own.any():
            a = calmed(a, a[..., 7], share)
        a = filled(a, np.minimum(share, 1)).astype('f4')
        if own.any():
            a[..., :3], a[..., 3:6] = cleaned(a[..., :3], a[..., 3:6])
        spots = np.ceil(numbers[12] / 2 ** level - 1e-4)
        if numbers[:4].tolist() == [0, 0, 0, 1] and not xs and W == spots + 1:
            # A ring ends where it begins.
            a[0] = a[-1] = (a[0] + a[-1]) / 2
        under = a, xs * TILE, ys * TILE
        # Far off there are hundreds of thousands of small faces, and their samples do as well.
        if begins[some[0][0], 3] > 2 and max(W, H) < 6:
            continue
        for i, x, y, w, h, ours in some:
            at = part(x, y, w, h)
            # What says no more than the coarser picture is left out, if no edge of the sun crosses it.
            if ours and share[at].max() >= .1 and seen[i] and (own[at].any() or i in edged):
                out.append((i, level, x, y, a[at][..., :7].astype('f2')))
    return out


def main(home, folder):
    start, rng = time.time(), np.random.default_rng(3)
    say = lambda *a: print(f'{time.time() - start:.0f} s:', *a, flush=True)
    plan, home = pickle.load(open(f'{folder}/plan.pkl', 'rb')), Layout(home)
    given, got = np.load(f'{folder}/points.npz'), dict(np.load(f'{folder}/light.npz'))
    begins, frames = given['begins'], given['frames']
    masks_, mask_of, to = np.load(f'{folder}/masks.npz'), {}, 0
    dots = masks_['dots']
    for name, (w, h) in zip(masks_['names'], masks_['sizes']):
        mask_of[int(name)] = dots[to:to + w * h].reshape(w, h)
        to += w * h
    E, V, sun, clear, stray, place = (got[k] for k in ('light', 'way', 'sun', 'open', 'stray', 'place'))
    # Where the light of each number is, as neighbours share theirs.
    lies = got['lies']
    mixed, seen, coarser = got['mixed'], got['seen'], got['coarser']
    del got

    # Samples of all copies in one go.
    first_point = np.append(0, np.cumsum(given['many'], dtype='i8'))
    N = given['normal']
    who, copy_id, space = [np.zeros(0, 'i8')], [np.zeros(0, 'i8')], [np.zeros(0)]
    number = 0
    for s in plan:
        h = home.heads[s['shape']]
        kinds = h['kinds'].astype(float)
        per = [np.diff(np.append(np.arange(0, h['many'], 4 ** l), h['many'])) for l in range(5)]
        for copy, before, wants, middle, *_ in s['copies']:
            for level in np.unique(wants[wants < 5]).tolist():
                each = PATCH // 4 ** level
                words = np.flatnonzero(wants == level)[:, None] * each + np.arange(each)
                n = int((words < len(per[level])).sum())
                space.append(np.repeat(STEP * 2.**(kinds[wants == level] + level + h['less'][copy]), each)[(words < len(per[level])).ravel()])
                who.append(before + np.arange(n)), copy_id.append(np.full(n, number))
                before += n
            assert before == middle
            number += 1
    who, copy_id, space = map(np.concatenate, (who, copy_id, space))
    ids, one = np.unique(lies[who], return_index=True)
    one, ids = one[ids >= 0], ids[ids >= 0]
    E[ids], V[ids], sun[ids] = smoothed(
        place[ids], N[first_point[who[one]]], copy_id[one], space[one], E[ids], V[ids], sun[ids], stray[ids], clear[ids],
    )
    say(len(ids) / 1e6, 'M samples smoothed')

    # Pictures of each face, some faces at a time beside one another.
    tile, asked, pages = 0, {}, {}
    for s in plan:
        for ci, *_, tiles, numbers in s['copies']:
            for i, (face, *one) in enumerate(tiles):
                asked.setdefault((s['shape'], ci, face), (numbers[face], []))[1].append((tile + i, *one))
            tile += len(tiles)
    global GIVEN
    GIVEN = dict(begins=begins, lies=lies, clear=clear, E=E, V=V, sun=sun, stray=stray, mixed=mixed, seen=seen, edged=set(mask_of))
    # Those with the most spots first, as one of them can take as long as thousands of others.
    order = sorted(asked, key=lambda name: -sum(w * h for *_, w, h, _ in asked[name][1]))
    with get_context('fork').Pool(4, alone, [Value('i', 0)]) as pool:
        for name, some in zip(order, pool.imap(pictures, [asked[name] for name in order], chunksize=4)):
            for i, level, x, y, a in some:
                pages[i] = (*name, level, x, y, a.astype('f4'))
    pages = dict(sorted(pages.items()))
    say(len(pages), 'tiles ready of', tile)

    # Into cells.
    cells, coarse, block, shapes, faces_of = Cells(), [], 0, {}, {}
    for s in plan:
        h, si = home.heads[s['shape']], s['shape']
        first, kinds = int(home.first[si]), h['kinds'].astype(int)
        for ci, before, wants, _, _, numbers in s['copies']:
            faces_of[si, first + ci] = numbers
            stands = moved(h['M'][ci].astype('f8'), h['middles'])
            by, words = {}, np.zeros((len(wants), 2), 'u4')
            for level in range(4):
                each = PATCH // 4 ** level
                many = -(-h['many'] // 4 ** level)
                for p in np.flatnonzero(wants == level):
                    n = min(each, many - p * each)
                    k = lies[before:before + n]
                    before += n
                    a, l = np.concatenate([E[k], V[k], sun[k, None]], 1), level
                    # From here on, as neighbours say the same.
                    from_ = level + coarser[block]
                    block += 1
                    while l < 4:
                        if l >= from_:
                            fine = int(np.clip(np.ceil(kinds[p] + l + h['less'][ci] - 1e-6), 0, 4))
                            by.setdefault((fine, l), []).append((p, a))
                        a, l = means(a, 1), l + 1
                    words[p] = words_of(a[:, :3], a[:, 3:6], a[:, 6])[0]
            p = np.flatnonzero(wants == 4)
            block += len(p)
            k = lies[before:before + len(p)]
            words[p] = words_of(E[k], V[k], sun[k])
            p = np.flatnonzero(wants < 5)
            coarse.append((si, ci, p, words[p]))
            for (fine, level), some in by.items():
                at = {}
                for p, a in some:
                    x, z = np.floor(stands[p][[0, 2]] / SIDES[fine]).astype(int)
                    at.setdefault((fine, int(x), int(z)), []).append((p, a))
                for name, those in at.items():
                    cells.all.setdefault(name, dict(words=[], tiles=[]))['words'].append((si, first + ci, level, those))
    for i, (si, ci, face, level, x, y, a) in pages.items():
        f, (_, w, h, fine, _) = frames[i], begins[i]
        middle = f[:3] + f[3:6] * (w - 1) / 2 + f[6:9] * (h - 1) / 2
        cells.at(int(fine), middle)['tiles'].append((i, si, int(home.first[si]) + ci, face, level, x, y, a))
    say(len(cells.all), 'cells')

    out, at, spans, shared, bent = open(f'{folder}/cells.bin', 'wb'), 0, [], set(), {}
    for name in sorted(cells.all):
        cell = cells.all[name]
        head = dict(places=[], words=[], faces=[], pages=0, masks=0, tiles=[], shared=[])
        places, words = [], []
        need = {}
        for si, copy, level, those in cell['words']:
            those.sort(key=lambda one: one[0])
            p = np.array([one[0] for one in those])
            a = np.concatenate([one[1] for one in those])
            head['words'].append([copy, level, runs(p)])
            words.append(words_of(a[:, :3], a[:, 3:6], a[:, 6]).astype('<u4').tobytes())
            need.setdefault((si, level), set()).update(p.tolist())
        for (si, level), some in need.items():
            h = home.heads[si]
            if len(h['M']) > 1:
                shared.add(si)
                head['shared'].append([si, level])
                continue
            if si not in shapes:
                shape = home.shape(si)
                shapes[si] = (shape.at / shape.size).astype('f4'), (shape.way * shape.size).astype('f4')
            some, (lie, way) = np.array(sorted(some)), shapes[si]
            for kind in np.unique(h['kinds'][some]):
                p = some[h['kinds'][some] == kind]
                k = np.concatenate([np.arange(q * PATCH, min((q + 1) * PATCH, h['many'])) for q in p])
                # Patches are full but for the last, so means go patch by patch.
                head['places'].append([si, level, runs(p), STEP * 2.**(int(kind) + level)])
                places.append(places_bytes(h, means(lie[k], level), means(way[k], level)))
        numbers, faces = [], {}
        for one in cell['tiles']:
            faces.setdefault((one[1], one[2]), set()).add(one[3])
            if one[3] < home.heads[one[1]]['bent']:
                bent.setdefault(one[1], set()).add(one[3])
        for (si, copy), ids in faces.items():
            ids = sorted(ids)
            head['faces'].append([copy, ids])
            numbers.append(np.stack([faces_of[si, copy][k] for k in ids]).astype('<f4').tobytes())
        laid, many = shelves([one[7].shape[:2] for one in cell['tiles']], PAGE)
        sheets = np.zeros((many, 2, PAGE, PAGE, 4), 'u1')
        edged = [one for one in cell['tiles'] if one[0] in mask_of]
        cut, count = shelves([tuple(np.array(mask_of[one[0]].shape) // 4) for one in edged], PAGE)
        # Four in one another, one in each channel.
        fours = -(-count // 4)
        masks = np.zeros((4 * fours, 4 * PAGE, 4 * PAGE), 'u1')
        where = {}
        for one, (m, left, top) in zip(edged, cut):
            a = mask_of[one[0]].T
            masks[m, 4 * top:4 * top + a.shape[0], 4 * left:4 * left + a.shape[1]] = a
            where[one[0]] = (m, left, top)
        for (i, si, copy, face, level, x, y, a), (page, left, top) in zip(cell['tiles'], laid):
            one, two = page_of(a[..., :3], a[..., 3:6], a[..., 6], rng, name[0])
            w, h = a.shape[:2]
            sheets[page, 0, top:top + h, left:left + w] = one.transpose(1, 0, 2)
            sheets[page, 1, top:top + h, left:left + w] = two.transpose(1, 0, 2)
            head['tiles'].append([copy, face, level, x, y, page, left, top, *where.get(i, (-1, 0, 0))])
        head['pages'], head['masks'] = many, fours
        file = file_of(head, [*places, *words, *numbers, *[picture(p) for sheet in sheets for p in sheet], *[picture(np.moveaxis(m, 0, -1)) for m in masks.reshape(-1, 4, 4 * PAGE, 4 * PAGE)]])
        out.write(file)
        spans.append((*name, at, at + len(file)))
        at += len(file)
    out.close()
    pickle.dump(dict(cells=spans, coarse=coarse, shared=shared, bent=bent), open(f'{folder}/part.pkl', 'wb'), protocol=5)
    sizes = {f: sum(b - a for e, *_, a, b in spans if e == f) for f in range(5)}
    say(f'cells {at / 1e6:.1f} MB', {k: round(v / 1e6, 2) for k, v in sizes.items()})


if __name__ == '__main__':
    main(*sys.argv[1:3])
