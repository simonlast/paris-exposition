"""The sun's own view of the fair: how high things stand along its way, kept once for all surfaces.

    node tools/fair.mjs                                                     the fair, once
    node tools/light/surfaces/eyes.mjs <folder>                             where visitors can stand
    python3 tools/light/sunview/pages.py <folder> [--slice=0/4] [--near=x,z,metres]
    python3 tools/light/sunview/pages.py <folder> --join=<out>              all shares as one, with its head

The walk's sun never moves, so whether a dot is lit follows from one number for each spot of a picture taken
from the sun: how high the topmost thing stands there. Spots are 1 cm where people come near and twice as
coarse with each level. A page has 128 x 128 spots, and a file 8 x 8 pages, left out where nobody comes near
enough to see that level. docs/light.md, "The sun in a view of its own", says how the page reads them.
"""
import json
import os
import subprocess
import sys
import time
import zlib

import numpy as np

FINE = 0.01
SIDE, PAGES = 128, 8
LEVELS = 8
# A level serves dots whose own size on a screen of 1200 lines is one and a quarter of its spots at most.
REACH = [16 * 2**level for level in range(LEVELS)]
# How finely heights are told: 2 mm, and an eighth of a spot in coarse levels.
STEP = [max(0.002, FINE * 2**level / 8) for level in range(LEVELS)]
# The sun's view is taken in tiles, so that a machine holds what stands in one: small ones for the first
# levels, with every leaf, and large ones for the rest, whose spots are wider than a leaf.
LEAVES = 4
TILE = [40.96] * LEAVES + [163.84] * (LEVELS - LEAVES)
# Where the lowest ground lies, and how far above any roof the rays begin.
LOW, HIGH = -9.0, 330.0
NOTHING = -(2**30)


def option(name, fallback=None):
    return next((a.split('=', 1)[1] for a in sys.argv if a.startswith(f'--{name}=')), fallback)


def sun():
    say = "import { parisLight } from './src/light/parisLight.ts'; console.log(JSON.stringify(parisLight('walk').sun.toArray()))"
    S = np.array(json.loads(subprocess.check_output(['node', '--input-type=module', '-e', say])))
    S /= np.linalg.norm(S)
    U = np.cross([0, 1, 0], S)
    U /= np.linalg.norm(U)
    return U, np.cross(S, U), S


def wanted(level, blocks, axes, eyes):
    """Which pages of these files anyone comes near, along the whole way of the light from a roof to the ground."""
    U, V, S = axes
    side = SIDE * FINE * 2**level
    grid = (np.arange(PAGES) + 0.5) * side
    a = blocks[:, 0, None, None] * PAGES * side + grid[None, None, :]
    b = blocks[:, 1, None, None] * PAGES * side + grid[None, :, None]
    a, b = np.broadcast_arrays(a, b)
    flat = a[..., None] * U + b[..., None] * V
    near = np.zeros(a.shape, bool)
    slack = side * 0.71
    for height in np.arange(LOW, 45, 6):
        at = flat + ((height - flat[..., 1]) / S[1])[..., None] * S
        far = eyes.query(at.reshape(-1, 3), distance_upper_bound=REACH[level] + slack + 3)[0]
        near |= np.isfinite(far).reshape(a.shape)
    return near


def heights(solid, level, blocks, keep, axes):
    """The topmost thing in the middle of each spot, in steps. Nothing at all counts as far below."""
    import mitsuba as mi

    U, V, S = axes
    spot = FINE * 2**level
    index, y, x = np.nonzero(keep)
    out = np.empty((len(index), SIDE, SIDE), 'i4')
    grid = np.arange(SIDE) + 0.5
    for some in np.array_split(np.arange(len(index)), max(1, len(index) // 256)):
        if not len(some):
            continue
        first = (blocks[index[some]] * PAGES + np.stack([x[some], y[some]], 1)) * SIDE
        a = (first[:, 0, None] + grid) * spot
        b = (first[:, 1, None] + grid) * spot
        O = a[:, None, :, None] * U + b[:, :, None, None] * V
        # Up to the same height everywhere, so that lengths stay short and exact.
        up = (HIGH - O[..., 1]) / S[1]
        O = (O + up[..., None] * S).reshape(-1, 3).astype('f4')
        hit = solid.ray_intersect(
            mi.Ray3f(mi.Point3f(O.T), mi.Vector3f(*map(float, -S))), mi.RayFlags.Minimal, coherent=True
        )
        t = np.array(hit.t).reshape(up.shape)
        met = np.isfinite(t)
        out[some] = np.where(met, np.round((up - np.where(met, t, 0)) / STEP[level]), NOTHING)
    return out


def reached(level, blocks, keep, got, axes, eyes):
    """Leaves out pages where all that stands, from the top down, is too far from any visitor to show this level."""
    U, V, S = axes
    side = SIDE * FINE * 2**level
    index, y, x = np.nonzero(keep)
    first = (blocks[index] * PAGES + np.stack([x, y], 1) + 0.5) * side
    flat = first[:, :1] * U + first[:, 1:] * V
    top = (flat + (got.reshape(len(got), -1).max(1) * STEP[level])[:, None] * S)[:, 1]
    stays = np.zeros(len(got), bool)
    for height in np.arange(LOW, 45, 6):
        at = flat + ((np.minimum(height, top) - flat[:, 1]) / S[1])[:, None] * S
        far = eyes.query(at, distance_upper_bound=REACH[level] + side * 0.71 + 3)[0]
        stays |= np.isfinite(far) & (top > LOW - 60)
    keep = keep.copy()
    keep[index[~stays], y[~stays], x[~stays]] = False
    return keep, got[stays]


def packed(keep, all_):
    """A file: which of its pages are there, the lowest height of each, and their heights as differences."""
    open_ = all_ == NOTHING
    low = np.where(open_, 2**30, all_).reshape(len(all_), -1).min(1)
    low[low == 2**30] = 0
    # Where nothing stands at all, the lowest height of the page will do.
    h = np.where(open_, 0, np.clip(all_ - low[:, None, None], 0, 65535)).astype('i4')
    d = h.copy()
    d[:, 1:, 1:] = h[:, 1:, 1:] - (h[:, :-1, 1:] + h[:, 1:, :-1] - h[:, :-1, :-1])
    d[:, 0, 1:] = h[:, 0, 1:] - h[:, 0, :-1]
    d[:, 1:, 0] = h[:, 1:, 0] - h[:, :-1, 0]
    # Small steps up and down become small numbers, and their low bytes lie together.
    d = ((d + 32768) & 65535) - 32768
    d = np.where(d < 0, -2 * d - 1, 2 * d).astype('u2')
    head = np.packbits(keep.ravel(), bitorder='little').tobytes() + low.astype('<i4').tobytes()
    # Unpacked in the browser by its own DecompressionStream('deflate').
    return zlib.compress(head + (d & 255).astype('u1').tobytes() + (d >> 8).astype('u1').tobytes(), 9)


def tiles(axes, eyes, level):
    """Files of a level that anyone can come near."""
    U, V, S = axes
    side = SIDE * PAGES * FINE * 2**level
    p = eyes.data
    reach = REACH[level] + 45 / S[1]
    lo = np.floor(np.array([(p @ U).min(), (p @ V).min()]) / side - reach / side).astype(int)
    hi = np.ceil(np.array([(p @ U).max(), (p @ V).max()]) / side + reach / side).astype(int)
    a, b = np.meshgrid(np.arange(lo[0], hi[0]), np.arange(lo[1], hi[1]))
    blocks = np.stack([a.ravel(), b.ravel()], 1)
    keep = np.concatenate([wanted(level, some, axes, eyes) for some in np.array_split(blocks, max(1, len(blocks) // 500))])
    some = keep.any((1, 2))
    return blocks[some], keep[some]


def rim(job):
    """The corners of the sun's picture that these pages need."""
    low, high = [], []
    for level, some in job.items():
        side = SIDE * FINE * 2**level
        for block, here in some:
            y, x = np.nonzero(here)
            at = block * PAGES + np.stack([x, y], 1)
            low.append(at.min(0) * side)
            high.append((at.max(0) + 1) * side)
    return np.min(low, 0), np.max(high, 0)


def main(folder):
    from scipy.spatial import cKDTree

    axes = U, V, S = sun()
    stand = np.load(folder + '/eyes.npy')
    near = option('near')
    if near:
        x, z, far = map(float, near.split(','))
        stand = stand[np.hypot(stand[:, 0] - x, stand[:, 2] - z) < far]
    eyes = cKDTree(stand)
    # Which pages of which files lie in each tile. A page never lies in two.
    jobs = {}
    place = np.arange(PAGES)
    for level in range(LEVELS):
        blocks, keep = tiles(axes, eyes, level)
        print(f'{100 * FINE * 2**level:.0f} cm: {keep.sum()} pages in {len(blocks)} files', flush=True)
        ratio = round(TILE[level] / (SIDE * FINE * 2**level))
        for block, k in zip(blocks, keep):
            tx, ty = ((block[i] * PAGES + place) // ratio for i in (0, 1))
            for x in np.unique(tx):
                for y in np.unique(ty):
                    here = k & (ty == y)[:, None] & (tx == x)
                    if here.any():
                        jobs.setdefault((TILE[level], int(x), int(y)), {}).setdefault(level, []).append((block, here))
    print(len(jobs), 'tiles', flush=True)
    if '--count' in sys.argv:
        return
    import mitsuba as mi

    mi.set_variant('llvm_ad_rgb')
    from column import Fair

    whole = Fair(axes)
    k, n = map(int, option('slice', '0/1').split('/'))
    os.makedirs(folder + '/sun', exist_ok=True)
    # Neighbours go together, as they share trees.
    for key in (key for i, key in enumerate(sorted(jobs)) if i // 8 % n == k):
        start = time.time()
        wide, *tile = key
        solid = whole.scene(*rim(jobs[key]), wide == TILE[0])
        if solid is None:
            continue
        many = size = 0
        for level, some in jobs[key].items():
            for part in np.array_split(np.arange(len(some)), max(1, len(some) // 16)):
                blocks, keep = np.array([some[i][0] for i in part]), np.array([some[i][1] for i in part])
                got = heights(solid, level, blocks, keep, axes)
                keep, got = reached(level, blocks, keep, got, axes, eyes)
                ends = np.cumsum(keep.sum((1, 2)))
                for block, kept, end in zip(blocks, keep, ends):
                    if not kept.any():
                        continue
                    body = packed(kept, got[end - kept.sum():end])
                    name = '_'.join(map(str, (level, *block, *tile)))
                    open(f'{folder}/sun/{name}.bin', 'wb').write(body)
                    many, size = many + kept.sum(), size + len(body)
        print(key, f'{many} pages, {size / 2**20:.1f} MB, {time.time() - start:.0f} s', flush=True)
        del solid


def together(bodies):
    """The parts of a file that several tiles made, as one."""
    if len(bodies) == 1:
        return bodies[0]
    keep, pages = np.zeros(PAGES * PAGES, bool), {}
    for body in map(zlib.decompress, bodies):
        there = np.unpackbits(np.frombuffer(body[:PAGES * PAGES // 8], 'u1'), bitorder='little') > 0
        many, spots = there.sum(), SIDE * SIDE
        head = PAGES * PAGES // 8 + 4 * many
        for i, place in enumerate(np.flatnonzero(there)):
            small, large = (body[at + i * spots:at + (i + 1) * spots] for at in (head, head + many * spots))
            pages[place] = body[PAGES * PAGES // 8 + 4 * i:][:4], small, large
        keep |= there
    each = [pages[place] for place in np.flatnonzero(keep)]
    return zlib.compress(np.packbits(keep, bitorder='little').tobytes() + b''.join(part for k in range(3) for part in (p[k] for p in each)), 9)


def join(folder, out):
    """One file for each, named by what is in it, and a head that says where they lie."""
    import hashlib

    U, V, S = sun()
    os.makedirs(out, exist_ok=True)
    parts = {}
    for name in sorted(os.listdir(folder + '/sun')):
        parts.setdefault(tuple(map(int, name[:-4].split('_')[:3])), []).append(name)
    files, size = [[] for _ in range(LEVELS)], 0
    for (level, a, b), names in sorted(parts.items()):
        body = together([open(f'{folder}/sun/{name}', 'rb').read() for name in names])
        mark = hashlib.sha256(body).hexdigest()[:20]
        open(f'{out}/{mark}.bin', 'wb').write(body)
        files[level].append([a, b, mark])
        size += len(body)
    head = {'fine': FINE, 'steps': STEP, 'u': U.tolist(), 'v': V.tolist(), 'sun': S.tolist(), 'files': files}
    json.dump(head, open(out + '/sun.json', 'w'), separators=(',', ':'))
    print(sum(map(len, files)), f'files, {size / 2**20:.0f} MB')


if __name__ == '__main__':
    folder = next(a for a in sys.argv[1:] if not a.startswith('--'))
    join(folder, option('join')) if option('join') else main(folder)
