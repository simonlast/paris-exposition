"""The shapes of the fair with all places where they stand, as tools/makeLibrary.mjs writes them down (HAND=file)."""
import hashlib
import json

import numpy as np

KINDS = dict(
    Float32Array='f4', Uint32Array='u4', Uint16Array='u2', Int16Array='i2',
    Uint8Array='u1', Int8Array='i1', Uint8ClampedArray='u1',
)
# Leaves, grass and water are lit by other means, and what they are drawn with asks for no samples.
OTHERS = {'leaf'}
# As metres and copies.
SMALL, MANY = 1.5, 20_000


def shapes(path):
    """Gives each shape once: its marks, size, places (m), ways, triangles and matrices, columns first.

    One list of places can be in several shapes, one for each finish, and each is then told of the copies of
    all of them. They are one here, and it has all their marks."""
    first, by_mark, extra = {}, {}, {}
    for i, one in enumerate(read(path)):
        name = json.dumps(one['mark'])
        if name in by_mark:
            # Two meshes of one shape.
            extra.setdefault(by_mark[name], []).append(one['M'])
            by_mark[i] = None
            continue
        gist = hashlib.md5()
        for a in (one['P'], one['N'], one['I'], one['M']):
            gist.update(np.ascontiguousarray(a))
        to, marks = first.setdefault(gist.digest(), (i, []))
        marks.append(one['mark'])
        by_mark[name] = to
    marks = dict(first.values())
    for i, one in enumerate(read(path)):
        if i not in marks:
            continue
        one['marks'] = marks[i]
        one['M'] = np.concatenate([one['M'], *extra.get(i, [])])
        # How many metres one is along each axis, in the largest copy.
        one['size'] = np.maximum(np.linalg.norm(one['M'][:, :3, :3], axis=2).max(0), 1e-6)
        # Plants of the beds stand there by tens of thousands, and like leaves and grass they are lit by other means.
        high = np.linalg.norm(one['P'].max(0) - one['P'].min(0)) * np.median(np.linalg.norm(one['M'][:, :3, :3], axis=2).max(1))
        if len(one['M']) > MANY and high < SMALL:
            continue
        yield one


def read(path):
    with open(path, 'rb') as f:
        while head := f.read(8):
            data = np.frombuffer(f.read(int.from_bytes(head, 'little')), 'u1')
            long = int(data[:4].view('u4')[0])
            told = json.loads(data[4:4 + long].tobytes())
            lists = data[4 + long:]

            def list_of(v):
                kind = np.dtype(KINDS[v['kind']])
                return lists[v['start']:v['start'] + v['length'] * kind.itemsize].copy().view(kind)

            job = told['job']
            fields = {x['name'] for x in job['layout']['fields']}
            if fields & OTHERS or 'normal' not in fields or not job['count']:
                continue
            M = list_of(told['places']).astype('f8').reshape(-1, 4, 4)
            # Some are put aside by making them nothing.
            M = M[np.linalg.norm(M[:, :3, :3], axis=(1, 2)) > 1e-5]
            if not len(M):
                continue
            of = {x['name']: x for x in job['numbers']}
            place, way = of['position'], of['normal']
            P = list_of(place['array']).reshape(-1, place['size'])[:, :3].astype('f8') / place['most']
            N = list_of(way['array']).reshape(-1, way['size'])[:, :3].astype('f8') / way['most']
            N = N / np.maximum(np.linalg.norm(N, axis=1), 1e-9)[:, None]
            I = list_of(job['index']).astype('i8') if job.get('index') else np.arange(len(P))
            I = I[job['from']:job['from'] + job['count']].reshape(-1, 3)
            yield dict(mark=told['mark'], P=P, N=N, I=I, M=M)


def marks_of(path):
    """The marks of all shapes that the library has."""
    with open(path, 'rb') as f:
        while head := f.read(8):
            end = f.tell() + int.from_bytes(head, 'little')
            yield json.loads(f.read(int.from_bytes(f.read(4), 'little')))['mark']
            f.seek(end)


def moved(M, P):
    return P @ M[:3, :3] + M[3, :3]


def turned(M, N):
    """Ways turn against the scale of a copy. This holds for flattened copies too."""
    a, b, c = M[:3, :3]
    across = np.stack([np.cross(b, c), np.cross(c, a), np.cross(a, b)])
    out = N @ (across if a @ across[0] >= 0 else -across)
    return out / np.maximum(np.linalg.norm(out, axis=-1), 1e-30)[..., None]
