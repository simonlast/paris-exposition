"""Draw a plan of a room with the box of its stored light on it, to see whether the box holds the room.

    node tools/bounce.mjs
    python tools/light/roomPlan.py "Village church" 1.6 4.5

The numbers are heights over the floor of the box. Grey is under a roof, white under the sky,
black inside walls and furniture, dark grey within 5 cm of a face, and red the box. Pictures
go to .test/light/plans, 40 dots to a metre. Without a name it draws every room.
"""
import json, os, re, sys
import numpy as np
from PIL import Image

sys.path.insert(0, 'tools')
import embreeMesh

SCENE, OUT, STEP, REACH, MARGIN = '.test/bounce/', '.test/light/plans/', 4_000_000, 25, 3
heights = [float(a) for a in sys.argv[1:] if re.fullmatch(r'[\d.]+', a)] or [1.6]
names = [a for a in sys.argv[1:] if not re.fullmatch(r'[\d.]+', a)]
rooms = [r for r in json.load(open('src/baked/bounceGrid.json'))['rooms'] if not names or r['name'] in names]
owners = json.load(open(SCENE + 'scene.json'))['owners']
first, both = np.array([o[0] for o in owners]), np.array([o[3] for o in owners])
corners = np.memmap(SCENE + 'positions.bin', 'f4', 'r').reshape(-1, 3, 3)

near = [[] for _ in rooms]
for a in range(0, len(corners), STEP):
    q = np.asarray(corners[a : a + STEP])[..., [0, 2]]
    low, high = q.min(1), q.max(1)
    for r, found in zip(rooms, near):
        middle, reach = np.array(r['at'])[[0, 2]], REACH + max(r['size'][0], r['size'][2]) / 2
        found.append(a + np.flatnonzero(((high > middle - reach) & (low < middle + reach)).all(1)))


def plan(r, ids, height):
    a, size = np.radians(r['turn']), r['size']
    turn = np.array([[np.cos(a), 0, -np.sin(a)], [0, 1, 0], [np.sin(a), 0, np.cos(a)]])
    x, z = np.meshgrid(*[np.arange(-size[k] / 2 - MARGIN, size[k] / 2 + MARGIN, 0.05) for k in (0, 2)])
    points = np.stack([x.ravel(), np.full(x.size, height), z.ravel()], 1) @ turn + r['at']

    def shoot(way):
        ways = np.broadcast_to(np.array(way) @ turn, points.shape).astype('f4').copy()
        hit = scene.run(points.astype('f4'), ways, output=1)
        met = hit['primID'] >= 0
        at = np.where(met, hit['primID'], 0)
        t = tris[at]
        facing = (np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0]) * ways).sum(1)
        single = both[np.searchsorted(first, ids[np.minimum(at, len(ids) - 1)], 'right') - 1] == 0
        return met, met & single & (facing > 0), np.where(met, hit['tfar'], 99)

    level = [shoot([np.cos(k * np.pi / 8), 0, np.sin(k * np.pi / 8)]) for k in range(16)]
    roofed, _, up = shoot([0, 1, 0])
    tone = np.where(roofed & (up < 14), 200, 255)
    tone[sum(b for _, b, _ in level) > 9] = 30
    tone[np.minimum.reduce([f for *_, f in level]) < 0.05] = 90
    picture = np.repeat(tone.reshape(x.shape)[..., None], 3, 2).astype('u1')
    u, v = np.abs(x) - size[0] / 2, np.abs(z) - size[2] / 2
    picture[(np.abs(u) < 0.05) & (v < 0) | (np.abs(v) < 0.05) & (u < 0)] = [255, 0, 0]
    return Image.fromarray(picture).resize((2 * x.shape[1], 2 * x.shape[0]), 0)


os.makedirs(OUT, exist_ok=True)
for r, found in zip(rooms, near):
    ids = np.concatenate(found)
    # Embree reads a few bytes past the last corner.
    tris = np.concatenate([corners[ids], np.zeros((1, 3, 3), 'f4')])
    scene = embreeMesh.open_scene(tris)
    for height in heights:
        file = f"{OUT}{r['name'].replace(' ', '-').lower()}-{height:g}.png"
        plan(r, ids, height).save(file)
        print(file, flush=True)
