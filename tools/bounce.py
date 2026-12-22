"""Path trace the district's indirect light into a volume of directional probes.

Run node tools/bounce.mjs first, then python tools/bounce.py. Needs numpy and
embreex. Writes src/bounce.bin, read by src/renderer/bounce.ts.

The grid covers the bridge and the esplanade. Two wings carry it along the
right bank, east to the Concorde and west past the Village français. They have
the same width and follow the main block as extra slices in z. src/renderer/bounce.ts
reads the same layout. Rooms follow last: turned boxes with much closer probes
and more rays, because daylight enters them through a few small openings.
python tools/bounce.py --rooms traces only the rooms again, from the last run.
python tools/bounce.py --pack traces nothing and packs the last run again.

Each probe stores two linear spherical harmonic fields as irradiance:
  sky    fraction of an open, uniform sky that reaches the point (scalar)
  bounce light returned by surrounding surfaces (colour, one shared direction)
A finished bake is kept outside the repository. The next one starts from it and
traces only what changed (see bounceParts.py). Add --full to trace everything.
Later iterations light the hit surfaces with the previous field, so light
reflects several times. All values are for the fixed walking sun.
"""
import gzip, json, multiprocessing as mp, os, subprocess, sys, time
import numpy as np
import embreeMesh
import bounceParts as parts

grid = json.load(open('src/bounceGrid.json'))
lower, extent = np.array(grid['lower'], 'f4'), np.array(grid['extent'], 'f4')
counts = np.array(grid['counts'])
scale = grid['bounceScale']
numbers = [int(a) for a in sys.argv[1:] if a.isdigit()]
RAYS, ROOM_RAYS = numbers[0] if numbers else 128, 1536
PASSES = 2
info = json.load(open('.test/bounce/scene.json'))
sun_dir = np.array(info['sun'], 'f4')
# Scene units of world.ts for the walk: directional strength times colour,
# and the open sky's irradiance on level ground.
SUN = np.array(grid['sun'], 'f4')
SKY = np.array(grid['sky'], 'f4')
# Fifty million triangles. Leave them on disk and work out a normal when a ray
# lands, or the machine runs out of memory.
tris = np.memmap('.test/bounce/positions.bin', 'f4', 'r').reshape(-1, 3, 3)
albedo = np.memmap('.test/bounce/colours.bin', 'u1', 'r').reshape(-1, 3)
leaf = np.memmap('.test/bounce/leaves.bin', 'u1', 'r')
# A leaf passes about as much light as it reflects, yellower in colour. Leaded
# glass passes what its picture shows.
PASS = np.array([[0, 0, 0], [1.1, 1.3, 0.6], [1, 1, 1]], 'f4')
scene = embreeMesh.open_scene(tris)
scene.run(np.zeros((1, 3), 'f4'), np.array([[0, 1, 0]], 'f4'), query='OCCLUDED')


def sphere(count):
    i = np.arange(count) + 0.5
    y = 1 - 2 * i / count
    t = i * 2.39996323
    return np.stack([np.sqrt(1 - y * y) * np.cos(t), y, np.sqrt(1 - y * y) * np.sin(t)], 1).astype('f4')


cell = extent / counts
nx, ny, main = counts
wing = grid['wings']
site = main + 2 * wing
rooms, nz = [], site
for r in grid['rooms']:
    a = np.radians(r['turn'])
    size = np.array(r['size'])
    rooms.append(dict(
        first=nz, slices=r['slices'], lift=r['lift'], gain=r.get('gain', 1), tint=r.get('tint', [1, 1, 1]), at=np.array(r['at']), size=size,
        inside=r.get('inside'),
        cell=size / [nx, ny, r['slices']],
        # World to room. The transpose turns back.
        turn=np.array([[np.cos(a), 0, -np.sin(a)], [0, 1, 0], [np.sin(a), 0, np.cos(a)]]),
    ))
    nz += r['slices']
total = nx * ny * nz
# A wing starts two columns inside the main block, so both hold the same
# probes on either side of the line where the shader changes over.
shift = (nx - 2) * cell[0]


def centres(ids):
    k = np.stack([ids % nx, ids // nx % ny, ids // (nx * ny)], 1)
    side = np.where(k[:, 2] >= main + wing, -1, np.where(k[:, 2] >= main, 1, 0))
    k[:, 2] -= np.where(side > 0, main, np.where(side < 0, main + wing, 0))
    p = (k + 0.5) * cell + lower
    p[:, 0] += side * shift
    layer = ids // (nx * ny)
    for r in rooms:
        own = (layer >= r['first']) & (layer < r['first'] + r['slices'])
        at = np.stack([ids % nx, ids // nx % ny, layer - r['first']], 1)[own]
        p[own] = ((at + 0.5) * r['cell'] - r['size'] * [0.5, 0, 0.5]) @ r['turn'] + r['at']
    return p.astype('f4')


def slices(p, n):
    """Grid coordinates of world points, and the first and last slice allowed."""
    surface, p = p, p + 0.6 * n
    side = np.where(np.abs(p[:, 0]) > extent[0] / 2 - cell[0], np.sign(p[:, 0]), 0)
    side = np.where(p[:, 2] < lower[2] + wing * cell[2], side, 0)
    q = (p - lower - np.stack([side * shift, 0 * side, 0 * side], 1)) / cell - 0.5
    first = np.where(side > 0, main, np.where(side < 0, main + wing, 0))
    last = np.where(side == 0, main, wing) - 1.001
    q[:, :2] = np.clip(q[:, :2], 0, counts[:2] - 1.001)
    q[:, 2] = np.clip(q[:, 2], 0, last) + first
    for r in rooms:
        d = (surface - r['at']) @ r['turn'].T
        half = r['size'] / 2
        own = (np.abs(d[:, 0]) < half[0]) & (np.abs(d[:, 2]) < half[2]) & (d[:, 1] > -0.3) & (d[:, 1] < r['size'][1])
        k = ((surface[own] + 0.2 * n[own] - r['at']) @ r['turn'].T + r['size'] * [0.5, 0, 0.5]) / r['cell'] - 0.5
        k = np.clip(k, 0, np.array([nx, ny, r['slices']]) - 1.001)
        k[:, 2] += r['first']
        q[own] = k
    return q


def evaluate(field, p, n):
    """Trilinear irradiance of the previous pass at points p facing n."""
    q = slices(p, n)
    f = q.astype('i4')
    w = q - f
    out = 0
    for c in range(8):
        d = np.array([c & 1, c >> 1 & 1, c >> 2])
        k = f + d
        share = np.prod(np.where(d, w, 1 - w), axis=1)[:, None]
        out = out + share * field[k[:, 0] + nx * (k[:, 1] + ny * k[:, 2])]
    e = out[:, 0:3] + (out[:, 3:6] * n).sum(1)[:, None] * out[:, 0:3]
    s = out[:, 6] + (out[:, 7:10] * n).sum(1)
    return np.maximum(e, 0), np.maximum(s, 0)


def gather(field, point, n):
    """Irradiance at points facing n, from the sun, the sky and the last pass."""
    lit = n @ sun_dir
    face = np.flatnonzero(lit > 0)
    shade = np.zeros(len(point), 'f4')
    if len(face):
        blocked = scene.run(point[face], np.broadcast_to(sun_dir, (len(face), 3)).astype('f4').copy(), query='OCCLUDED')
        shade[face] = np.where(blocked >= 0, 0, lit[face])
    e = shade[:, None] * SUN
    if field is not None:
        b, v = evaluate(field, point, n)
        return e + b + v[:, None] * SKY
    return e + (0.5 + 0.5 * n[:, 1:2]) * 0.6 * SKY


def work(job):
    number, ids, seed, previous = job
    field = None if previous is None else np.load(previous, mmap_mode='r')
    p = centres(ids)
    m = len(ids)
    RAYS = ROOM_RAYS if ids[0] >= nx * ny * site else globals()['RAYS']
    base = sphere(RAYS)
    # Turn the rays by position, so the shared columns of a wing agree exactly.
    turn = np.round((p - lower) / cell - 0.5)
    a = (turn @ np.array([0.7549, 0.5698, 0.3571]) + 0.3 * seed) % 1 * 2 * np.pi
    c, s = np.cos(a)[:, None], np.sin(a)[:, None]
    d = np.empty((m, RAYS, 3), 'f4')
    d[..., 0] = base[:, 0] * c - base[:, 2] * s
    d[..., 1] = base[:, 1]
    d[..., 2] = base[:, 0] * s + base[:, 2] * c
    dirs = d.reshape(-1, 3)
    org = np.repeat(p, RAYS, 0)
    hit = scene.run(org, dirs, output=1)
    prim = hit['primID']
    ok = prim >= 0
    sky = (~ok & (dirs[:, 1] > 0)).astype('f4')
    rad = np.zeros((m * RAYS, 3), 'f4')
    h = np.flatnonzero(ok)
    t = tris[prim[h]]
    n = np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0])
    n /= np.maximum(1e-12, np.linalg.norm(n, axis=1))[:, None]
    paint = albedo[prim[h]].astype('f4') / 255
    back = (n * dirs[h]).sum(1) > 0
    inside = np.zeros(m * RAYS, 'f4')
    inside[h] = back & (hit['tfar'][h] < 6)
    n[back] *= -1
    point = org[h] + dirs[h] * hit['tfar'][h, None] + n * 0.02
    e = gather(field, point, n)
    rad[h] = paint / np.pi * e
    thin = np.flatnonzero(leaf[prim[h]] > 0)
    if len(thin):
        far = gather(field, point[thin] - 0.04 * n[thin], -n[thin])
        rad[h[thin]] += paint[thin] * PASS[leaf[prim[h[thin]]]] / np.pi * far
    # Distant ground below the horizon that the model doesn't contain.
    under = ~ok & (dirs[:, 1] <= 0)
    rad[under] = 0.35 / np.pi * (SUN * sun_dir[1] + SKY)
    rad = rad.reshape(m, RAYS, 3)
    sky = sky.reshape(m, RAYS)
    # Irradiance from radiance: pi*L0 + 2/3*pi... for linear SH, normalised
    # so a uniform full sphere of radiance L returns pi*L.
    out = np.empty((m, 11), 'f4')
    out[:, 0:3] = np.pi * rad.mean(1)
    grey = rad @ np.array([0.2126, 0.7152, 0.0722], 'f4')
    flat = np.pi * grey.mean(1)
    out[:, 3:6] = 2 * np.pi * (grey[..., None] * d).mean(1) / np.maximum(flat, 1e-5)[:, None]
    out[:, 6] = sky.mean(1)
    out[:, 7:10] = 2 * (sky[..., None] * d).mean(1)
    out[:, 10] = inside.reshape(m, RAYS).mean(1)
    return number, out


def indoors():
    """Probes of the site that stand in a room, which has its own closer ones."""
    p = centres(np.arange(nx * ny * site))
    out = np.zeros(len(p), bool)
    for r in rooms:
        d = (p - r['at']) @ r['turn'].T
        half = r['size'] / 2
        out |= (np.abs(d[:, 0]) < half[0]) & (np.abs(d[:, 2]) < half[2]) & (d[:, 1] > -0.3) & (d[:, 1] < r['size'][1])
    return out


def fill(field):
    """Give probes buried in solids the mean of their open neighbours.

    The probes inside a room count as buried too. Nothing reads them there, and
    their dark would bleed through the wall onto the outside of the building.
    """
    field = field.copy()
    field[: nx * ny * site][indoors(), 10] = 1
    field = field.reshape(nz, ny, nx, 11)
    for r in rooms:
        if r['inside']:
            field[r['first'] : r['first'] + r['slices'], ..., 10][outside(r)] = 1
    edges = [0, site] + [r['first'] + r['slices'] for r in rooms]
    return np.concatenate([fill_block(field[a:b]) for a, b in zip(edges, edges[1:])]).reshape(-1, 11)


def outside(r):
    """The probes of a room that stand in the walls or out of doors. They would
    carry daylight through the wall to the probes beside them."""
    z, y, x = np.meshgrid(*[np.arange(n) + 0.5 for n in (r['slices'], ny, nx)], indexing='ij')
    x = x * r['cell'][0] - r['size'][0] / 2
    y = y * r['cell'][1]
    z = z * r['cell'][2] - r['size'][2] / 2
    line = r['inside']['outline']
    within = np.zeros(x.shape, bool)
    for (a, b), (c, d) in zip(line, line[1:] + line[:1]):
        if b != d:
            within ^= ((z < b) != (z < d)) & (x < a + (z - b) * (c - a) / (d - b))
    drum = r['inside']['drum']
    u, w = np.abs(x - drum['at'][0]), np.abs(z - drum['at'][1])
    over = np.maximum(w, 0.866 * u + 0.5 * w) < drum['apothem']
    return ~np.where(y > r['inside']['ceiling'], over, within)


def fill_block(field):
    v = field.copy()
    valid = v[..., 10] < 0.25
    for _ in range(4):
        acc = np.zeros_like(v)
        n = np.zeros(valid.shape, 'f4')
        for axis in range(3):
            for step in (-1, 1):
                a = [slice(None)] * 3
                b = [slice(None)] * 3
                a[axis] = slice(1, None) if step < 0 else slice(None, -1)
                b[axis] = slice(None, -1) if step < 0 else slice(1, None)
                w = valid[tuple(b)].astype('f4')
                acc[tuple(a)] += v[tuple(b)] * w[..., None]
                n[tuple(a)] += w
        new = ~valid & (n > 0)
        v[new] = acc[new] / n[new][:, None]
        valid |= new
    v[~valid, :10] = 0
    return v


def settle(field):
    """Prepare the rooms for one byte a channel, where their light is faint.

    Probes stand far closer along x than daylight changes, so their noise is
    averaged over a hand's breadth. Skylight joins the bounce, because a sky
    share of one percent would be lost in rounding. Then the light is lifted,
    and the shader divides by the same number.
    """
    grey = np.array([0.2126, 0.7152, 0.0722], 'f4')
    for r in rooms:
        layers = slice(r['first'] * nx * ny, (r['first'] + r['slices']) * nx * ny)
        v = field[layers].reshape(-1, nx, 11)
        reach = np.arange(-6, 7)
        w = np.exp(-0.5 * (reach * r['cell'][0] / 0.12) ** 2)
        padded = np.pad(v, ((0, 0), (6, 6), (0, 0)), 'edge')
        v = sum(a * padded[:, 6 + k : 6 + k + nx] for a, k in zip(w / w.sum(), reach)).reshape(-1, 11)
        warm, cool = v[:, :3] @ grey, SKY @ grey
        toward = warm[:, None] * v[:, 3:6] + cool * v[:, 7:10]
        v[:, :3] += v[:, 6:7] * SKY
        v[:, 3:6] = toward / np.maximum(warm + cool * v[:, 6], 1e-5)[:, None]
        v[:, :3] *= r['lift']
        v[:, 6:10] = 0
        field[layers] = v


def trace(field, k, previous, ids):
    """Trace these probes of pass k and put them in field."""
    inner = nx * ny * site
    ids = np.sort(ids)
    yard, room = ids[ids < inner], ids[ids >= inner]
    # Rooms use more rays, so their jobs are smaller and never straddle.
    jobs = [(yard[a : a + 2048], k, previous) for a in range(0, len(yard), 2048)]
    jobs += [(room[a : a + 512], k, previous) for a in range(0, len(room), 512)]
    begin = time.time()
    print('pass', k, len(yard), 'probes,', len(room), 'in rooms', flush=True)
    with mp.get_context('fork').Pool() as pool:
        for done, (i, out) in enumerate(pool.imap_unordered(work, [(i, *j) for i, j in enumerate(jobs)])):
            field[jobs[i][0]] = out
            if done and done % 200 == 0:
                print('pass', k, round(done / len(jobs), 2), round(time.time() - begin), 's', flush=True)


def rounded(field):
    """Probes as the shader sees them, for telling whether two are the same."""
    solid = field[:, 10:] >= 0.25
    f = np.concatenate([
        np.sqrt(np.maximum(field[:, :3], 0) / scale), field[:, 3:6] / 4, field[:, 6:7], field[:, 7:10] / 2,
    ], 1) * 255
    return np.where(solid, 0, f), solid


def spread(field, kept, k, previous, groups, seeds):
    """Trace the seeds, then the tiles next to any that came out differently."""
    field[:] = kept
    done, front = set(), seeds & groups.keys()
    differ = set()
    while front:
        ids = np.concatenate([groups[t] for t in front])
        trace(field, k, previous, ids)
        (a, solid), (b, was) = rounded(field[ids]), rounded(kept[ids])
        # One ray more or less moves a stored byte by about two. Following those
        # across the whole site changes nothing anyone can see.
        other = (np.abs(a - b).max(1) > 3) | (solid != was)[:, 0]
        moved = np.unique(np.floor(centres(ids[other]) / parts.TILE), axis=0)
        done |= front
        grown = parts.around(moved) if len(moved) else set()
        differ |= {t for t in grown if t in groups}
        front = (grown & groups.keys()) - done
        print('pass', k, len(done), 'of', len(groups), 'tiles,', int(other.sum()), 'probes changed', flush=True)
    return differ


if __name__ == '__main__':
    start = time.time()
    everything = np.arange(total)
    inner = nx * ny * site
    marks = parts.blocks(tris, albedo, leaf)
    print('scene read', round(time.time() - start), 's', flush=True)
    kept = None if '--full' in sys.argv or '--rooms' in sys.argv or '--pack' in sys.argv else parts.load(RAYS)
    if kept:
        groups = parts.tiles(np.concatenate([centres(i) for i in np.array_split(everything, 64)]), everything >= inner)
        count, points = parts.changed(kept[0], marks)
        points = parts.shadowed(points, sun_dir, lower[1])
        seeds = parts.around(np.floor(points / parts.TILE)) if len(points) else set()
        print(count, 'blocks of the scene changed', flush=True)
    else:
        print('Tracing everything')
    previous, raw = None, []
    if '--pack' in sys.argv:
        field = fill(np.load('.test/bounce/raw%d.npy' % (PASSES - 1)))
    for k in range(0 if '--pack' in sys.argv else PASSES):
        field = np.empty((total, 11), 'f4')
        if kept:
            seeds = seeds | spread(field, kept[1][k], k, previous, groups, seeds)
        elif '--rooms' in sys.argv:
            field[:inner] = np.load('.test/bounce/raw%d.npy' % k, mmap_mode='r')[:inner]
            trace(field, k, previous, everything[inner:])
        else:
            trace(field, k, previous, everything)
        np.save('.test/bounce/raw%d.npy' % k, field)
        raw.append(field)
        buried = (field[:, 10] >= 0.25).mean()
        field = fill(field)
        previous = '.test/bounce/pass%d.npy' % k
        np.save(previous + '.new.npy', field)
        os.replace(previous + '.new.npy', previous)
        print('pass', k, 'buried', buried, 'mean bounce', field[:, :3].mean(0), 'sky', field[:, 6].mean())
    settle(field)
    # A deep room behind blinds is far darker than the lens can follow. Its gain
    # stands for eyes that have grown used to it.
    for r in rooms:
        field[nx * ny * r['first'] : nx * ny * (r['first'] + r['slices']), 0:3] *= r['gain'] * np.array(r['tint'])
    q = np.empty((3, total, 4), 'u1')
    byte = lambda a: np.clip(np.round(a * 255), 0, 255).astype('u1')
    q[0, :, 0:3] = byte(np.sqrt(field[:, 0:3] / scale))
    q[0, :, 3] = byte(field[:, 6])
    q[1, :, 0:3] = byte(field[:, 3:6] / 4 + 0.5)
    q[1, :, 3] = 255
    q[2, :, 0:3] = byte(field[:, 7:10] / 2 + 0.5)
    q[2, :, 3] = 255
    # Planar bytes compress much better than interleaved texels.
    data = np.concatenate([q[0].T.ravel(), q[1, :, :3].T.ravel(), q[2, :, :3].T.ravel()]).tobytes()
    packed = gzip.compress(data, 9, mtime=0)
    open('src/bounce.bin', 'wb').write(packed)
    print(len(data), len(packed), round(time.time() - start), 's')
    if '--rooms' not in sys.argv and '--pack' not in sys.argv:
        parts.save(RAYS, marks, raw)
    sys.exit(subprocess.call(['node', 'tools/roomLight.mjs', '--since=HEAD']))
