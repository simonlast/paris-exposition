"""Trace one room of the bounced light again and put it into src/baked/bounce.bin.

    node tools/bounce.mjs "Hall of the Netherlands"
    python tools/bounceRoom.py "Hall of the Netherlands"

For a room whose box in src/baked/bounceGrid.json was moved, or whose furniture
changed. The first writes only the shapes within 90 m. The second takes the light of all other probes
as stored, so it needs no kept bake and 16 GB are enough. A new room, or one with
another number of slices, needs a whole bake. Then look at the walls from outside
with tools/roomWalls.mjs.
"""
import gzip, json, os, shutil, sys, time
import numpy as np

NAME, FILE, NEAR = sys.argv[1], 'src/baked/bounce.bin', '.test/bounce-near'
os.environ['BOUNCE_SCENE'] = NEAR
sys.argv = sys.argv[:1]
import bounce as b


def stored(raw):
    """What the file holds, in the numbers of the tracer."""
    a, c, d = np.split(raw, [4 * b.total, 7 * b.total])
    a, c, d = a.reshape(4, -1), c.reshape(3, -1), d.reshape(3, -1)
    field = np.zeros((b.total, 11), 'f4')
    field[:, :3] = (a[:3].T / 255.0) ** 2 * b.scale
    field[:, 3:6] = (c.T / 255.0 - 0.5) * 4
    field[:, 6] = a[3] / 255.0
    field[:, 7:10] = (d.T / 255.0 - 0.5) * 2
    for r in b.rooms:
        field[probes(r), :3] /= r['lift']
    return field, (a, c, d)


def probes(r):
    layer = b.nx * b.ny
    return slice(r['first'] * layer, (r['first'] + r['slices']) * layer)


if __name__ == '__main__':
    start = time.time()
    raw = np.frombuffer(gzip.decompress(open(FILE, 'rb').read()), 'u1').copy()
    assert len(raw) == 10 * b.total, 'bounce.bin does not fit bounceGrid.json'
    before, (a, c, d) = stored(raw)
    room = b.rooms[[r['name'] for r in b.grid['rooms']].index(NAME)]
    own, previous = probes(room), None
    for k in range(b.PASSES):
        field = before.copy()
        b.trace(field, k, previous, np.arange(own.start, own.stop))
        if b.grid['rooms'][b.rooms.index(room)].get('inside'):
            field[own][..., 10][b.outside(room).ravel()] = 1
        block = field[own].reshape(room['slices'], b.ny, b.nx, 11)
        field[own] = b.fill_block(block).reshape(-1, 11)
        previous = f'{NEAR}/pass{k}.npy'
        np.save(previous, field)
        print('pass', k, 'done after', round(time.time() - start), 's', flush=True)
    b.rooms[:] = [room]
    b.settle(field)
    g = field[own]
    byte = lambda v: np.clip(np.round(v * 255), 0, 255).astype('u1').T
    a[:3, own], a[3, own] = byte(np.sqrt(g[:, :3] / b.scale)), byte(g[:, 6])
    c[:, own], d[:, own] = byte(g[:, 3:6] / 4 + 0.5), byte(g[:, 7:10] / 2 + 0.5)
    open(FILE, 'wb').write(gzip.compress(raw.tobytes(), 9, mtime=0))
    shutil.rmtree(NEAR)
