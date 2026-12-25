"""Find gaps that let daylight into a room.

Run node tools/bounce.mjs first, then
  python3 tools/light/leaks.py [room ...] [--out=DIR] [--check]
Needs numpy, scipy, Pillow and embreex. From each standing point in
tools/light/rooms.json it looks around in every direction and marks what is sky
or lies in the sun. Doors, windows and the light they throw are broad. A gap
between two walls shows as a loose sliver, narrower than about 5 cm. Each one is
listed with its place in the scene. Each room is a turned box, like the rooms of
src/baked/bounceGrid.json, and what lies outside it is ignored. --check fails when a room has any.
"""
import json, os, sys
import numpy as np
from embreex import rtcore_scene as rtcs
from embreex.mesh_construction import TriangleMesh
from PIL import Image
from scipy import ndimage

opt = dict((a[2:].split('=') + ['1'])[:2] for a in sys.argv[1:] if a.startswith('--'))
rooms = json.load(open('tools/light/rooms.json'))
names = [a for a in sys.argv[1:] if not a.startswith('--')] or list(rooms)
out = opt.get('out', '.test/light/leaks')
os.makedirs(out, exist_ok=True)
sun = np.array(json.load(open('.test/bounce/scene.json'))['sun'], 'f4')
tris = np.memmap('.test/bounce/positions.bin', 'f4', 'r').reshape(-1, 3, 3)
leaf = np.memmap('.test/bounce/leaves.bin', 'u1', 'r')
# Only what stands near a room can shade it or close it.
eyes = np.array([p for n in names for p in rooms[n]['eyes']], 'f4')
keep = np.zeros(len(tris), bool)
for a in range(0, len(tris), 4_000_000):
    corner = np.asarray(tris[a : a + 4_000_000, 0])
    for e in eyes:
        keep[a : a + len(corner)] |= (np.abs(corner - e) < [45, 60, 45]).all(1)
near = np.asarray(tris[np.flatnonzero(keep)])
leaf = np.asarray(leaf)[keep] > 0
scene = rtcs.EmbreeScene()
mesh = TriangleMesh(scene, near)
W, H = 2400, 1200


def inside(room, p):
    """Points in the turned box of the room, walls included."""
    a = np.radians(room['turn'])
    d = p - np.array(room['at'], 'f4')
    x, z = d[:, 0] * np.cos(a) - d[:, 2] * np.sin(a), d[:, 0] * np.sin(a) + d[:, 2] * np.cos(a)
    w, h, t = room['size']
    return (np.abs(x) < w / 2) & (np.abs(z) < t / 2) & (d[:, 1] > -0.3) & (d[:, 1] < h)


u, v = np.meshgrid((np.arange(W) + 0.5) / W * 2 * np.pi, (np.arange(H) + 0.5) / H * np.pi)
look = np.stack([np.sin(v) * np.sin(u), np.cos(v), -np.sin(v) * np.cos(u)], -1).reshape(-1, 3).astype('f4')
# Bars of a window or a lantern cut a patch of sun into strips. A strip near a
# broad patch belongs to it, and only the lonely ones are gaps.
WIDE = np.ones((6, 6), bool)
# Two directions across the sun's rays.
side = np.cross(sun, [0, 1, 0]) / np.linalg.norm(np.cross(sun, [0, 1, 0]))
rise = np.cross(side, sun)
total = 0
for name in names:
    found = []
    for k, eye in enumerate(rooms[name]['eyes']):
        org = np.broadcast_to(np.array(eye, 'f4'), look.shape).copy()
        hit = scene.run(org, look, output=1)
        prim, far = hit['primID'], hit['tfar']
        sky = prim < 0
        some = np.flatnonzero(~sky)
        t = near[prim[some]]
        n = np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0])
        n /= np.maximum(1e-12, np.linalg.norm(n, axis=1))[:, None]
        n[(n * look[some]).sum(1) > 0] *= -1
        p = org[some] + look[some] * far[some, None] + n * 0.004
        face = n @ sun > 0.02
        dark = np.ones(len(some), bool)
        dark[face] = scene.run(p[face], np.broadcast_to(sun, (face.sum(), 3)).astype('f4').copy(), query='OCCLUDED') >= 0
        lit = np.zeros(W * H, bool)
        lit[some] = ~dark & ~leaf[prim[some]]
        lit = (lit | sky).reshape(H, W)
        broad = ndimage.binary_dilation(ndimage.binary_opening(lit, WIDE), iterations=14)
        parts, count = ndimage.label(lit, np.ones((3, 3)))
        size = np.bincount(parts.ravel(), minlength=count + 1)
        touch = np.bincount(parts.ravel(), (broad & lit).ravel(), minlength=count + 1)
        loose = (size >= 10) & (touch == 0)
        loose[0] = False
        mask = loose[parts]
        where = np.full((W * H, 3), np.nan, 'f4')
        where[some] = p
        normal = np.zeros((W * H, 3), 'f4')
        normal[some] = n
        # A slit onto the sky has no place of its own. Take its rim.
        around = ndimage.grey_dilation(np.where(sky, 0, far).reshape(H, W), size=(5, 5)).ravel()
        where[sky] = org[sky] + look[sky] * around[sky, None]
        for i in np.flatnonzero(loose):
            at = where[(parts == i).ravel()]
            # The edge of a board in a broad beam is a narrow strip too. Step
            # into the room: a broad beam is still there, a sliver is not.
            if not sky.reshape(H, W)[parts == i].any():
                off = at + normal[(parts == i).ravel()] * 0.1
                free = [
                    scene.run((off + s).astype('f4'), np.broadcast_to(sun, off.shape).astype('f4').copy(), query='OCCLUDED') < 0
                    for s in (a * side + b * rise for a in (-0.07, 0, 0.07) for b in (-0.07, 0, 0.07))
                ]
                if np.mean(np.sum(free, 0) >= 5) > 0.5:
                    mask[parts == i] = False
                    continue
            at = at[inside(rooms[name], at)]
            # Broad but seen at a flat angle: a patch between two bars.
            across = np.linalg.svd(at - at.mean(0), compute_uv=False)[1] / np.sqrt(len(at)) * 3.46 if len(at) > 5 else 0
            # A speck shorter than 6 cm is the corner of a beam that a moulding cuts off.
            if len(at) < 6 or across > 0.05 or np.linalg.norm(np.ptp(at, 0)) < 0.06:
                mask[parts == i] = False
            else:
                found.append((int(size[i]), at.mean(0), at.min(0), at.max(0), bool(sky.reshape(H, W)[parts == i].mean() > 0.5), k))
        shade = np.zeros(W * H, 'f4')
        shade[some] = 0.25 + 0.5 * np.abs((n * look[some]).sum(1))
        picture = np.repeat((shade.reshape(H, W, 1) * 200).astype('u1'), 3, 2)
        picture[lit] = [250, 240, 190]
        picture[ndimage.binary_dilation(mask, iterations=2)] = [255, 0, 0]
        Image.fromarray(picture).save(f'{out}/{name}-{k}.jpg', quality=90)
    found.sort(key=lambda f: -f[0])
    total += len(found)
    print(f'{name}: {len(found)} slivers')
    for size, at, low, high, open_, k in found[:14]:
        print(f'  {size:5d} px from point {k}, {"open sky" if open_ else "in the sun"}, at {np.round(at, 2).tolist()}, {np.round(high - low, 2).tolist()} m')
if 'check' in opt and total:
    sys.exit('Daylight leaks into a room. See ' + out)
