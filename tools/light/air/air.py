"""The soft light of the walk: what comes from the sky and off walls and ground, in cells of the air.

    python3 tools/light/air/air.py squares <eyes.npy>                                  the squares, one a line
    python3 tools/light/air/air.py <eyes.npy> <file.npz> --square=<x>,<z>,<side>        one of them
    python3 tools/light/air/air.py join <folder of the page> <file.npz> ...             the two files of the page
    python3 tools/light/air/air.py lay <folder of the page> <NAME.light> <its other file> <file.npz> ...  a second trace over the first
    python3 tools/light/air/air.py <eyes.npy> <file.npz> --square=<x>,<z>,<side> --apart=<start>,<other>,<start>,<other>
                                                                                        where two traces differ
    python3 tools/light/air/air.py finest <out.npz> <file.npz>                          the finest cells of a square

A cell says how much light comes from all sides and where most of it comes from, so that everything takes what falls
on its own side: walls, ground, leaves, and shapes that are newer than the trace. Cells are half a metre wide where
people walk and grow with the distance, and dark ones are asked more often. The sun itself is not in it, as its shadows are drawn live. docs/soft-light.md
says why, src/light/air.ts reads the files.
"""
import gzip
import hashlib
import json
import os
import sys
from multiprocessing import Pool

import numpy as np
from scipy.ndimage import distance_transform_edt
from scipy.spatial import cKDTree

# How wide the cells of each level are, in metres. A block has so many along each side, and the lowest begin here.
CELLS, BLOCK, LOW = [.5, 1., 2., 8.], 32, -8.
SIDE = 64
# Levels with small cells are kept only so near to where anybody stands. The first only from so far below their feet
# up to so far above.
BESIDE, BELOW, ABOVE = [12, 40], 1., 3.5
# How many places of a cell are asked, with how many rays each.
PLACES, RAYS = [6, 6, 8, 24], 24
# In a room the light comes in by a few windows, so its cells are asked more often and with more rays. The finest
# ones fill it up to the ceiling: a wide cell there is half loft, and made black clouds.
INDOORS = dict(places=16, rays=64, dark=.003, room=True)
# Under a roof, in an arcade or a porch most rays end on dark walls too, and few cells beside each other are alike.
# At Saint-Pons the light on the inner wall strayed by .30 of a stop as it is asked outdoors and by .20 like this.
# Those are the cells with less light than `under`, where open ground has 1 of the sky alone.
UNDER, COVERED = .35, dict(places=16, rays=64, dark=.003)
# So are those whose places tell different things, where a wall or an edge stands in them. Britain's niche had round
# spots a third of a stop too dark. So far may the mean of a cell be off by chance, in stops.
STRAY = .22
# Where two traces of a cell lie over a stop apart, one of them asked it badly by chance: only behind a wall that
# stands aslant in it, or only through one. Places spread evenly, so many along each side, find each part of it.
APART, EVENLY = 21, 4
# Under a roof the finest cells go on to so high above the feet. The wider ones hold half the day above it.
ROOFED = 6.
EYE = 1.62


def indoors(at, more, over=False):
    """Which places lie in one of the fair's rooms, or no further than `more` outside its walls. With `over` those
    that lie so little above its ceiling."""
    out = np.zeros(len(at), '?')
    for room in json.load(open('src/baked/bounceGrid.json'))['rooms']:
        a, d = np.radians(room['turn']), at - room['at']
        x, z = np.cos(a) * d[:, 0] - np.sin(a) * d[:, 2], np.sin(a) * d[:, 0] + np.cos(a) * d[:, 2]
        w, h, l = room['size']
        out |= (abs(x) < w / 2 + more) & (abs(z) < l / 2 + more) & (d[:, 1] > (h if over else -more)) & (d[:, 1] < h + more)
    return out


def near(eyes, x, z):
    """Whether light is kept in a square. Of the others only the trees have some (crowns.py)."""
    return cKDTree(eyes[:, [0, 2]]).query([x + SIDE / 2, z + SIDE / 2])[0] < SIDE / 2 ** .5 + 60


def squares(eyes):
    low, high = np.floor((eyes[:, [0, 2]].min(0) - 60) / SIDE) * SIDE, eyes[:, [0, 2]].max(0) + 60
    many = int(np.ceil((high - low).max() / SIDE))
    print(f'round:{low[0]:.0f},{low[1]:.0f},{many * SIDE}')
    for i in range(many):
        for j in range(many):
            print(f'{low[0] + i * SIDE:.0f},{low[1] + j * SIDE:.0f},{SIDE}')


# As finely as anybody can see: brightness in 255 steps, hues and ways in 63.
STEPS = np.array([255, 63, 63, 1, 63, 63, 63, 63])
SIDES = np.array([[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]])
# Light from above is bluer than light off walls and ground. So much red goes for one of blue.
TILT = np.array([-.5, 1])


def seen(at, P, rays, seed, reach):
    """For each place what falls on a face that looks to each of the six sides. Then how much such faces stand
    closer than `reach` behind it, how open the place is, and how much of what it sees are the backs of things, as
    it is inside a body."""
    import drjit as dr
    import finish
    import mitsuba as mi
    from place import coloured, light

    n = len(P)
    who = dr.repeat(dr.arange(mi.UInt32, n), rays)
    light.fresh.turn = seed * 1_000_003 % 2**32
    r = light.fresh(n * rays).next_2d()
    r.x = (dr.arange(mi.UInt32, n * rays) % rays + r.x) / rays
    o, d = dr.gather(mi.Point3f, mi.Point3f(P.T.astype('f4')), who), mi.warp.square_to_uniform_sphere(r)
    si = at.solid.ray_intersect(mi.Ray3f(o, d), mi.RayFlags.Minimal, coherent=False, active=True)
    mean = lambda v: np.array(dr.block_reduce(dr.ReduceOp.Add, v, rays)) / rays
    # Leaves and cloth have two fronts.
    thin = at.finish(si, si.is_valid())[0]
    thin = (thin == finish.LEAF) | (thin == finish.CLOTH)
    behind = si.is_valid() & (dr.dot(si.n, d) > 0)
    backs = mean(dr.select(behind & ~thin, mi.Float(1), 0))
    open_ = mean(dr.select(si.is_valid(), dr.minimum(si.t / .4, 1), 1))
    sky, thrown = light.arriving(at, o, d)
    falls, stands = [], []
    for side in SIDES.astype('f4'):
        cos = dr.maximum(dr.dot(d, mi.Vector3f(*map(float, side))), 0) * 4
        falls.append(coloured(mean(sky * cos).T, mean(thrown * cos).T))
        face = dr.maximum(dr.dot(si.n, mi.Vector3f(*map(float, side))), 0)
        stands.append(mean(dr.select(si.is_valid() & ~behind & (si.t < reach), face * face, 0)))
    return np.stack(falls, 1), np.stack(stands, 1), open_, backs


def buried(at, P, seed, rays=8):
    """Which places surely lie inside a body: few rays tell, and all others would be spent for nothing."""
    import drjit as dr
    import finish
    import mitsuba as mi
    from place import light

    n = len(P)
    who = dr.repeat(dr.arange(mi.UInt32, n), rays)
    light.fresh.turn = seed * 1_000_003 % 2**32
    o, d = dr.gather(mi.Point3f, mi.Point3f(P.T.astype('f4')), who), mi.warp.square_to_uniform_sphere(light.fresh(n * rays).next_2d())
    si = at.solid.ray_intersect(mi.Ray3f(o, d), mi.RayFlags.Minimal, coherent=False, active=True)
    thin = at.finish(si, si.is_valid())[0]
    behind = si.is_valid() & (dr.dot(si.n, d) > 0) & (thin != finish.LEAF) & (thin != finish.CLOTH)
    return np.array(dr.block_reduce(dr.ReduceOp.Add, dr.select(behind, mi.Float(1), 0), rays)) > rays / 2


def lit(at, low, cell, seed, places, rays=RAYS, dark=.02, room=False, evenly=0):
    """What falls on the six sides in cells that begin at `low`, and how much each side counts. A side is asked most
    where a face stands that looks there. So a wall has the light from before it, and its back in the same cell
    that of the room."""
    rng = np.random.default_rng(seed)
    total, weight = np.zeros((len(low), 6, 3)), np.zeros((len(low), 6))
    # How many places counted, the sum of their brightness in stops, and that of its squares.
    told_ = np.zeros((3, len(low)))
    for turn in range(places):
        for part, k in enumerate(np.array_split(np.arange(len(low)), max(1, len(low) * rays // 4_800_000))):
            asked = rng.random((len(k), 3))
            if evenly:
                asked = (asked + np.unravel_index(turn, [evenly] * 3)) / evenly
            asked = low[k] + asked * cell
            if evenly:
                own = ~buried(at, asked, seed + 97 * turn + part)
                k, asked = k[own], asked[own]
                if not len(k):
                    continue
            got, stands, open_, backs = seen(at, asked, rays, seed + 97 * turn + part, 1.5 * cell)
            # What shows of a hedge or a wall is where it is open. In a gap between two slabs nobody sees anything.
            # Nor does anybody see the inside of a hollow body, where next to no light comes.
            hollow = got.mean((1, 2)) < dark
            # The day on a roof is a hundred times that under its ceiling, and shone through as bright spots.
            if room:
                hollow |= indoors(asked, cell, over=True)
            w = np.where((backs > .1) | (open_ < .2) | hollow, 0, open_ ** 2)[:, None] * (stands + .003)
            total[k] += got * w[..., None]
            weight[k] += w
            stops = np.log2(np.maximum(got.mean((1, 2)), 1e-4))
            told_[:, k] += np.where(w.any(-1), [np.ones(len(k)), stops, stops ** 2], 0)
    many = np.maximum(told_[0], 1)
    stray = np.sqrt(np.maximum(told_[2] / many - (told_[1] / many) ** 2, 0) / many)
    return total, weight, stray


def roofed(at, eyes, x, z, side):
    """Which of the finest cells above ABOVE stand under a roof."""
    import drjit as dr
    import finish
    import mitsuba as mi

    cell = CELLS[0]
    many = int(side / cell)
    c, y = (np.arange(many) + .5) * cell, LOW + (np.arange(BLOCK) + .5) * cell
    to = np.stack(np.meshgrid(x + c, z + c, indexing='ij'), -1).reshape(-1, 2)
    out = np.zeros((many * many, BLOCK), '?')
    far, which = cKDTree(eyes[:, [0, 2]]).query(to)
    k = np.flatnonzero(far < BESIDE[0])
    if len(k):
        feet = eyes[which[k], 1] - EYE
        from_ = np.stack([to[k, 0], feet + EYE, to[k, 1]], 1).astype('f4')
        si = at.solid.ray_intersect(mi.Ray3f(mi.Point3f(from_.T), mi.Vector3f(0, 1, 0)), mi.RayFlags.Minimal, coherent=False, active=True)
        leaf = np.array(at.finish(si, si.is_valid())[0] == finish.LEAF)
        top = np.where(np.array(si.is_valid()) & ~leaf, np.array(si.t) + EYE, 0)
        # Half a cell over the ceiling, so that the ceiling itself has light. A low roof is held already.
        high = np.where((top > ABOVE - cell) & (top < ROOFED + 2), np.minimum(top + cell, ROOFED), 0)
        out[k] = (y > (feet + ABOVE)[:, None]) & (y < (feet + high)[:, None])
    return out.reshape(many, many, BLOCK).transpose(0, 2, 1)


def calm(total, weight):
    """Cells share their light with those beside them, side by side as far as that is alike. Both lie in a box."""
    from place import LUMA

    Y = np.log2(np.maximum(total @ LUMA / np.maximum(weight, 1e-12), 1e-4))
    out, all_ = total.copy(), weight.copy()
    for axis in range(3):
        for step in (-1, 1):
            a, b = [slice(None)] * 3, [slice(None)] * 3
            a[axis], b[axis] = (slice(1, None), slice(None, -1)) if step < 0 else (slice(None, -1), slice(1, None))
            a, b = tuple(a), tuple(b)
            w = .6 * np.exp(-((Y[a] - Y[b]) / .35) ** 2) * (weight[b] > 0) * (weight[a] > 0)
            out[a] += total[b] * w[..., None]
            all_[a] += weight[b] * w
    return out, all_


def tone(E):
    """Brightness in twelve stops from 2 ** -9, and how red and how blue. src/light/hues.ts takes it apart."""
    from place import LUMA

    Y = np.maximum(E @ LUMA, 2.**-9)
    hue = np.clip(E[..., [0, 2]] / Y[..., None] / 2.5, 0, 1)
    return np.clip((np.log2(Y) + 9) / 12, 0, 1), hue


def told(total, weight, wanted):
    """Eight bytes for each cell of a box: brightness and two hues, whether it is known, the way, and how much bluer
    it is from above. They are what comes closest on the sides that count."""
    from place import LUMA

    has = weight.sum(-1) > 0
    if not has.any():
        return np.zeros((*has.shape, 8), 'u1')
    # What lies in the ground or in a wall takes the light beside it.
    near = tuple(distance_transform_edt(~has, return_distances=False, return_indices=True))
    k = np.flatnonzero(wanted)
    E = (total / np.maximum(weight, 1e-12)[..., None])[near].reshape(-1, 6, 3)[k]
    w = weight[near].reshape(-1, 6)[k]
    w = w / w.sum(-1, keepdims=True) + .02
    Y = np.maximum(E @ LUMA, 1e-4)
    # Mean and way: the closest `mean + slope . side`, where a darker side has to be met as exactly as a bright one.
    A = np.concatenate([np.ones((6, 1)), SIDES], -1)
    v = w / (Y + .1 * Y.mean(-1, keepdims=True)) ** 2
    v /= v.sum(-1, keepdims=True)
    fit = np.linalg.solve(np.einsum('nk,ki,kj->nij', v, A, A), np.einsum('nk,ki,nk->ni', v, A, Y)[..., None])[..., 0]
    mean = np.maximum(fit[:, 0], .3 * Y.mean(-1))
    way = np.clip(fit[:, 1:] / mean[:, None] / 2, -1, 1)
    _, hue = tone(E)
    v = w * Y
    v /= v.sum(-1, keepdims=True)
    up = SIDES[:, 1]
    rise = up - (v @ up)[:, None]
    level = np.einsum('nk,nkc->nc', v, hue)
    tilt = np.einsum('nk,nk,nkc,c->n', v, rise, hue - level[:, None], TILT) / (TILT @ TILT) / ((v * rise ** 2).sum(-1) + .02)
    hue = level - (tilt * (v @ up))[:, None] * TILT
    # `tone` only gives its byte for a colour, so a grey stands for the mean.
    bright, _ = tone(np.repeat(mean[:, None], 3, -1))
    out = np.zeros((wanted.size, 8), 'u1')
    out[k] = np.round(np.clip(np.concatenate([bright[:, None], hue, np.ones((len(k), 1)), (way + 1) / 2, tilt[:, None] * 2 + .5], -1), 0, 1) * 255)
    return out.reshape(*wanted.shape, 8)


def wanted(level, eyes, x, z, side):
    """Which cells of a square are kept: columns, heights, rows."""
    cell = CELLS[level]
    many = int(side / cell)
    if level >= len(BESIDE):
        return np.ones((many, BLOCK, many), '?')
    c, y = (np.arange(many) + .5) * cell, LOW + (np.arange(BLOCK) + .5) * cell
    at = np.stack(np.meshgrid(x + c, z + c, indexing='ij'), -1).reshape(-1, 2)
    tree, out = cKDTree(eyes[:, [0, 2]]), np.zeros((many * many, BLOCK), '?')
    if level:
        out[tree.query(at)[0] < BESIDE[level]] = True
    else:
        for i, those in enumerate(tree.query_ball_point(at, BESIDE[0])):
            if those:
                feet = np.unique(np.round(eyes[those, 1] - EYE))
                out[i] = ((y[:, None] > feet - BELOW) & (y[:, None] < feet + ABOVE)).any(1)
        i, j = np.nonzero(np.ones(out.shape, '?'))
        out |= indoors(np.stack([at[i, 0], y[j], at[i, 1]], -1), cell).reshape(out.shape)
    return out.reshape(many, many, BLOCK).transpose(0, 2, 1)


def main(eyes, file):
    from place import LUMA, around, photo

    square = photo.option('square', '')
    if square.startswith('round:'):
        return
    x, z, side = map(float, square.split(','))
    eyes = np.load(eyes)
    if side == SIDE and not near(eyes, x, z):
        return print('Nobody comes near')
    two = photo.option('apart', '')
    if two:
        return again(eyes, file, x, z, side, *two.split(','))
    at, _ = around(eyes, x, z, side, 18)
    out = {}
    for level, cell in enumerate(CELLS):
        keep = wanted(level, eyes, x, z, side)
        if not level:
            more = roofed(at, eyes, x, z, side) & ~keep
            print(f'{more.sum()} cells more under roofs')
            keep |= more
        k = np.flatnonzero(keep)
        if len(k):
            total, weight, stray = np.zeros((keep.size, 6, 3)), np.zeros((keep.size, 6)), np.zeros(len(k))
            low = np.stack(np.unravel_index(k, keep.shape), 1) * cell + [x, LOW, z]
            room = indoors(low + cell / 2, cell / 2)
            total[k[~room]], weight[k[~room]], stray[~room] = lit(at, low[~room], cell, 11 + level, PLACES[level])
            if room.any():
                total[k[room]], weight[k[room]], stray[room] = lit(at, low[room], cell, 31 + level, **INDOORS)
            if cell <= 1:
                dim = ~room & (weight[k].sum(-1) > 0)
                dim[dim] = (total[k[dim]].sum(1) @ LUMA / weight[k[dim]].sum(-1) < UNDER) | (stray[dim] > STRAY)
                print(f'{dim.sum()} of {len(k)} cells asked again, {(~room & (stray > STRAY)).sum()} as they stray')
                if dim.any():
                    total[k[dim]], weight[k[dim]], _ = lit(at, low[dim], cell, 51 + level, **COVERED)
            a = told(*calm(total.reshape(*keep.shape, 6, 3), weight.reshape(*keep.shape, 6)), keep)
            out[f'level{level}'] = a
            print(f'{cell} m: {len(k)} cells, light', np.round(np.percentile(2 ** (a[..., 0].ravel()[k] / 255 * 12 - 9), [5, 25, 50, 75, 95]), 3), flush=True)
    os.makedirs(os.path.dirname(file) or '.', exist_ok=True)
    np.savez_compressed(file, at=[x, z, side], **out)


def kept(start, store, x, z, side):
    """The cells of two levels in a square, as the two files of the page have them."""
    whole = gzip.decompress(open(start, 'rb').read())
    head = json.loads(whole[4:4 + int.from_bytes(whole[:4], 'little')])
    packed = {(level, i, j): (a, b) for level, i, j, a, b in head['blocks']}
    out = []
    with open(store, 'rb') as data:
        for level in (0, 1):
            many = int(side / CELLS[level])
            u, w = int(x / CELLS[level]), int(z / CELLS[level])
            a = np.zeros((many, BLOCK, many, 8), 'u1')
            for i in range(u // BLOCK, (u + many - 1) // BLOCK + 1):
                for j in range(w // BLOCK, (w + many - 1) // BLOCK + 1):
                    if (level, i, j) not in packed:
                        continue
                    begin_, end = packed[level, i, j]
                    data.seek(begin_)
                    one = np.round(unpacked(gzip.decompress(data.read(end - begin_)), BLOCK, BLOCK, BLOCK) * STEPS).astype('u1')
                    l, r, t, b = max(i * BLOCK, u), min((i + 1) * BLOCK, u + many), max(j * BLOCK, w), min((j + 1) * BLOCK, w + many)
                    a[l - u:r - u, :, t - w:b - w] = one[l - i * BLOCK:r - i * BLOCK, :, t - j * BLOCK:b - j * BLOCK]
            out.append(a)
    return out


def again(eyes, file, x, z, side, *files):
    """Asks only the cells whose light two traces put more than a stop apart, evenly and often."""
    from place import around

    masks = []
    for a, b in zip(kept(*files[:2], x, z, side), kept(*files[2:], x, z, side)):
        masks.append((a[..., 3] > 0) & (b[..., 3] > 0) & (abs(a[..., 0].astype('i4') - b[..., 0]) > APART))
    if not any(m.any() for m in masks):
        return print('Both agree')
    at, _ = around(eyes, x, z, side, 18)
    out = {}
    for level, keep in enumerate(masks):
        k, cell = np.flatnonzero(keep), CELLS[level]
        total, weight = np.zeros((keep.size, 6, 3)), np.zeros((keep.size, 6))
        low = np.stack(np.unravel_index(k, keep.shape), 1) * cell + [x, LOW, z]
        room = indoors(low + cell / 2, cell / 2)
        for those, inside in ((~room, False), (room, True)):
            if those.any():
                total[k[those]], weight[k[those]], _ = lit(
                    at, low[those], cell, 71 + level + 10 * inside, EVENLY ** 3, dark=.003, room=inside, evenly=EVENLY)
        # One that lies in a wall keeps the light it had.
        keep &= weight.sum(-1).reshape(keep.shape) > 0
        out[f'level{level}'] = told(total.reshape(*keep.shape, 6, 3), weight.reshape(*keep.shape, 6), keep)
        print(f'{cell} m: {len(k)} cells apart, {keep.sum()} asked', flush=True)
    os.makedirs(os.path.dirname(file) or '.', exist_ok=True)
    np.savez_compressed(file, at=[x, z, side], **out)


def filled(a, most=21):
    """A cell can lie in a gap of a hollow wall and still count as open. It is then far darker than those around it,
    and shows as a dark spot on the wall. Such a cell takes the light of the brighter half around it. `most` is one
    stop. Not for the finest cells: there a dark corner can be as small as one."""
    a, known = a.astype('f4'), a[..., 3] > 0
    light = np.where(known, a[..., 0], np.nan)
    wide = np.pad(light, 1, constant_values=np.nan)
    ways = [(i, j, k) for i in (0, 1, 2) for j in (0, 1, 2) for k in (0, 1, 2) if (i, j, k) != (1, 1, 1)]
    n = light.shape
    around = np.stack([wide[i:i + n[0], j:j + n[1], k:k + n[2]] for i, j, k in ways])
    some = known & (np.isfinite(around).sum(0) > 8)
    middle = np.full(n, np.nan, 'f4')
    middle[some] = np.nanmedian(around[:, some], 0)
    spots = np.argwhere(some & (light < middle - most))
    out = a.copy()
    for i, j, k in spots:
        box = tuple(slice(max(0, c - 1), c + 2) for c in (i, j, k))
        out[i, j, k] = a[box][known[box] & (light[box] >= middle[i, j, k])].mean(0)
    return out


def alone(a, most=8, few=6):
    """In the finest cells a dark corner can be as small as one. But the wall behind it is dark too, so it is never
    alone. A cell that is darker than all but a few of those around it lay badly by chance, and made a smudge on a
    smooth wall. It takes the light of the brighter half around it. `most` is three eighths of a stop."""
    a, known = a.astype('f4'), a[..., 3] > 0
    light = np.where(known, a[..., 0], np.nan)
    wide = np.pad(light, 1, constant_values=np.nan)
    n = light.shape
    around = np.stack([wide[i:i + n[0], j:j + n[1], k:k + n[2]]
                       for i in range(3) for j in range(3) for k in range(3) if (i, j, k) != (1, 1, 1)])
    # Unknown ones sort to the end.
    around = np.sort(around, 0)
    many = np.isfinite(around).sum(0)
    spots = np.argwhere(known & (many > 12) & (light < around[few] - most))
    out = a.copy()
    for i, j, k in spots:
        box = tuple(slice(max(0, c - 1), c + 2) for c in (i, j, k))
        middle = around[many[i, j, k] // 2, i, j, k]
        out[i, j, k] = a[box][known[box] & (light[box] >= middle)].mean(0)
    return out


def smooth(a, turns=6):
    """Takes chance out of the cells of a square: each moves towards those beside it, as far as they are alike."""
    a, known = a.astype('f4'), a[..., 3] > 0
    for _ in range(turns):
        total, all_ = a.copy(), np.ones(known.shape, 'f4')
        for axis in range(3):
            for step in (-1, 1):
                here, there = [slice(None)] * 3, [slice(None)] * 3
                here[axis], there[axis] = (slice(1, None), slice(None, -1)) if step < 0 else (slice(None, -1), slice(1, None))
                here, there = tuple(here), tuple(there)
                apart = (a[here][..., 0] - a[there][..., 0]) / 7
                turned = np.linalg.norm(a[here][..., 4:] - a[there][..., 4:], axis=-1) / 30
                w = np.exp(-apart ** 2 - turned ** 2) * known[there] * known[here]
                total[here] += a[there] * w[..., None]
                all_[here] += w
        a = total / all_[..., None]
    return a


def rounded(a):
    return np.round(a / 255 * STEPS).astype('u1')


def bytes_of(a):
    """Number by number, each as its difference to the middle one of the three beside it that came before. The card
    counts x first, then y, then z."""
    a = a.transpose(3, 2, 1, 0).astype('i2')
    before = [np.roll(np.pad(a, [(0, 0)] + [(1, 0)] * 3), 1, axis)[:, 1:, 1:, 1:] for axis in (1, 2, 3)]
    return (a - np.median(before, 0).astype('i2')).astype('u1').tobytes()


def unpacked(data, wide, high, deep):
    """Undoes `bytes_of`. All cells of one x + y + z only need those of the sum before."""
    given = np.frombuffer(data, 'u1').reshape(8, deep, high, wide)
    z, y, x = (a.ravel() for a in np.indices((deep, high, wide)))
    order = np.argsort(x + y + z, kind='stable')
    cuts = np.searchsorted((x + y + z)[order], np.arange(wide + high + deep - 1))
    out = np.zeros((8, deep + 1, high + 1, wide + 1), 'u1')
    for k in np.split(order, cuts[1:]):
        a, b, c = z[k], y[k], x[k]
        before = np.sort(np.stack([out[:, a + 1, b + 1, c], out[:, a + 1, b, c + 1], out[:, a, b + 1, c + 1]]), 0)
        out[:, a + 1, b + 1, c + 1] = given[:, a, b, c] + before[1]
    return (out[:, 1:, 1:, 1:].transpose(3, 2, 1, 0) / STEPS).astype('f4')


def both(old, new):
    """Two traces of the same cells: the second counts. Where the first was over a stop brighter it was light let through
    a wall 19 times of 20 (traced at 14,000 points in Pomone and Britain, 28 December)."""
    return np.where(new[..., 3:4] > 0, new, old)


def beside(name, block, edge=8):
    """A block with the edge of those that stand beside it."""
    level, i, j = name
    wide = np.zeros((BLOCK + 2 * edge, BLOCK, BLOCK + 2 * edge, 8), 'f4')
    for di in (-1, 0, 1):
        for dj in (-1, 0, 1):
            other = block((level, i + di, j + dj))
            if other is None:
                continue
            to, of = zip(*(((0, edge), (-edge, None)) if d < 0 else ((edge, edge + BLOCK), (0, None)) if d == 0
                           else ((edge + BLOCK, None), (0, edge)) for d in (di, dj)))
            wide[slice(*to[0]), :, slice(*to[1])] = other[slice(*of[0]), :, slice(*of[1])]
    return wide


def lonely(wide, edge, most=21):
    """The cells of the block in the middle that are a stop darker or brighter than every one that touches them."""
    light = np.pad(np.where(wide[..., 3] > 0, wide[..., 0], np.nan), 1, constant_values=np.nan)
    here = light[1:-1, 1:-1, 1:-1]
    touch = np.stack([np.roll(light, step, axis)[1:-1, 1:-1, 1:-1] for axis in range(3) for step in (1, -1)])
    many = np.isfinite(touch).sum(0) > 3
    dark = here < np.where(np.isfinite(touch), touch, np.inf).min(0) - most
    bright = here > np.where(np.isfinite(touch), touch, -np.inf).max(0) + most
    return (many & (dark | bright))[edge:-edge, :, edge:-edge]


def mended(job, edge=8):
    """The new cells of a block as `cleaned` would have them, with what stands in the blocks beside it."""
    level, wide, mask = job
    here = (slice(edge, -edge), slice(None), slice(edge, -edge))
    whole = smooth((alone if level == 0 else filled)(wide))[here]
    wide[here] = np.where(mask[..., None], whole, wide[here])
    # Two traces can agree on a cell that lies in a wall. Between brighter ones it is a spot all the same.
    out = wide[here].copy()
    for i, j, k in np.argwhere(lonely(wide, edge)):
        x, z = i + edge, k + edge
        touch = np.array([wide[x + 1, j, z], wide[x - 1, j, z], wide[x, j, z + 1], wide[x, j, z - 1],
                          wide[x, min(j + 1, BLOCK - 1), z], wide[x, max(j - 1, 0), z]])
        out[i, j, k] = touch[touch[:, 3] > 0].mean(0)
        out[i, j, k, 3] = 255
    return rounded(out)


def lay(folder, start, store, *files):
    """The two files of the page once more, with the small cells of a second trace of some squares over them.
    A square without a new cell changes nothing."""
    whole = gzip.decompress(open(start, 'rb').read())
    long = int.from_bytes(whole[:4], 'little')
    head = json.loads(whole[4:4 + long])
    data = open(store, 'rb').read()
    packed = {(level, i, j): data[a:b] for level, i, j, a, b in head['blocks']}
    n, light, new, was = BLOCK // 4, {}, {}, {}

    def block(name):
        if name not in light and name in packed:
            light[name] = unpacked(gzip.decompress(packed[name]), BLOCK, BLOCK, BLOCK) * 255
        return light.get(name)

    for file in files:
        p = np.load(file)
        for level in (0, 1):
            if f'level{level}' not in p:
                continue
            a, (x, z, _) = p[f'level{level}'], p['at'] / CELLS[level]
            for i in range(0, len(a), n):
                for j in range(0, len(a), n):
                    u, w = int(x) + i, int(z) + j
                    name = (level, u // BLOCK, w // BLOCK)
                    piece = a[i:i + n, :, j:j + n]
                    if block(name) is None or not (piece[..., 3] > 0).any():
                        continue
                    was.setdefault(name, light[name].copy())
                    here = (slice(u % BLOCK, u % BLOCK + n), slice(None), slice(w % BLOCK, w % BLOCK + n))
                    new.setdefault(name, np.zeros((BLOCK,) * 3, bool))[here] |= piece[..., 3] > 0
                    light[name][here] = both(light[name][here], piece)
    # However well a cell was asked, one that stands a stop apart from all that touch it is a spot. It keeps the light
    # it had. Taking one back can leave the next alone.
    back = 0
    for _ in range(4):
        spots = {name: mask & lonely(beside(name, block, 1), 1) for name, mask in new.items()}
        for name, spot in spots.items():
            light[name][spot], new[name] = was[name][spot], new[name] & ~spot
            back += int(spot.sum())
    # Chance and dark spots are taken out only now, beside the cells round them. In a part that asks few cells
    # each lies alone, and 10,000 of them stayed far too dark.
    with Pool() as pool:
        open_ = dict(zip(new, pool.imap(mended, ((name[0], beside(name, block), mask) for name, mask in new.items()))))
    out, blocks = bytearray(), []
    for level, i, j, *_ in head['blocks']:
        name = (level, i, j)
        one = gzip.compress(bytes_of(open_[name]), 9, mtime=0) if name in open_ else packed[name]
        blocks.append([level, i, j, len(out), len(out) + len(one)])
        out += one
    print(f'{len(files)} squares, {sum(int(m.sum()) for m in new.values())} cells changed, {back} taken back')
    os.makedirs(folder, exist_ok=True)
    file = hashlib.sha256(out).hexdigest()[:20] + '.light'
    open(f'{folder}/{file}', 'wb').write(out)
    begin(folder, file, blocks, whole[4 + long:])


def begin(folder, file, blocks, widest):
    """The first file of the page."""
    head = json.dumps(dict(cells=CELLS, low=LOW, file=file, blocks=blocks), separators=(',', ':')).encode()
    head += b' ' * (-(4 + len(head)) % 8)
    with open(f'{folder}/air.gz', 'wb') as out:
        out.write(gzip.compress(len(head).to_bytes(4, 'little') + head + widest, 9, mtime=0))
    print('the first file', round(os.path.getsize(f'{folder}/air.gz') / 1e6, 2), 'MB')


def cleaned(file):
    p = dict(np.load(file))
    return {k: p[k] if k == 'at' else rounded(smooth((alone if k == 'level0' else filled)(p[k]))) for k in p}


def join(folder, *files):
    """`air.gz` has the widest cells, all that a window of five blocks holds, and where the blocks of the others lie
    in the other file, which is named by what is in it."""
    with Pool() as pool:
        parts, last = pool.map(cleaned, files), len(CELLS) - 1
    all_, blocks = np.zeros((5 * BLOCK, BLOCK, 5 * BLOCK, 8), 'u1'), []
    os.makedirs(folder, exist_ok=True)
    with open(f'{folder}/air.bin', 'wb') as out:
        for level in range(last, -1, -1):
            size, many = BLOCK * CELLS[level], {}
            for p in parts:
                if f'level{level}' not in p:
                    continue
                a, (x, z, _) = p[f'level{level}'], p['at'] / CELLS[level]
                x, z = int(x), int(z)
                if level == last:
                    i, j = np.meshgrid((x + np.arange(len(a))) % len(all_), (z + np.arange(len(a))) % len(all_), indexing='ij')
                    all_[i, :, j] = a.transpose(0, 2, 1, 3)
                    continue
                # A square can be a part of a block, or several.
                for i in range(x // BLOCK, (x + len(a) - 1) // BLOCK + 1):
                    for j in range(z // BLOCK, (z + len(a) - 1) // BLOCK + 1):
                        one = many.setdefault((i, j), np.zeros((BLOCK, BLOCK, BLOCK, 8), 'u1'))
                        l, r, t, b = max(i * BLOCK, x), min((i + 1) * BLOCK, x + len(a)), max(j * BLOCK, z), min((j + 1) * BLOCK, z + len(a))
                        one[l - i * BLOCK:r - i * BLOCK, :, t - j * BLOCK:b - j * BLOCK] = a[l - x:r - x, :, t - z:b - z]
            for (i, j), one in sorted(many.items()):
                if one.any():
                    start = out.tell()
                    out.write(gzip.compress(bytes_of(one), 9, mtime=0))
                    blocks.append([level, i, j, start, out.tell()])
            if level < last:
                print(f'{CELLS[level]} m: {len(many)} blocks,', round(sum(b - a for l, *_, a, b in blocks if l == level) / 1e6, 2), 'MB')
    file = hashlib.sha256(open(f'{folder}/air.bin', 'rb').read()).hexdigest()[:20] + '.light'
    os.replace(f'{folder}/air.bin', f'{folder}/{file}')
    begin(folder, file, blocks, bytes_of(all_))


if __name__ == '__main__':
    given = [a for a in sys.argv[1:] if not a.startswith('--')]
    if given[0] == 'join':
        join(*given[1:])
    elif given[0] == 'lay':
        lay(*given[1:])
    elif given[0] == 'finest':
        # The finest cells of a square alone, to lie on those of an older trace.
        p = np.load(given[2])
        os.makedirs(os.path.dirname(given[1]) or '.', exist_ok=True)
        np.savez_compressed(given[1], at=p['at'], level0=p['level0'])
    elif given[0] == 'squares':
        squares(np.load(given[1]))
    else:
        main(*given)
