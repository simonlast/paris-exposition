"""Light of photographs, one dot for each dot of the picture, for the page to lay on its bare paint.

    node tools/fair.mjs                                       the fair, once
    node tools/light/plate/draw.mjs <folder> <id> …           what the page sees from each place
    python3 tools/light/tracer/photo.py <folder> <id> …       writes public/light/plates
        [--rays=96] [--out=<folder>] [--raw], or --drawn for all in the folder,
        with --again only those of tools/light/plate/again.txt, with --slice=0/4 a quarter
        [--mend=<folder>]  only the dots that it first left inside a wall

Rays start from what the page draws, at the place and with the facing it has there. What a leaf, a wall
or a pane does with light is told in finish.py, and Open Image Denoise takes the last grain out.
"""
import json
import os
import subprocess
import sys
import time

import cv2
import drjit as dr
import mitsuba as mi
import numpy as np
from PIL import Image

mi.set_variant('llvm_ad_rgb')
import fair  # noqa: E402
import finish  # noqa: E402
import light  # noqa: E402
from sky import sky  # noqa: E402


def option(name, fallback):
    return next((a.split('=', 1)[1] for a in sys.argv if a.startswith(f'--{name}=')), fallback)


# A dot sees all of its small square: the light is asked at so many places in it.
SPREAD = 8


def camera(view, m, aside=(0, 0)):
    """Where the dots of the picture look, a metre ahead, `aside` of their middle by parts of a dot."""
    yaw, pitch, roll = np.radians(view['turn'])
    F = np.array([np.sin(yaw) * np.cos(pitch), np.sin(pitch), -np.cos(yaw) * np.cos(pitch)])
    R = np.array([np.cos(yaw), 0, np.sin(yaw)])
    U = np.cross(R, F)
    R, U = R * np.cos(roll) + U * np.sin(roll), U * np.cos(roll) - R * np.sin(roll)
    W, H, ray = m['w'], m['h'], m['ray']
    X = ray[0] * (np.arange(W) + 0.5 + aside[0]) / W + ray[2]
    Y = ray[1] * (1 - (np.arange(H) + 0.5 + aside[1]) / H) + ray[3]
    return F + X[None, :, None] * R + Y[:, None, None] * U, np.stack([R, U, -F])


class Drawn:
    """What the page drew: how far each dot is, how it faces, its bare paint, and what it lights itself."""

    def __init__(self, folder, ID, view):
        m = json.load(open(f'{folder}/{ID}.json'))
        self.W, self.H = W, H = m['w'], m['h']
        near, self.mark = np.fromfile(f'{folder}/{ID}.dots', 'f4').reshape(H, W, 2).transpose(2, 0, 1)
        turned = np.fromfile(f'{folder}/{ID}.turned', 'i1').reshape(H, W, 6).astype('f4') / 127
        look, frame = camera(view, m)
        self.look = lambda aside: camera(view, m, aside)[0]
        # Along an outline the page mixes a thing with the sky behind it, and a few dots then pass for
        # things that light themselves.
        ready = (self.mark == -2).astype('u1')
        _, which, sizes, _ = cv2.connectedComponentsWithStats(ready, connectivity=8)
        few = (ready > 0) & (sizes[which, cv2.CC_STAT_AREA] < 9)
        self.mark = np.where(few, -1, self.mark)
        self.long = np.linalg.norm(look, axis=-1)
        self.way = (look / self.long[..., None]).astype('f4')
        self.seen = near > 1 / 9000
        self.far = np.where(self.seen, self.long / np.maximum(near, 1e-7), 1e5).astype('f4')
        self.paint = turned[..., 3:]
        N = turned[..., :3]
        length = np.linalg.norm(N, axis=-1, keepdims=True)
        self.facing = np.where(np.abs(length - 1) < 0.2, N @ frame.astype('f4') / np.maximum(length, 0.1), 0)
        self.at = np.array(view['at'], 'f4')


def dots(page, at):
    """Where the light is asked: the place, the way it faces, and what shows of light on its back."""
    flat = lambda a: a.reshape(-1, a.shape[-1])
    way, far, seen = flat(page.way), page.far.ravel(), page.seen.ravel()
    si = at.solid.ray_intersect(mi.Ray3f(mi.Point3f(*map(float, page.at)), mi.Vector3f(way.T)))
    t = np.nan_to_num(np.array(si.t), posinf=1e5)
    same = np.abs(t - far) < 0.02 * far
    kind, _, _, paint = at.finish(si, si.is_valid())
    thin = np.isin(np.array(kind), (finish.LEAF, finish.CLOTH))
    # Green that only the page has there is a leaf of a finer plant.
    green = page.mark.ravel() >= 0
    leaf = seen & green & (~same | thin)
    cloth = seen & ~green & same & thin
    N, own = flat(page.facing).copy(), np.array(si.n).T
    told = (N**2).sum(1) > 0.5
    N[~told & same] = own[~told & same]
    lost = ~told & ~same
    N[lost] = -way[lost]
    # A grain or a leaf that turns away from the eye shows its other side, or lies in the wall.
    c = (N * way).sum(1)
    N[leaf | ~told] *= -np.sign(c + 1e-9)[leaf | ~told, None]
    # On a rim the page may turn a dot away from the face that is there, and then it lit it from within.
    toward = own * -np.sign((own * way).sum(1) + 1e-9)[:, None]
    into = same & ~leaf & ((N * toward).sum(1) < 0)
    N[into] = toward[into]
    solid_ = ~leaf & told
    N[solid_] -= way[solid_] * np.maximum(0, c[solid_] + 0.02)[:, None]
    N /= np.maximum(np.linalg.norm(N, axis=1), 1e-6)[:, None]
    through = leaf[:, None] * np.float32(finish.LEAVES) + (cloth * np.array(finish.cloth(paint)))[:, None]
    # The start is the page's own place or where the eye meets the export, whichever comes first: there
    # it lies in the open. Depth from the page is centimetres off on the thin sides of frames and steps,
    # so it lay in the wall, and lifting it out along its normal could push it into the next step.
    met = same & ~leaf & (np.abs(far - t) < 0.06 + 0.004 * far)
    met = met * (1 + (np.abs(far - t) < 0.002))
    # A little towards the eye there is always room, even in the joint between two frames.
    return page.at + way * np.where(met > 0, np.minimum(t - 0.004, far), far)[:, None], N, through, leaf, met


def toward_eye(si, way):
    n = np.array(si.n).T
    return n * -np.sign((n * way).sum(1) + 1e-9)[:, None]


def beside(page, at, P, N, leaf, met, k):
    """Another place in the square of each dot. Slates, joints and mouldings are thinner than a dot, and
    from its middle alone a dot has all or nothing of their shade, which draws them as rows of black dashes."""
    way = page.look(((k + 0.5) / SPREAD - 0.5, (k * 0.618034 + 0.25) % 1 - 0.5)).reshape(-1, 3)
    way = (way / np.linalg.norm(way, axis=1)[:, None]).astype('f4')
    eye = mi.Point3f(*map(float, page.at))
    if not hasattr(page, 'face'):
        page.face = toward_eye(at.solid.ray_intersect(mi.Ray3f(eye, mi.Vector3f(page.way.reshape(-1, 3).T))), page.way.reshape(-1, 3))
    si = at.solid.ray_intersect(mi.Ray3f(eye, mi.Vector3f(way.T)))
    t, far = np.nan_to_num(np.array(si.t), posinf=1e5), page.far.ravel()
    here = (met > 0) & ~leaf & (np.abs(t - far) < 0.06 + 0.004 * far)
    now = toward_eye(si, way)
    # On another face than in the middle, the page's own idea of that face comes from a dot beside this one.
    # If none has it, it is thinner than a dot, and the shape has to do.
    fits, turned = (page.face * now).sum(1), N.copy()
    plain = fits < 0.9
    turned[plain] = now[plain]
    fits[plain] = 0.9
    shape = (page.H, page.W, 3)
    face, own = page.face.reshape(shape), N.reshape(shape)
    for y, x in ((0, 1), (0, -1), (1, 0), (-1, 0), (1, 1), (-1, -1), (1, -1), (-1, 1)):
        other, theirs = (np.roll(a, (y, x), (0, 1)).reshape(-1, 3) for a in (face, own))
        fit = (other * now).sum(1)
        better = plain & (fit > fits)
        turned[better], fits[better] = theirs[better], fit[better]
    return (
        np.where(here[:, None], page.at + way * (t - 0.004)[:, None], P).astype('f4'),
        np.where(here[:, None], turned, N).astype('f4'),
        np.where(here, 1, met),
    )


def filled(a, has):
    """Dots without light take that of the nearest one that has some, or cleaning would draw black over an edge."""
    if has.all() or not has.any():
        return a
    _, near = cv2.distanceTransformWithLabels((~has).astype('u1'), cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL)
    first = np.zeros(near.max() + 1, 'i8')
    first[near[has]] = np.flatnonzero(has)
    return a.reshape(-1, a.shape[-1])[first[near]]


def denoise(light_, paint, N):
    import pyoidn

    return pyoidn.denoise(
        np.ascontiguousarray(light_, 'f4'), albedo=np.ascontiguousarray(paint, 'f4'),
        normal=np.ascontiguousarray(N, 'f4'), hdr=True, clean_aux=True,
    )


def save(out, ID, page, sky_, sun_):
    grain = np.random.default_rng(1).random((page.H, page.W, 1))
    for part, a in (('sky', sky_), ('sun', sun_)):
        code = np.clip((np.log2(np.maximum(a, 1 / 256)) + 8) / 9 * 255 + grain, 0, 255).astype('u1')
        Image.fromarray(code).save(f'{out}/{ID}-{part}.webp', quality=92, method=5)
    ready = np.where(page.mark == -2, 255, 0).astype('u1')
    code = np.clip(np.log2(np.clip(page.far, 0.25, 16000) / 0.25) / 16 * 255 + 0.5, 0, 255).astype('u1')
    Image.fromarray(np.stack([ready, code, code], -1)).save(f'{out}/{ID}-depth.webp', lossless=True, method=5)


def told(folder, ID):
    """The light of an earlier trace: sky and sun."""
    read = lambda k: np.asarray(Image.open(f'{folder}/{ID}-{k}.webp').convert('RGB')).astype('f4')
    return [2 ** (read(k) / 255 * 9 - 8) for k in ('sky', 'sun')]


def misplaced(page, at, P, N, leaf, met):
    """Dots that this tracer first left inside a wall, and those beside them, which cleaning darkened."""
    far, told_ = page.far.ravel(), (page.facing.reshape(-1, 3) ** 2).sum(1) > 0.5
    t = np.linalg.norm(P - page.at, axis=1)
    met = met > 0
    before = met & (t < far - 1e-4)
    # Farther apart than 6 cm they had started at the page's own place, behind the traced shape.
    behind = before & (far - t >= 0.064)
    was = page.at + page.way.reshape(-1, 3) * np.where(told_ & before, t + 0.004, far)[:, None]
    was = mi.Point3f(was.T.astype('f4'))
    now = light.at_surface(at, was, mi.Normal3f(N.T.astype('f4')), mi.Bool(~leaf))
    wrong = met & ((np.array(dr.norm(now - was)) > 0.002) | (~told_ & before) | behind)
    return cv2.dilate(wrong.reshape(page.H, page.W).astype('u1'), np.ones((3, 3), 'u1')).ravel() > 0


def trace(folder, ID, view, rays, out):
    start = time.time()
    page = Drawn(folder, ID, view)
    solid, panes, store = fair.load(view['at'])
    at = light.Place(solid, panes, store, sky(view['sun'], view['cloud']), view['sun'], np.radians(0.27 + 8 * view['cloud'] ** 6))
    P, N, through, leaf, met = dots(page, at)
    ask = page.seen.ravel() & (page.mark.ravel() != -2)
    before = option('mend', '')
    if before and not os.path.exists(f'{before}/{ID}-sky.webp'):
        return print(ID, 'has no light to mend', flush=True)
    if before:
        had = told(before, ID)
        ask &= misplaced(page, at, P, N, leaf, met)
        if not ask.any():
            return save(out, ID, page, *had)
    opened = time.time() - start
    got, faced = None, np.zeros_like(N)
    for k in range(SPREAD):
        p, n, lies = beside(page, at, P, N, leaf, met, k)
        some = light.gather(at, p[ask], n[ask], through[ask], rays // SPREAD, seed=k, placed=lies[ask])
        got = [a / SPREAD for a in some] if got is None else [a + b / SPREAD for a, b in zip(got, some)]
        faced += n / SPREAD
    N = faced
    whole, has = [], ask.reshape(page.H, page.W)
    if before:
        # Around what is new the old light stays, so that cleaning has its neighbours.
        full = [had[0].reshape(-1, 3).copy(), had[1].reshape(-1, 3).copy()]
        full[0][ask], full[1][ask] = got[0], got[1] + got[2]
        N = N.reshape(page.H, page.W, 3)
        clean = [np.maximum(0, denoise(filled(a.reshape(page.H, page.W, 3), page.seen & (page.mark != -2)), page.paint, N)) for a in full]
        fresh = ask.reshape(page.H, page.W)[..., None]
        save(out, ID, page, *(np.where(fresh, a, b) for a, b in zip(clean, had)))
        print(ID, f'open {opened:.0f} s, {ask.mean() * 100:.1f} % mended in {time.time() - start - opened:.0f} s', flush=True)
        return
    for a in got:
        b = np.zeros((len(P), *a.shape[1:]), 'f4')
        b[ask] = a
        whole.append(b.reshape(page.H, page.W, -1))
    N = N.reshape(page.H, page.W, 3)
    if '--raw' in sys.argv:
        np.savez(f'{out}/{ID}-raw.npz', sky=whole[0], own=whole[1], thrown=whole[2], stray=np.concatenate(whole[3:], -1), N=N, paint=page.paint, leaf=leaf.reshape(page.H, page.W))
    # The sun's own light has sharp edges, so it is cleaned apart from what is thrown back.
    clean = [np.maximum(0, denoise(filled(a, has), page.paint, N)) for a in whole[:3]]
    save(out, ID, page, clean[0], clean[1] + clean[2])
    if '--apart' in sys.argv:
        # Every dot's light in full, to measure another store against it. `ready` dots light themselves.
        np.savez_compressed(f'{out}/{ID}-light.npz', far=page.far, ready=page.mark == -2, leaf=leaf.reshape(page.H, page.W),
                            **dict(zip(('sky', 'sun', 'back'), (a.astype('f2') for a in clean))))
    print(ID, f'open {opened:.0f} s, {rays} rays in {time.time() - start - opened:.0f} s', flush=True)


if __name__ == '__main__':
    folder, *ids = [a for a in sys.argv[1:] if not a.startswith('--')]
    if '--drawn' in sys.argv:
        ids = sorted(f[:-5] for f in os.listdir(folder) if f.endswith('.dots'))
        if '--again' in sys.argv:
            named = open('tools/light/plate/again.txt').read().split()
            ids = [i for i in ids if i in named]
        # Some of many, shared out so that each machine gets easy and hard ones.
        k, n = map(int, option('slice', '0/1').split('/'))
        ids = ids[k::n]
    out, lost = option('out', 'public/light/plates'), []
    os.makedirs(out, exist_ok=True)
    # A view of the walk brings its camera and sun along.
    own = {i: json.load(open(f'{folder}/{i}.json')).get('view') for i in ids}
    views = json.loads(subprocess.check_output(['node', 'tools/light/plate/views.mjs', *(i for i in ids if not own[i])]))
    views.update({i: v for i, v in own.items() if v})
    for ID in ids:
        # One photograph that fails must not cost the others of a long run.
        try:
            trace(folder, ID, views[ID], int(option('rays', 96)), out)
        except Exception as e:
            print(ID, 'failed:', repr(e), flush=True)
            lost.append(ID)
    if out == 'public/light/plates':
        subprocess.run([sys.executable, 'tools/light/plate/known.py'], check=True)
    if lost:
        sys.exit('Without light: ' + ' '.join(lost))
