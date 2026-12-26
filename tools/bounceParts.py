"""Find what changed since a finished bake, so that bounce.py traces only that.

A finished bake keeps, next to the scene it was made from, every probe before
rounding and one checksum for each block of the scene. The next bake compares
checksums, traces the probes around each block that differs and where its sun
shadow falls, and then spreads outwards for as long as the new probes differ
from the kept ones. Every probe always sends the same rays, so a reused probe
is the one a full bake would have found, and there is no seam.
"""
import hashlib, json, os, shutil
import numpy as np

STORE = os.environ.get('BOUNCE_STORE', '/mnt/project-files/light/baked')
BLOCK = 4.0
TILE = 6.8
KEEP = 4


def recipe(rays):
    """What else decides the result: the site's layout, the sun and the tracing itself."""
    grid = json.load(open('src/baked/bounceGrid.json'))
    del grid['rooms'], grid['bounceScale']
    text = json.dumps(grid, sort_keys=True) + open('tools/bounce.py').read().split('\ndef fill(')[0]
    sun = json.load(open('.test/bounce/scene.json'))['sun']
    return hashlib.sha256((text + str(rays) + str(sun)).encode()).hexdigest()


def layout():
    """The rooms in order, each with the slices it fills and what places its probes."""
    out = []
    for r in json.load(open('src/baked/bounceGrid.json'))['rooms']:
        out.append([r['slices'], json.dumps([r['at'], r['turn'], r['size'], r['slices']])])
    return out


def fitted(raw, was, now, layer):
    """Kept probes in the order of the rooms as they are now, and which are missing."""
    site = len(raw) - layer * sum(n for n, _ in was)
    at, places = site, {}
    for n, key in was:
        places[key] = at
        at += n * layer
    out = np.zeros((site + layer * sum(n for n, _ in now), raw.shape[1]), 'f4')
    fresh = np.zeros(len(out), bool)
    out[:site] = raw[:site]
    at = site
    for n, key in now:
        if key in places:
            out[at : at + n * layer] = raw[places[key] : places[key] + n * layer]
        else:
            fresh[at : at + n * layer] = True
        at += n * layer
    return out, fresh


def pack(k):
    """One number for a column of three small signed cell coordinates."""
    k = k.astype('i8') + (1 << 19)
    return k[..., 0] << 40 | k[..., 1] << 20 | k[..., 2]


def unpack(v):
    return np.stack([v >> 40, v >> 20 & 0xFFFFF, v & 0xFFFFF], -1) - (1 << 19)


def blocks(tris, albedo, leaf):
    """A checksum for each block, whatever the order of its triangles. Triangles
    longer than a block are listed one by one with the box they fill."""
    odd = np.random.default_rng(1925).integers(1, 1 << 63, 13, dtype='u8') | np.uint64(1)
    where, sums, large = [], [], []
    for a in range(0, len(tris), 1 << 20):
        # A few broken triangles have no place. Rays never meet them.
        t = np.nan_to_num(tris[a : a + (1 << 20)], nan=0, posinf=0, neginf=0)
        words = np.ascontiguousarray(t).view('u4').reshape(-1, 9).astype('u8')
        h = np.zeros(len(t), 'u8')
        for i in range(9):
            h = (h ^ words[:, i]) * odd[i]
            h ^= h >> np.uint64(29)
        colour = np.asarray(albedo[a : a + (1 << 20)]).astype('u8')
        for i in range(3):
            h = (h ^ colour[:, i]) * odd[9 + i]
            h ^= h >> np.uint64(29)
        h = (h ^ np.asarray(leaf[a : a + (1 << 20)]).astype('u8')) * odd[12]
        h ^= h >> np.uint64(32)
        low, high = t.min(1), t.max(1)
        big = (high - low).max(1) > BLOCK
        large += zip(h[big].tolist(), np.hstack([low[big], high[big]]).tolist())
        key = pack(np.floor((low + high) / 2 / BLOCK))[~big]
        ids, back = np.unique(key, return_inverse=True)
        total = np.zeros(len(ids), 'u8')
        np.add.at(total, back, h[~big])
        where.append(ids)
        sums.append(total)
    ids, back = np.unique(np.concatenate(where), return_inverse=True)
    total = np.zeros(len(ids), 'u8')
    np.add.at(total, back, np.concatenate(sums))
    return dict(
        ids=ids,
        sums=total,
        large=np.array([h for h, _ in large], 'u8'),
        boxes=np.array([b for _, b in large], 'f4').reshape(-1, 6),
    )


def changed(old, new):
    """Points about two metres apart in everything that differs."""
    a = dict(zip(old['ids'].tolist(), old['sums'].tolist()))
    b = dict(zip(new['ids'].tolist(), new['sums'].tolist()))
    ids = np.array([k for k in a.keys() | b.keys() if a.get(k) != b.get(k)], 'i8')
    points = [((unpack(ids) + 0.5) * BLOCK).reshape(-1, 3)]
    for one, other in ((old, new), (new, old)):
        for box in one['boxes'][~np.isin(one['large'], other['large'])]:
            sides = [np.linspace(lo, hi, max(2, int((hi - lo) / 3) + 1)) for lo, hi in zip(box[:3], box[3:])]
            points.append(np.stack(np.meshgrid(*sides), -1).reshape(-1, 3))
    return len(ids), np.concatenate(points)


def shadowed(points, sun, floor):
    """The same points, and the way down from them along the sunlight."""
    if not len(points):
        return points
    # One for each two metres is enough, or the shadow lines fill the memory.
    points = (np.unique(np.floor(points / 2), axis=0) + 0.5) * 2
    down = -np.asarray(sun)
    steps = np.arange(0, (points[:, 1].max() - floor) / -down[1] + 3, 3)
    line = (points[:, None] + steps[:, None] * down).reshape(-1, 3)
    return np.concatenate([points, line[line[:, 1] > floor - 3]])


def tiles(p, rooms):
    """Probes in groups of about 7 m, those of rooms apart."""
    key = pack(np.floor(p / TILE)) * 2 + rooms
    order = np.argsort(key, kind='stable')
    ids, first = np.unique(key[order], return_index=True)
    return dict(zip(ids.tolist(), np.split(order, first[1:])))


def around(cells, reach=1):
    """The tiles at these cells and next to them."""
    r = np.arange(-reach, reach + 1)
    near = np.stack(np.meshgrid(r, r, r), -1).reshape(-1, 3)
    key = np.unique(pack((np.unique(cells, axis=0)[:, None] + near).reshape(-1, 3)))
    return set((key * 2).tolist()) | set((key * 2 + 1).tolist())


def folder(path='src/baked/bounce.bin'):
    return os.path.join(STORE, hashlib.sha256(open(path, 'rb').read()).hexdigest()[:16])


def load(rays, layer):
    """The kept bake that src/baked/bounce.bin came from, if it was made the same way.
    The last part says which probes belong to rooms it did not have."""
    at = folder()
    try:
        if open(at + '/recipe').read() != recipe(rays):
            return None
        with np.load(at + '/blocks.npz') as f:
            old = {k: f[k] for k in f}
        was = json.load(open(at + '/rooms.json'))
        both = [fitted(np.load('%s/raw%d.npy' % (at, k)), was, layout(), layer) for k in range(2)]
        return old, [raw for raw, _ in both], both[0][1]
    except OSError:
        return None


def save(rays, marks, raw):
    at = folder()
    part = at + '.part%d' % os.getpid()
    os.makedirs(part, exist_ok=True)
    np.savez(part + '/blocks.npz', **marks)
    for k, r in enumerate(raw):
        np.save('%s/raw%d.npy' % (part, k), r.astype('f2'))
    json.dump(layout(), open(part + '/rooms.json', 'w'))
    open(part + '/recipe', 'w').write(recipe(rays))
    shutil.rmtree(at, ignore_errors=True)
    os.rename(part, at)
    kept = sorted((d for d in os.scandir(STORE) if '.part' not in d.name), key=lambda d: d.stat().st_mtime)
    for d in kept[:-KEEP]:
        shutil.rmtree(d.path, ignore_errors=True)
