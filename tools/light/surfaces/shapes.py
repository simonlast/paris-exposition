"""The shapes of the fair with all places where they stand, as tools/makeLibrary.mjs writes them down (HAND=file)."""
import json

import numpy as np

KINDS = dict(
    Float32Array='f4', Uint32Array='u4', Uint16Array='u2', Int16Array='i2',
    Uint8Array='u1', Int8Array='i1', Uint8ClampedArray='u1',
)
# Leaves, grass and water are lit by other means, and what they are drawn with asks for no samples.
OTHERS = {'leaf'}


def shapes(path):
    """Gives each shape once: its mark, size, places (m), ways, triangles and matrices, columns first."""
    with open(path, 'rb') as f:
        while head := f.read(8):
            data = np.frombuffer(f.read(int.from_bytes(head, 'little')), 'u1')
            long = int(data[:4].view('u4')[0])
            told = json.loads(data[4:4 + long].tobytes())
            lists = data[4 + long:]

            def read(v):
                kind = np.dtype(KINDS[v['kind']])
                return lists[v['start']:v['start'] + v['length'] * kind.itemsize].copy().view(kind)

            job = told['job']
            fields = {x['name'] for x in job['layout']['fields']}
            if fields & OTHERS or 'normal' not in fields:
                continue
            of = {x['name']: x for x in job['numbers']}
            place, way = of['position'], of['normal']
            P = read(place['array']).reshape(-1, place['size'])[:, :3].astype('f8') / place['most']
            N = read(way['array']).reshape(-1, way['size'])[:, :3].astype('f8') / way['most']
            first, count = job['from'], job['count']
            I = read(job['index']).astype('i8') if job.get('index') else np.arange(len(P))
            M = read(told['places']).astype('f8').reshape(-1, 4, 4)
            # How many metres one is along each axis, in the largest copy.
            size = np.linalg.norm(M[:, :3, :3], axis=2).max(0)
            N = N / np.maximum(np.linalg.norm(N, axis=1), 1e-9)[:, None]
            yield dict(mark=told['mark'], P=P, N=N, I=I[first:first + count].reshape(-1, 3), M=M, size=size)


def moved(M, P):
    return P @ M[:3, :3] + M[3, :3]


def turned(M, N):
    """Ways turn against the scale of a copy."""
    out = N @ np.linalg.inv(M[:3, :3]).T
    return out / np.maximum(np.linalg.norm(out, axis=-1), 1e-12)[..., None]
