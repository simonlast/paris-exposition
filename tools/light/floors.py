"""How much of the open sky each spot of the ground sees, traced every 5 or 10 cm.

The probes of the bounced light stand 1.7 m apart and those of the sky half a metre,
too far for the shade under a chair, at the foot of a post or along a covered walk.
This lays a picture of that shade over the ground of the places in tools/light/floors.json.
A place earlier in that list counts before a later one that it overlaps.

    node tools/bounce.mjs
    python3 tools/light/floors.py [--from=.test/bounce] [--jobs=2] [name ...]

All places share one sheet, public/light/ground.webp. For each it holds the root of the
share of the sky and, at a quarter of the size, the height of the ground in steps of
`rise` above `low`. `turned` lays a place on its side. With names, only those are traced.
Each piece takes a process of its own, up to 5 GB on the bridge.
"""
import json, multiprocessing, os, subprocess, sys
import numpy as np
from PIL import Image, ImageFilter

sys.path.insert(0, 'tools')
import embreeMesh

args = sys.argv[1:]
source = next((a[7:] for a in args if a.startswith('--from=')), '.test/bounce')
jobs = int(next((a[7:] for a in args if a.startswith('--jobs=')), 2))
names = [a for a in args if not a.startswith('--')]
plan = json.load(open('tools/light/floors.json'))
COARSE, RAYS = 4, 96
# What stands further off than this only takes sky near the horizon, where the
# ground hardly sees it.
AROUND = 40
# One piece at a time, so that the tree of the rays stays small.
PIECE = 75
whole = np.memmap(source + '/positions.bin', 'f4', 'r').reshape(-1, 3, 3)
leaves = np.memmap(source + '/leaves.bin', 'u1', 'r')
# The first corner of each triangle tells which piece it may belong to.
corner = np.concatenate([np.asarray(whole[a : a + 4_000_000, 0][:, [0, 2]]) for a in range(0, len(whole), 4_000_000)])


def nearby(x, z, w, d):
    far = AROUND + 5
    on = np.flatnonzero(
        (corner[:, 0] > x - far) & (corner[:, 0] < x + w + far) & (corner[:, 1] > z - far) & (corner[:, 1] < z + d + far)
    )
    return np.asarray(whole[on]), np.asarray(leaves[on])


def heights(p):
    script = (
        "import {groundHeight} from './src/world/model.ts';let s='';process.stdin.on('data',d=>s+=d)"
        ".on('end',()=>console.log(JSON.stringify(JSON.parse(s).map(([x,z])=>groundHeight(x,z)))))"
    )
    run = subprocess.run(['node', '--input-type=module', '-e', script], input=json.dumps(p.tolist()), text=True, capture_output=True, check=True)
    return np.array(json.loads(run.stdout), 'f4')


def trace(job):
    x, z, w, d, step = job
    tris, thin = nearby(x, z, w, d)
    scene = embreeMesh.open_scene(tris)
    nx, nz = round(w / step), round(d / step)
    # The walking height is known every half metre. The true face lies near it.
    gx, gz = np.meshgrid(np.arange(x, x + w + 0.5, 0.5), np.arange(z, z + d + 0.5, 0.5))
    walk = heights(np.stack([gx, gz], -1).reshape(-1, 2).round(3)).reshape(gx.shape)
    X, Z = np.meshgrid(x + (np.arange(nx) + 0.5) * step, z + (np.arange(nz) + 0.5) * step)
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
        met = scene.run(org, way, output=1)['primID']
        # A leaf lets about half of the light on. What lies behind it counts no more.
        seen += np.where(met < 0, 1, 0.45 * (thin[np.maximum(0, met)] > 0))
    print('  piece', x, z, len(tris), 'triangles', flush=True)
    return np.sqrt(seen / RAYS).reshape(nz, nx), ground.reshape(nz, nx)


sheet = np.zeros(plan['sheet'][::-1], 'u1')
at = 'public/light/ground.webp'
if names and os.path.exists(at):
    # The sheet may have grown since.
    old = np.asarray(Image.open(at).convert('L'))
    sheet[: old.shape[0], : old.shape[1]] = old


def lay(picture, put, turned):
    picture = picture.T if turned else picture
    sheet[put[1] : put[1] + picture.shape[0], put[0] : put[0] + picture.shape[1]] = picture


for place in plan['places']:
    if names and place['name'] not in names:
        continue
    (x, z, w, d), step = place['at'], place['step']
    share = np.empty((round(d / step), round(w / step)), 'f4')
    ground = np.empty_like(share)
    pieces = [
        (a, b, min(PIECE, w - a), min(PIECE, d - b))
        for b in range(0, d, PIECE)
        for a in range(0, w, PIECE)
    ]
    # The rays' trees are never freed, so no process traces twice.
    with multiprocessing.Pool(jobs, maxtasksperchild=1) as pool:
        done = pool.imap(trace, [(x + a, z + b, pw, pd, step) for a, b, pw, pd in pieces])
        for (a, b, pw, pd), found in zip(pieces, done):
            s = np.s_[round(b / step) : round((b + pd) / step), round(a / step) : round((a + pw) / step)]
            share[s], ground[s] = found
    picture = Image.fromarray((share * 255).round().astype('u1')).filter(ImageFilter.GaussianBlur(0.8))
    lay(np.asarray(picture), place['put'], place['turned'])
    low = ground[COARSE // 2 :: COARSE, COARSE // 2 :: COARSE]
    lay(np.clip((low - plan['low']) / plan['rise'], 0, 255).round().astype('u1'), place['ground'], place['turned'])
    print(place['name'], share.shape, 'mean', round(float((share**2).mean()), 3), 'height', ground.min(), ground.max(), flush=True)
    Image.fromarray(sheet).save(at, quality=88, method=6)
print(os.path.getsize(at), 'bytes')
