"""How much of the open sky each spot of the ground sees, traced every 5 cm.

The probes of the bounced light stand 1.7 m apart and those of the sky half a metre,
too far for the shade under a chair, at the foot of a post or along a covered walk.
This lays a picture of that shade over the ground of the places in tools/light/floors.json.

    node tools/bounce.mjs
    python3 tools/light/floors.py [--from=.test/bounce] [name ...]

Writes public/light/<name>.webp, the root of the share of the sky, and <name>.png, the
height of the ground above `base` in steps of 2 cm, one pixel for each 20 cm.
"""
import json, subprocess, sys
import numpy as np
from PIL import Image, ImageFilter

sys.path.insert(0, 'tools')
import embreeMesh

args = sys.argv[1:]
source = next((a[7:] for a in args if a.startswith('--from=')), '.test/bounce')
names = [a for a in args if not a.startswith('--')]
places = json.load(open('tools/light/floors.json'))
STEP, COARSE, RAYS = 0.05, 4, 96
# What stands further off than this only takes sky near the horizon, where the
# ground hardly sees it.
AROUND = 40
whole = np.memmap(source + '/positions.bin', 'f4', 'r').reshape(-1, 3, 3)
leaves = np.memmap(source + '/leaves.bin', 'u1', 'r')


def nearby(x, z, w, d):
    kept, thin = [], []
    for at in range(0, len(whole), 4_000_000):
        t = np.asarray(whole[at : at + 4_000_000])
        a, b = t.min(1), t.max(1)
        on = (b[:, 0] > x - AROUND) & (a[:, 0] < x + w + AROUND) & (b[:, 2] > z - AROUND) & (a[:, 2] < z + d + AROUND)
        kept.append(t[on])
        thin.append(leaves[at : at + 4_000_000][on])
    return np.concatenate(kept), np.concatenate(thin)


def heights(p):
    script = (
        "import {groundHeight} from './src/model.ts';let s='';process.stdin.on('data',d=>s+=d)"
        ".on('end',()=>console.log(JSON.stringify(JSON.parse(s).map(([x,z])=>groundHeight(x,z)))))"
    )
    run = subprocess.run(['node', '--input-type=module', '-e', script], input=json.dumps(p.tolist()), text=True, capture_output=True, check=True)
    return np.array(json.loads(run.stdout), 'f4')


for name, (x, z, w, d, base) in places.items():
    if names and name not in names:
        continue
    tris, thin = nearby(x, z, w, d)
    scene = embreeMesh.open_scene(tris)
    nx, nz = round(w / STEP), round(d / STEP)
    # The walking height is known every half metre. The true face lies near it.
    gx, gz = np.meshgrid(np.arange(x, x + w + 0.5, 0.5), np.arange(z, z + d + 0.5, 0.5))
    walk = heights(np.stack([gx, gz], -1).reshape(-1, 2).round(3)).reshape(gx.shape)
    X, Z = np.meshgrid(x + (np.arange(nx) + 0.5) * STEP, z + (np.arange(nz) + 0.5) * STEP)
    near = walk[((Z - z) * 2).round().astype(int), ((X - x) * 2).round().astype(int)]
    org = np.stack([X, near + 0.3, Z], -1).reshape(-1, 3).astype('f4')
    hit = scene.run(org, np.tile(np.array([[0, -1, 0]], 'f4'), (len(org), 1)), output=1)
    ground = np.where((hit['primID'] >= 0) & (hit['tfar'] < 0.6), org[:, 1] - hit['tfar'], near.ravel())
    org[:, 1] = ground + 0.012
    seen = np.zeros(len(org), 'f4')
    rng = np.random.default_rng(1925)
    # Every spot sends the same well spread rays, turned by an amount of its own.
    i = np.arange(RAYS) + 0.5
    rise, turn = np.sqrt(1 - i / RAYS), i * 2.39996323
    spin = rng.random(len(org)).astype('f4') * 2 * np.pi
    for k in range(RAYS):
        flat = np.sqrt(1 - rise[k] ** 2)
        a = turn[k] + spin
        way = np.stack([flat * np.cos(a), np.full_like(a, rise[k]), flat * np.sin(a)], 1).astype('f4')
        first = scene.run(org, way, output=1)
        met = first['primID']
        # A leaf lets about half of the light on. What lies behind it counts no more.
        seen += np.where(met < 0, 1, 0.45 * (thin[np.maximum(0, met)] > 0))
    v = np.sqrt(seen / RAYS).reshape(nz, nx)
    picture = Image.fromarray((v * 255).round().astype('u1')).filter(ImageFilter.GaussianBlur(0.8))
    picture.save(f'public/light/{name}.webp', quality=88, method=6)
    low = ground.reshape(nz, nx)[COARSE // 2 :: COARSE, COARSE // 2 :: COARSE]
    Image.fromarray(np.clip((low - base) / 0.02, 0, 255).round().astype('u1')).save(f'public/light/{name}.png')
    print(name, len(tris), 'triangles', picture.size, 'mean', round(float((v**2).mean()), 3), 'height', low.min(), low.max(), flush=True)
