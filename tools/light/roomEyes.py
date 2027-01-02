"""Finds the places under a roof that are no traced rooms, and gives each place indoors one exposure.

    node tools/fair.mjs                                    the fair as shapes, to .test/fair
    node tools/light/air/eyes.mjs .test/eyes               where a visitor can stand, a metre apart
    python3 tools/light/roomEyes.py find                   halls into .test/eyes/plan.json, about 6 min
    node tools/light/roomEyes.mjs                          a full turn in each, about a minute a place
    python3 tools/light/roomEyes.py keep                   src/baked/roomEyes.json

`find` looks up from every place to stand. What more than 93 in 100 rays find closed is indoors, and what is
nowhere three metres wide is only an eave. Each part of the fair is a run of its own, or 16 GB don't hold it.
`keep` takes the mean, in stops, of what the eye opened to in six directions, by the rule for what is in the frame.
Halls that are built alike share one measurement (ALIKE). The traced rooms keep the number they have, from when some
white ones still opened further, as in their plates; only a new one is measured. Two that open to the sun on one side
(Esprit Nouveau, Alsace) were set a fifth lower, two with dark walls (Dining room and Study of the Collectionneur) a
fifth higher. Remove a room's number from roomEyes.json to measure it again.
"""
import glob
import json
import math
import subprocess
import sys

import numpy as np

HOME, SITE = '.test/eyes', 'src/baked/'
# The galleries on the quay, and the narrower ones behind them, from the first that was measured.
ALIKE = [{(-528, 132), (-686, 150), (-834, 167), (-377, 126)}, {(-413, 96), (-281, 83), (-468, 103), (-368, 93), (-517, 108)}]
# The stained glass hall by the river: its glass lets too little light in as traced, and at the mean its walls
# were hard to see. This far open the windows keep their colours.
LIFT = {(91, 40): 2.1}
STRIPS = [-1300, -300, -120, -30, 0, 30, 120, 1300]
OPEN = ('Porch', 'Passage', 'Eastern', 'Western shops')


def closed(x0, x1):
    """How much of the sky is shut off from each place to stand in a strip of the fair."""
    sys.path.insert(0, 'tools/light/tracer')
    import mitsuba as mi
    mi.set_variant('llvm_ad_rgb')
    import fair
    lists, corners, faces, n = fair.Lists(), [], [], 0
    for part in lists.info['parts']:
        shape = lists.info['shapes'][part['shape']]
        if not shape['triangles']:
            continue
        V, F, (M, _) = lists.corners(shape), lists.faces(shape), lists.placed(part)
        low, high = V.min(0), V.max(0)
        size = np.linalg.norm(M[:, :, :3], axis=1).max(1) * np.linalg.norm(high - low)
        x = (M[:, :, :3] @ ((low + high) / 2) + M[:, :, 3])[:, 0]
        M = M[(size > 1.5) & (x + size / 2 > x0 - 40) & (x - size / 2 < x1 + 40)]
        # Ornament that stands a thousand times is no roof.
        if not len(M) or len(F) * len(M) > 6e6 or (len(M) > 60 and len(F) > 3000):
            continue
        P = (np.einsum('kij,vj->kvi', M[:, :, :3], V) + M[:, None, :, 3]).reshape(-1, 3)
        corners.append(P.astype('f4'))
        faces.append((F[None] + (np.arange(len(M))[:, None, None] * len(V)).astype('u4')).reshape(-1, 3) + n)
        n += len(P)
    scene = mi.load_dict({'type': 'scene', 'all': fair.mesh('all', np.concatenate(corners), np.concatenate(faces))})
    eyes = np.load(HOME + '/eyes.npy')
    eyes = eyes[(eyes[:, 0] >= x0) & (eyes[:, 0] < x1)]
    many = 128
    i = np.arange(many) + 0.5
    up, turn = 1 - i / many * 0.92, i * 2.39996
    way = np.stack([np.sqrt(1 - up * up) * np.cos(turn), up, np.sqrt(1 - up * up) * np.sin(turn)], 1)
    shut = []
    for k in range(0, len(eyes), 8192):
        those = eyes[k:k + 8192]
        ray = lambda T, a: T(*[mi.Float(a[:, j].astype('f4')) for j in range(3)])
        hit = scene.ray_test(mi.Ray3f(ray(mi.Point3f, np.repeat(those, many, 0)), ray(mi.Vector3f, np.tile(way, (len(those), 1)))))
        shut.append(np.array(hit).reshape(-1, many)[:, :24].mean(1))
    np.save(f'{HOME}/shut{x0}.npy', np.column_stack([eyes, np.concatenate(shut)]))


def in_room(rooms, x, z, y):
    for r in rooms:
        dx, dz, a, s = x - r['at'][0], z - r['at'][2], math.radians(r['turn']), r['size']
        if r['at'][1] - 0.5 <= y <= r['at'][1] + s[1] and min(
            s[0] / 2 - abs(math.cos(a) * dx - math.sin(a) * dz), s[2] / 2 - abs(math.sin(a) * dx + math.cos(a) * dz)
        ) > -0.6:
            return True
    return False


def plan(rooms):
    """Joins the places to halls, each with its floor, its plan in metres and spots to turn round in."""
    from scipy import ndimage as nd
    all_ = np.concatenate([np.load(f) for f in sorted(glob.glob(HOME + '/shut*.npy'))])
    # Not the rooms under the bridge, which have a light of their own.
    high = {(int(x), int(z)): y for x, y, z, shut in all_ if shut > 0.93 and y > 0}
    free, halls = {p for p, y in high.items() if not in_room(rooms, *p, y)}, []
    while free:
        q, hall = [free.pop()], []
        while q:
            p = q.pop()
            hall.append(p)
            for n in ((p[0] + 1, p[1]), (p[0] - 1, p[1]), (p[0], p[1] + 1), (p[0], p[1] - 1)):
                if n in free and abs(high[n] - high[p]) < 1:
                    free.remove(n)
                    q.append(n)
        a = np.array(hall)
        corner = a.min(0) - 1
        stands = np.zeros(np.ptp(a, 0) + 3, bool)
        stands[tuple((a - corner).T)] = 1
        whole = nd.binary_closing(np.pad(stands, 3), np.ones((3, 3)), iterations=2)[3:-3, 3:-3]
        whole = nd.binary_opening(nd.binary_fill_holes(whole), np.ones((3, 3)))
        if whole.sum() < 16:
            continue
        deep, spots = nd.distance_transform_edt(whole), np.argwhere(stands & whole)
        along = int(np.ptp(spots[:, 1]) > np.ptp(spots[:, 0]))
        middle = np.median(spots[:, along])
        spot = max(spots, key=lambda p: deep[tuple(p)] - 0.5 * abs(p[along] - middle)) + corner
        halls.append({
            'x': int(corner[0]), 'z': int(corner[1]), 'floor': round(float(np.median([high[p] for p in hall])) - 1.62, 2),
            'spot': spot.tolist(), 'rows': [''.join('.#'[v] for v in row) for row in whole.astype(int)],
        })
    return sorted(halls, key=lambda h: (h['x'], h['z']))


def alike(hall):
    return next((i for i, those in enumerate(ALIKE) if any(abs(hall['x'] - x) < 4 and abs(hall['z'] - z) < 4 for x, z in those)), None)


def main():
    rooms = json.load(open(SITE + 'bounceGrid.json'))['rooms']
    if sys.argv[1] == 'strip':
        return closed(*map(int, sys.argv[2:]))
    if sys.argv[1] == 'find':
        for x0, x1 in zip(STRIPS, STRIPS[1:]):
            subprocess.run([sys.executable, __file__, 'strip', str(x0), str(x1)], check=True)
        halls, views, seen = plan(rooms), {}, set()
        for i, h in enumerate(halls):
            if (kind := alike(h)) is None or kind not in seen:
                views[f'hall {i}'] = [h['spot'][0], h['floor'] + 1.62, h['spot'][1], 0]
                seen.add(kind)
        for r in rooms:
            if not r['name'].startswith(OPEN):
                views[r['name']] = [r['at'][0], r['at'][1] + 1.62, r['at'][2], r['turn']]
        return json.dump({'halls': halls, 'views': views}, open(HOME + '/plan.json', 'w'))
    halls = json.load(open(HOME + '/plan.json'))['halls']
    opened = {name: round(float(np.exp(np.mean(np.log(six)))), 1) for name, six in json.load(open(HOME + '/turns.json')).items()}
    kinds = {}
    for i, h in enumerate(halls):
        kind = alike(h)
        h['opened'] = opened[f'hall {i}'] if f'hall {i}' in opened else kinds[kind]
        kinds.setdefault(kind, h['opened'])
        h['opened'] = round(h['opened'] * next((k for (x, z), k in LIFT.items() if abs(h['x'] - x) < 4 and abs(h['z'] - z) < 4), 1), 1)
        del h['spot']
    known = json.load(open(SITE + 'roomEyes.json'))['rooms']
    kept = {'rooms': {r['name']: known.get(r['name'], opened.get(r['name'])) for r in rooms if r['name'] in {**known, **opened}}, 'halls': halls}
    json.dump(kept, open(SITE + 'roomEyes.json', 'w'), ensure_ascii=False, separators=(',', ':'))


main()
