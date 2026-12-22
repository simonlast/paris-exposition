"""Hold the paint that the light bake reads against the paint on screen.

    node tools/bounce.mjs
    node tools/light/paint.mjs
    python3 tools/light/paint.py [--check]

Lists every material whose mean differs, the ones seen most first. A ratio of 3
means that the bake takes it for three times too dark. Give such a material
`userData.shade` (what its shader leaves of the paint) or `userData.albedo`.
Leaves and lawns are listed too: the bake keeps the reflectance of real ones.
"""
import json, sys
import numpy as np

sys.path.insert(0, 'tools')
import embreeMesh

bake, seen = '.test/bounce/', '.test/light/paint/'
owners = json.load(open(bake + 'scene.json'))['owners']
starts = np.array([o[0] for o in owners])
tris = np.memmap(bake + 'positions.bin', 'f4', 'r').reshape(-1, 3, 3)
colours = np.memmap(bake + 'colours.bin', 'u1', 'r').reshape(-1, 3)
scene = embreeMesh.open_scene(tris)
who, screen, baked = [], [], []
for name, eye in json.load(open(seen + 'eyes.json')).items():
    p = np.fromfile(seen + name + '.points', 'f4').reshape(-1, 4)
    c = np.fromfile(seen + name + '.hue', 'f4').reshape(-1, 4)
    i = np.flatnonzero(p[:, 3] > 0)[::3]
    eye = np.array(eye, 'f4')
    way = p[i, :3] - eye
    far = np.linalg.norm(way, axis=1)
    way = (way / far[:, None]).astype('f4')
    hit = scene.run(np.tile(eye, (len(i), 1)), way, output=1)
    tri = hit['primID']
    # Only where both see the same surface.
    same = (tri >= 0) & (abs(hit['tfar'] - far) < 0.02 + 0.002 * far) & np.isfinite(c[i, :3]).all(1)
    who.append(np.searchsorted(starts, tri[same], 'right') - 1)
    screen.append(c[i[same], :3])
    baked.append(colours[tri[same]] / 255)
who, screen, baked = np.concatenate(who), np.concatenate(screen).clip(0, 1.2), np.concatenate(baked)
groups = {}
for i in np.unique(who):
    groups.setdefault(' '.join(owners[i][2].split())[:60], []).append(i)
# Kept darker than the screen on purpose, see exportBounce.js.
greenery = ('bedding', 'leaf', 'tussocks', 'sprayNormal', 'lawn')
rows, wrong = [], []
for key, ids in groups.items():
    m = np.isin(who, ids)
    if m.sum() < 300:
        continue
    a, b = screen[m].mean(0), baked[m].mean(0)
    ratio = a.mean() / max(b.mean(), 1e-3)
    if 0.8 < ratio < 1.25:
        continue
    part = max(ids, key=lambda i: (who == i).sum())
    rows.append((m.sum() * abs(a - b).sum(), key, owners[part][1], a, b, ratio))
    if not any(g in key for g in greenery) and not 0.5 < ratio < 2:
        wrong.append(key)
print('screen, bake, ratio,  material (its mesh seen most)')
for _, key, part, a, b, ratio in sorted(rows, key=lambda r: -r[0]):
    print(np.round(a, 2), np.round(b, 2), f'{ratio:.2f}', key, f'({part})')
print(f'{len(who)} pixels, {len(groups)} materials, {len(wrong)} more than twice off')
if '--check' in sys.argv and wrong:
    sys.exit('The light bake reads the wrong paint for: ' + ', '.join(wrong))
