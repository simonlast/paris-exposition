"""Trace the light of photographs, one dot for each dot of the picture, for the page to lay on its bare paint.

    node tools/bounce.mjs                                   the shapes of the whole fair, once
    node tools/light/plate/draw.mjs .test/plates <id> …     what the page sees from each place
    python3 tools/light/plate/trace.py .test/plates <id> …  writes public/light/plates

Each ray starts from the dot that the page draws, so light and picture fit to the edge. Sky and
sun stay apart, each with up to four reflections, so the look can change without a new trace.
"""
import gc, json, multiprocessing as mp, os, subprocess, sys, tempfile, time
from concurrent.futures import ProcessPoolExecutor

import cv2
import numpy as np
from PIL import Image

sys.path.insert(0, 'tools')
import embreeMesh

folder, ids = sys.argv[1], [a for a in sys.argv[2:] if not a.startswith('--')]
if '--drawn' in sys.argv:
    ids = sorted(f[:-5] for f in os.listdir(folder) if f.endswith('.dots'))
RAYS = int(next((a[7:] for a in sys.argv if a.startswith('--rays=')), 32))
OUT = 'public/light/plates/'
views = json.loads(subprocess.check_output(['node', 'tools/light/plate/views.mjs', *ids]))
corners = np.memmap('.test/bounce/positions.bin', 'f4', 'r').reshape(-1, 3, 3)
colours = np.memmap('.test/bounce/colours.bin', 'u1', 'r').reshape(-1, 3)
leaves = np.memmap('.test/bounce/leaves.bin', 'u1', 'r')
# What passes through a leaf and through leaded glass, against what they throw back.
PASS = np.array([[0, 0, 0], [1.1, 1.3, 0.6], [1, 1, 1], [0, 0, 0]], 'f4')
# The export holds each leaf as its whole card, about twice the leaf area of a real crown.
LEAF = 0.78
LAMP = 3
# A lamp is as bright as the page draws it. This is the page's brightness in the unit of src/look.ts.
DRAWN = 0.66 / 0.8


def near(view, frame):
    """Triangles that can matter: all round the place, and far off only what stands in the picture."""
    eye = np.array(view['at'], 'f4')
    F, R, U = frame
    keep = []
    for at in range(0, len(corners), 1 << 23):
        c = np.asarray(corners[at:at + (1 << 23), 0]) - eye
        away = np.hypot(c[:, 0], c[:, 2])
        ahead = c @ F.astype('f4')
        keep.append(at + np.flatnonzero((away < 120) | ((away < 1500) & (np.abs(c @ R.astype('f4')) < ahead * 0.9 + 20))))
    return np.concatenate(keep)


def gather(k):
    """Their corners in a file, which the machine can drop from memory, with the leaves made smaller."""
    held = tempfile.TemporaryFile(dir=folder)
    out = np.memmap(held, 'f4', 'w+', shape=(len(k), 3, 3))
    for at in range(0, len(k), 1 << 22):
        some = k[at:at + (1 << 22)]
        t, kind = corners[some], leaves[some]
        thin = (kind == 1) | (kind == 2)
        middle = t[thin].mean(1, keepdims=True)
        t[thin] = middle + (t[thin] - middle) * LEAF
        out[at:at + len(some)] = t
    out.flush()
    return out


def frame_of(view):
    yaw, pitch, roll = np.radians(view['turn'])
    F = np.array([np.sin(yaw) * np.cos(pitch), np.sin(pitch), -np.cos(yaw) * np.cos(pitch)])
    R = np.array([np.cos(yaw), 0, np.sin(yaw)])
    U = np.cross(R, F)
    return F, R * np.cos(roll) + U * np.sin(roll), U * np.cos(roll) - R * np.sin(roll)


def normals(p, d):
    t = tris[p]
    n = np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0])
    n /= np.maximum(1e-12, np.linalg.norm(n, axis=1))[:, None]
    n[(n * d).sum(1) > 0] *= -1
    return n


def sunlight(out, who, P, n, w, rng):
    s = SUN
    u = np.cross(s, [0, 1, 0])
    u /= np.linalg.norm(u)
    v = np.cross(s, u)
    # Bright in the middle and fading outwards, wider under cloud.
    q = DISC * np.sqrt(-np.log(1 - rng.random(len(P)) * 0.98)) * 0.8
    f = 2 * np.pi * rng.random(len(P))
    d = s + np.tan(q)[:, None] * (np.cos(f)[:, None] * u + np.sin(f)[:, None] * v)
    d = (d / np.linalg.norm(d, axis=1)[:, None]).astype('f4')
    c = (n * d).sum(1)
    g = np.flatnonzero((c > 0) & (d[:, 1] > 0))
    if len(g):
        g = g[scene.run(P[g].astype('f4'), d[g], query='OCCLUDED') < 0]
        np.add.at(out, (who[g], 1), w[g] * c[g, None])


def rows(job):
    top, end = job
    rng = np.random.default_rng(top)
    ys, xs = (a.ravel() for a in np.meshgrid(np.arange(top, end), np.arange(W), indexing='ij'))
    X = ray[0] * (xs + 0.5) / W + ray[2]
    Y = ray[1] * (1 - (ys + 0.5) / H) + ray[3]
    d = F + X[:, None] * R + Y[:, None] * U
    L = np.linalg.norm(d, axis=1)
    d = (d / L[:, None]).astype('f4')
    flat, leafy = dots[top:end, :, 0].ravel(), dots[top:end, :, 1].ravel() >= 0
    seen = flat > 1 / 9000
    far = np.where(seen, L / np.maximum(flat, 1e-7), 1e5)
    # Start just before the drawn point, so no leaf of the export gets in the way.
    back = np.where(seen, far * 0.985 - 0.02, 0)
    h = scene.run((eye + d * back[:, None]).astype('f4'), d, output=1)
    p = h['primID'].astype('i8')
    hit = p >= 0
    dist = np.where(hit, h['tfar'] + back, 1e5)
    # Leaves, and what the export lacks, gather light from all round.
    # Green paint alone is no leaf: a green grain of gravel would lie half in the ground.
    leafy &= hit & (leaf[np.maximum(p, 0)] == 1)
    n0 = np.zeros_like(d)
    on = np.flatnonzero(hit & seen)
    n0[on] = normals(p[on], d[on])
    # Paving a finger lower than drawn is far off along a flat view, yet the same paving.
    off = np.abs(far - dist)
    ball = seen & (leafy | ((off > 0.02 * far) & (off * np.abs((n0 * d).sum(1)) > 0.08)) | ~hit)
    n0[ball] = 0
    cloth = hit & ~ball & np.isin(leaf[np.maximum(p, 0)], (1, 2))
    dist = np.where(ball, far, dist)
    out = np.zeros((len(d), 2, 3), 'f4')
    pos = (eye + d * dist[:, None] + n0 * 0.01).astype('f4')
    ok = np.flatnonzero(seen & (dist < 9e4))
    for _ in range(0, RAYS, 16):
        who = np.repeat(ok, 16)
        P, n, w = pos[who], n0[who].copy(), np.ones((len(who), 3), 'f4')
        # Cloth and ground glass also show the light that falls on their back.
        sheer = np.flatnonzero(cloth[who])
        back = sheer[rng.random(len(sheer)) < 0.5]
        w[sheer] *= 2
        n[back] *= -1
        P[back] += n[back] * 0.03
        sunlight(out, who, P, n, w, rng)
        rnd = ball[who]
        for step in range(5):
            z = 1 - 2 * rng.random(len(who))
            a = 2 * np.pi * rng.random(len(who))
            q = np.sqrt(np.maximum(0, 1 - z * z))
            e = n + np.stack([q * np.cos(a), q * np.sin(a), z], 1)
            e = (e / np.maximum(1e-6, np.linalg.norm(e, axis=1))[:, None]).astype('f4')
            if step == 0 and rnd.any():
                P[rnd] += e[rnd] * (0.05 + 0.15 * rng.random(rnd.sum()))[:, None]
                # A leaf turns any way, so it takes the sun as a ball does.
                sunlight(out, who[rnd], P[rnd], np.broadcast_to(SUN.astype('f4') * 0.5, (rnd.sum(), 3)), w[rnd], rng)
            h = scene.run(P.astype('f4'), e, output=1)
            q = h['primID'].astype('i8')
            free = q < 0
            up = np.flatnonzero(free & (e[:, 1] > 0))
            np.add.at(out, (who[up], 0), w[up])
            on = np.flatnonzero(~free)
            if not len(on) or step == 4:
                break
            q = q[on]
            n = normals(q, e[on])
            c, kind = paint[q].astype('f4') / 255, leaf[q]
            thin = (kind == 1) | (kind == 2)
            past = thin & (rng.random(len(on)) < 0.5)
            c[thin] *= 2
            c[past] *= PASS[kind[past]]
            n[past] *= -1
            burns = kind == LAMP
            np.add.at(out, (who[on[burns]], 0), w[on[burns]] * c[burns] * DRAWN)
            c[burns] = 0
            P = P[on] + e[on] * h['tfar'][on, None] + n * 0.01
            w = w[on] * np.minimum(c, 1.4)
            who = who[on]
            if step < 2:
                sunlight(out, who, P, n, w, rng)
    return job, out / RAYS, n0


def clean(E, N, far, facing, ball, passes, s):
    """Take the grain out: a mean over neighbours on the same surface, wider and wider."""
    deep, k = np.log(np.maximum(far, 0.1)), [1 / 16, 1 / 4, 3 / 8, 1 / 4, 1 / 16]

    def mean(E, step, like):
        out, all_ = np.zeros_like(E), np.zeros((*far.shape, 1), 'f4')
        for i in range(-2, 3):
            for j in range(-2, 3):
                r = lambda a: np.roll(a, (i * step, j * step), (0, 1))
                gap = np.abs(r(deep) - deep)
                level = np.clip((r(N) * N).sum(-1), 0, 1) ** 32 * np.exp(-gap * facing / (0.012 * step))
                w = k[i + 2] * k[j + 2] * np.where(ball, r(ball) * np.exp(-gap / 0.02), ~r(ball) * level)
                if like is not None:
                    w = w * np.exp(-np.abs(r(like) - like).sum(-1) / (s * (like.sum(-1) + 0.06)))
                w = w[..., None].astype('f4')
                out += r(E) * w
                all_ += w
        return out / np.maximum(all_, 1e-6)

    # What counts as alike is asked of a first mean, or a dot that no ray lit takes no
    # neighbour in and stays as a black grain.
    like = mean(E, 1, None)
    for turn in range(passes):
        E = mean(E, 1 << turn, like)
        like = E
        s *= 0.8
    return E


def crown(far, leafy):
    """Light lost on the way into a crown, by how far a leaf lies behind the leaves round it."""
    D = np.minimum(far, 3000).astype('f4')
    s = max(3, int(D.shape[1] * 0.011) | 1)
    front = cv2.erode(cv2.medianBlur(D, 3), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (s, s)))
    f = np.exp(-np.clip(D - cv2.blur(front, (s, s)), 0, 8) / 0.7)
    f = np.maximum(f, 1e-4) ** (1 / np.clip(D / 18, 1, 8))
    return np.where(leafy, (INNER + (1 - INNER) * f) / 0.72, 1)


def shading(own, leafy):
    """How each leaf stands to the light, from the page's own picture, against the leaves round it."""
    d, L = np.clip(own, 0, 6) * leafy, leafy.astype('f4')
    s = d.shape[1] * 0.012
    mean = cv2.GaussianBlur(d.astype('f4'), (0, 0), s) / np.maximum(cv2.GaussianBlur(L, (0, 0), s), 0.05)
    return np.where(leafy, np.clip(d / np.maximum(mean, 0.02), 0.15, 2.4) ** 0.8, 1)


INNER = 0.19
os.makedirs(OUT, exist_ok=True)
def trace(ID):
    global W, H, ray, dots, F, R, U, eye, SUN, DISC, tris, paint, leaf, scene
    start, view = time.time(), views[ID]
    m = json.load(open(f'{folder}/{ID}.json'))
    W, H, ray = m['w'], m['h'], m['ray']
    dots = np.fromfile(f'{folder}/{ID}.dots', 'f4').reshape(H, W, 2)
    F, R, U = frame_of(view)
    eye, SUN = np.array(view['at']), np.array(view['sun'])
    DISC = np.radians(0.3 + 8 * view['cloud'] ** 6)
    k = near(view, (F, R, U))
    # The last picture's shapes go first, or two sets have to fit in memory.
    tris = scene = None
    embreeMesh.kept.clear()
    gc.collect()
    tris, paint, leaf = gather(k), colours[k], leaves[k]
    many = len(k)
    del k
    scene = embreeMesh.open_scene(tris, compact=100e6)
    # The first ray builds the tree. Built after the fork, every worker would hold one of its own.
    scene.run(np.zeros((1, 3), 'f4'), np.array([[0, 1, 0]], 'f4'))
    T, N = np.zeros((H, W, 2, 3), 'f4'), np.zeros((H, W, 3), 'f4')
    jobs = [(y, min(H, y + 4)) for y in range(0, H, 4)]
    # A pool of this kind says so when the machine stops a worker, instead of waiting for ever.
    with ProcessPoolExecutor(os.cpu_count(), mp_context=mp.get_context('fork')) as pool:
        for (a, b), light, n in pool.map(rows, jobs):
            T[a:b], N[a:b] = light.reshape(b - a, W, 2, 3), n.reshape(b - a, W, 3)
    X = ray[0] * (np.arange(W) + 0.5) / W + ray[2]
    Y = ray[1] * (1 - (np.arange(H) + 0.5) / H) + ray[3]
    seen = dots[..., 0] > 1 / 9000
    far = np.where(seen, np.sqrt(1 + X[None] ** 2 + Y[:, None] ** 2) / np.maximum(dots[..., 0], 1e-7), 1e5)
    ball = seen & (np.abs(N).sum(-1) < 0.1)
    leafy = (dots[..., 1] >= 0) & ball
    own = (crown(far, leafy) * shading(dots[..., 1], leafy))[..., None]
    # Ground seen along its length grows far within a few dots, and is one surface all the same.
    look = F + X[None, :, None] * R + Y[:, None, None] * U
    facing = np.clip(np.abs((look * N).sum(-1)) / np.linalg.norm(look, axis=-1), 0.03, 1).astype('f4')
    grain = np.random.default_rng(1).random((H, W, 1))
    if '--raw' in sys.argv:
        np.savez(f'{folder}/{ID}-raw.npz', T=T, N=N, far=far, ball=ball, own=own)
    for part, light, smooth in ('sky', T[:, :, 0], (4, 0.35)), ('sun', T[:, :, 1], (2, 0.25)):
        light = np.where(ball[..., None], clean(light, N, far, facing, ball, 1, 0.8), clean(light, N, far, facing, ball, *smooth))
        code = np.clip((np.log2(np.maximum(light * own, 1 / 256)) + 8) / 9 * 255 + grain, 0, 255).astype('u1')
        Image.fromarray(code).save(f'{OUT}{ID}-{part}.webp', quality=88, method=5)
    code = np.clip(np.log2(np.clip(far, 0.25, 16000) / 0.25) / 16 * 255 + 0.5, 0, 255).astype('u1')
    Image.fromarray(np.stack([np.where(dots[..., 1] == -2, 255, 0).astype('u1'), code, code], -1)).save(f'{OUT}{ID}-depth.webp', lossless=True, method=5)
    size = [os.path.getsize(f'{OUT}{ID}-{p}.webp') // 1024 for p in ('sky', 'sun', 'depth')]
    print(ID, many, 'triangles,', round(time.time() - start), 's, KB:', *size, flush=True)


lost = []
for ID in ids:
    try:
        trace(ID)
    except Exception as e:
        # One photograph that fails must not cost the others of a long run.
        print(ID, 'failed:', repr(e), flush=True)
        lost.append(ID)
subprocess.run([sys.executable, 'tools/light/plate/known.py'], check=True)
if lost:
    sys.exit('Without light: ' + ' '.join(lost))
