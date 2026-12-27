"""Trace the light of photographs, one dot for each dot of the picture, for the page to lay on its bare paint.

    node tools/bounce.mjs                                   the shapes of the whole fair, once
    node tools/light/plate/draw.mjs .test/plates <id> …     what the page sees from each place
    python3 tools/light/plate/trace.py .test/plates <id> …  writes public/light/plates

Each ray starts from the dot that the page draws and the way that dot faces there, so light and
picture fit to the edge, and folds that only the page has are modelled by the light. Sky and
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
# 1 is a leaf or cloth, 2 leaded glass, 3 a lamp, 4 a house of the city, which is as solid as 0.
# What passes through a leaf and through leaded glass, against what they throw back.
PASS = np.array([[0, 0, 0], [1.1, 1.3, 0.6], [1, 1, 1], [0, 0, 0]], 'f4')
# The export holds each leaf as its whole card, somewhat larger than the leaf.
LEAF = 0.78
# Our crowns carry twice the leaves of a real tree, and in A46147S and A46201 the ground of the
# groves shows clearly. So the light meets six leaves in ten of a tree, or with their size four.
LEAVES = 0.65
LAMP = 3
# A lamp is as bright as the page draws it. This is the page's brightness in the unit of src/light/look.ts.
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
    keep = np.concatenate(keep)
    # The triangles of a leaf share their first corner. Its place decides, so all of a leaf stays or goes.
    first = corners[keep, 0]
    high = np.flatnonzero((leaves[keep] == 1) & (first[:, 1] > 2.5))
    spot = np.round(first[high] * 1000).astype('i8') @ np.array([73856093, 19349663, 83492791])
    stays = np.ones(len(keep), bool)
    stays[high] = (spot.astype('u8') * np.uint64(11400714819323198485) >> np.uint64(40)) / 2**24 < LEAVES
    return keep[stays]


# The export holds beds and hedges as the coarse copies that the page draws from afar.
owners = json.load(open('.test/bounce/scene.json'))['owners']
starts, coarse = np.array([o[0] for o in owners]), np.array([o[1].endswith(' · far') for o in owners])


def shown_through(k, far, frame):
    """Without the coarse leaves that stand where the picture sees something further off.

    The page draws the fine plant there, and its leaves come from the picture itself. A coarse one
    a hand above the rim of a basin threw a shade of five triangles on it (A45406S)."""
    F, R, U = frame
    some = np.flatnonzero(coarse[np.searchsorted(starts, k, 'right') - 1])
    t = corners[k[some]]
    gone = np.zeros(len(some), bool)
    for P in (t.mean(1), t[:, 0], t[:, 1], t[:, 2]):
        d = P - eye
        ahead = np.maximum(d @ F, 1e-3)
        x = ((d @ R / ahead - ray[2]) / ray[0] * W).astype(int)
        y = ((1 - (d @ U / ahead - ray[3]) / ray[1]) * H).astype(int)
        there = (d @ F > 0.1) & (x >= 0) & (x < W) & (y >= 0) & (y < H)
        away = np.linalg.norm(d, axis=1)
        gone |= there & (away < 40) & (far[np.clip(y, 0, H - 1), np.clip(x, 0, W - 1)] > away * 1.005 + 0.02)
    return np.delete(k, some[gone])


def gather(k, more):
    """Their corners in a file, which the machine can drop from memory, with the leaves made smaller."""
    held = tempfile.TemporaryFile(dir=folder)
    out = np.memmap(held, 'f4', 'w+', shape=(len(k) + len(more), 3, 3))
    for at in range(0, len(k), 1 << 22):
        some = k[at:at + (1 << 22)]
        t, kind = corners[some], leaves[some]
        thin = (kind == 1) | (kind == 2)
        # The first corner is where the triangles of a leaf meet, so each becomes a leaflet from there
        # and the shade of a single leaf looks like one (A45406S).
        middle = t[thin][:, 1:].mean(1, keepdims=True)
        t[thin, 1:] = middle + (t[thin, 1:] - middle) * LEAF**2
        out[at:at + len(some)] = t
    out[len(k):] = more
    out.flush()
    return out


def drawn(far, look, use, shown):
    """What the picture shows as a mesh, so a fold shades the fold beside it."""
    P = (eye + look / np.linalg.norm(look, axis=-1, keepdims=True) * far[..., None]).astype('f4')
    four = np.stack([far[:-1, :-1], far[:-1, 1:], far[1:, :-1], far[1:, 1:]])
    ok = use[:-1, :-1] & use[:-1, 1:] & use[1:, :-1] & use[1:, 1:] & (np.ptp(four, 0) < 0.12) & (four[0] < 60)
    a, b, c, d = P[:-1, :-1][ok], P[:-1, 1:][ok], P[1:, :-1][ok], P[1:, 1:][ok]
    own = (np.clip(shown[:-1, :-1][ok], 0, 1) * 255).astype('u1')
    return np.concatenate([np.stack([a, c, b], 1), np.stack([b, c, d], 1)]), np.concatenate([own, own])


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


# Under old leaded glass: every small pane lies a little askew, so the sun arrives spread and
# weaker, without the sharp net of the bars (A45684S).
ROOFS = [r for r in json.load(open('src/baked/bounceGrid.json'))['rooms'] if 'lantern' in r]
ASKEW = np.radians(4)


def under(P):
    """How much of the sun old glass overhead lets through, or nothing where there is none."""
    part = np.zeros(len(P))
    for r in ROOFS:
        turn, (x, y, z) = np.radians(r['turn']), (P - np.array(r['at'])).T
        a, b = x * np.cos(turn) - z * np.sin(turn), x * np.sin(turn) + z * np.cos(turn)
        part[(np.abs(a) < r['size'][0] / 2) & (np.abs(b) < r['size'][2] / 2) & (y > -0.2) & (y < r['size'][1])] = r['lantern']['through']
    return part


def sunlight(out, who, P, n, w, rng):
    s = SUN
    u = np.cross(s, [0, 1, 0])
    u /= np.linalg.norm(u)
    v = np.cross(s, u)
    # Bright in the middle and fading outwards, wider under cloud.
    glass = under(P)
    q = np.where(glass, np.hypot(DISC, ASKEW), DISC) * np.sqrt(-np.log(1 - rng.random(len(P)) * 0.98)) * 0.8
    f = 2 * np.pi * rng.random(len(P))
    d = s + np.tan(q)[:, None] * (np.cos(f)[:, None] * u + np.sin(f)[:, None] * v)
    d = (d / np.linalg.norm(d, axis=1)[:, None]).astype('f4')
    c = (n * d).sum(1)
    g = np.flatnonzero((c > 0) & (d[:, 1] > 0))
    if len(g):
        g = g[scene.run(P[g].astype('f4'), d[g], query='OCCLUDED') < 0]
        np.add.at(out, (who[g], 1), w[g] * (c * np.where(glass, glass, 1))[g, None])


def rows(job):
    """The light of some lines of the picture, twice, so that the two tell how much of it is chance."""
    top, end, rays, seed = job
    rng = np.random.default_rng((seed, top))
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
    p, dist = h['primID'].astype('i8'), h['tfar'] + back
    # Behind the mesh of the picture lies the export, which knows what is cloth and what is leaf.
    again = np.flatnonzero(p >= first)
    if len(again):
        h = scene.run((eye + d[again] * (dist[again] + 0.002)[:, None]).astype('f4'), d[again], output=1)
        q = h['primID'].astype('i8')
        p[again] = np.where(q >= first, -1, q)
        dist[again] += 0.002 + h['tfar']
    hit = p >= 0
    dist = np.where(hit, dist, 1e5)
    # Leaves, and what the export lacks, gather light from all round.
    # Green paint alone is no leaf: a green grain of gravel would lie half in the ground.
    apart = ~hit | (np.abs(far - dist) > 0.02 * far)
    leafy &= apart | (leaf[np.maximum(p, 0)] == 1)
    n0 = np.zeros_like(d)
    on = np.flatnonzero(hit & seen)
    n0[on] = normals(p[on], d[on])
    # Blades of grass stand on the ground and take its light. As leaves they would gather half
    # of theirs from below it, and the lawn would be strewn with black.
    grass = leafy & hit & (leaf[np.maximum(p, 0)] == 0) & (n0[:, 1] > 0.8) & (np.abs((dist - far) * d[:, 1]) < 0.2)
    leafy &= ~grass
    # The export is coarser than the page. What is drawn counts: where it is and how it faces.
    own = turned[top:end].reshape(-1, 3)
    told = seen & ((own ** 2).sum(1) > 0.5)
    # A grain that turns away from the eye would look into the wall.
    away = np.maximum(0, (own * d).sum(1) + 0.02)
    own = own - d * away[:, None]
    told &= ~grass
    n0[told] = own[told] / np.linalg.norm(own[told], axis=1)[:, None]
    ball = seen & (leafy | (~told & ~grass & apart))
    n0[ball] = 0
    cloth = hit & ~ball & np.isin(leaf[np.maximum(p, 0)], (1, 2)) & ~apart
    # In front of the drawn surface lies at most a coarser one, which would shade it.
    dist = np.where(ball | apart | (dist > far), far, dist)
    both = np.zeros((2, len(d), 2, 3), 'f4')
    pos = (eye + d * dist[:, None] + n0 * 0.01).astype('f4')
    ok = np.flatnonzero(seen & (dist < 9e4))
    # Twice at most: once for all, and again for dots that lie buried.
    for last in (False, True):
        for turn in range(rays // 16):
            out = both[turn % 2]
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
        if last:
            break
        # A dot of the page can lie a little inside the coarser export and get no light at all.
        # If that surface, seen from behind, is near before it, the dot starts from its outside.
        lost = ok[(both[:, ok].sum((0, 2, 3)) < 1e-3 * rays) & ~ball[ok]]
        if not len(lost):
            break
        h = scene.run(pos[lost], n0[lost].astype('f4'), output=1)
        q = h['primID'].astype('i8')
        t = tris[np.maximum(q, 0)]
        way = np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0])
        behind = (way * n0[lost]).sum(1) > 0.7 * np.maximum(1e-12, np.linalg.norm(way, axis=1))
        out_of = (q >= 0) & (q < first) & (h['tfar'] < 0.5) & behind
        ok = lost[out_of]
        if not len(ok):
            break
        pos[ok] += n0[ok].astype('f4') * (h['tfar'][out_of, None] + 0.01)
        both[:, ok] = 0
    return job, both / (rays / 2), n0


def clean(E, chance, N, form, far, facing, ball, passes, s):
    """Take the grain out: a mean over neighbours on the same surface, wider and wider.

    `chance` is how far a dot strays by the luck of its rays. Neighbours that differ by no more
    than that are alike. In a room few rays find a window, and it is most of the light.

    `form` is what the way a dot faces does to its light. It is taken out first and put back
    after, so folds and the grain of plaster stay sharp.
    """
    E, chance = E / form, chance / form[..., 0]
    deep, k = np.log(np.maximum(far, 0.1)), [1 / 16, 1 / 4, 3 / 8, 1 / 4, 1 / 16]

    def mean(E, step, like):
        out, all_ = np.zeros_like(E), np.zeros((*far.shape, 1), 'f4')
        for i in range(-2, 3):
            for j in range(-2, 3):
                r = lambda a: np.roll(a, (i * step, j * step), (0, 1))
                gap = np.abs(r(deep) - deep)
                level = np.clip((r(N) * N).sum(-1), 0, 1) ** 12 * np.exp(-gap * facing / (0.012 * step))
                w = k[i + 2] * k[j + 2] * np.where(ball, r(ball) * np.exp(-gap / 0.02), ~r(ball) * level)
                if like is not None:
                    w = w * np.exp(-np.abs(r(like) - like).sum(-1) / (s * (like.sum(-1) + 0.06) + 3 * chance))
                # A dot sunk in a joint says little about the light beside it.
                w = (w[..., None] * r(form)).astype('f4')
                out += r(E) * w
                all_ += w
        return out / np.maximum(all_, 1e-6)

    # What counts as alike is asked of a first mean, or a dot that no ray lit takes no
    # neighbour in and stays as a black grain.
    like = mean(E, 1, None)
    chance = 0.27 * chance
    for turn in range(passes):
        E = mean(E, 1 << turn, like)
        like = E
        chance = 0.45 * chance
        s *= 0.8
    return E * form


def beside(far, at, like=0.012):
    """The dots round each dot, `at` apart, with whether they lie at its depth."""
    deep = np.log(np.maximum(far, 0.1))
    for i in (-at, 0, at):
        for j in (-at, 0, at):
            if i or j:
                near = np.abs(np.roll(deep, (i, j), (0, 1)) - deep) < like
                yield (lambda a, i=i, j=j: np.roll(a, (i, j), (0, 1))), near[..., None]


def mend(E, far, ball):
    """A dark joint one dot wide keeps two fifths of the light round it, as a lens would show it."""
    wide = E.copy()
    for r, near in beside(far, 1):
        wide = np.maximum(wide, np.where(near, r(E), 0))
    shut = wide.copy()
    for r, near in beside(far, 1):
        shut = np.minimum(shut, np.where(near, r(wide), np.inf))
    return np.where(ball[..., None], E, np.maximum(E, 0.4 * shut))


def seams(E, shown):
    """Hairs between slabs or walls, through which a dot sees the night below, take the light beside them."""
    alike = lambda a, b: np.abs(a - b).max(-1, keepdims=True) < 0.4 * np.maximum(a, b).max(-1, keepdims=True)
    for step in (1, 2):
        for way in ((1, 0), (0, 1), (1, 1), (1, -1)):
            i, j = way[0] * step, way[1] * step
            (a, p), (b, q) = ((np.roll(E, (y, x), (0, 1)), np.roll(shown, (y, x), (0, 1))) for y, x in ((i, j), (-i, -j)))
            dark = E.max(-1, keepdims=True) < 0.04 * np.minimum(a, b).max(-1, keepdims=True)
            E = np.where(dark & alike(shown, p) & alike(shown, q), (a + b) / 2, E)
    return E


def through(ready, dark, dim):
    """Dark scraps between dots drawn ready lit, such as a beam behind a pane that mirrors the sky."""
    count, names = cv2.connectedComponents(dark.astype('u1'), connectivity=8)
    rim = cv2.dilate(ready.astype('u1'), np.ones((3, 3), 'u1')) > 0
    size, met = np.bincount(names.ravel(), minlength=count), np.bincount(names[rim], minlength=count)
    scrap = (size < dark.size * 2e-4) & (met > 0.3 * size)
    scrap[0] = False
    ready = ready | scrap[names]
    return ready | (dim & (cv2.medianBlur(ready.astype('u1'), 3) > 0))


def cracks(near, shown):
    """Where two walls meet, a dot may see through the hair between them, in the walls' own paint.

    It would take the dark behind. It lies between its neighbours. `near` is one over the distance.
    """
    for axis in (0, 1):
        a, b = np.roll(near, 1, axis), np.roll(near, -1, axis)
        tint = (np.roll(shown, 1, axis) + np.roll(shown, -1, axis)) / 2
        same = np.abs(shown - tint).max(-1) < 0.3 * shown.max(-1)
        gap = (np.abs(a - b) < 0.02 * a) & (near < 0.95 * np.minimum(a, b)) & same & (shown.max(-1) > 0.05)
        near = np.where(gap, (a + b) / 2, near)
    return near


def rims(glass, dark):
    """Dots half dark glass and half the frame or curtain before it.

    The page shows what it drew in dark glass, so these alone would take the night of the room
    behind and stand as black strokes. Gives them, and those with nothing lit beside them.
    """
    three = np.ones((3, 3), 'u1')
    rim = ~glass & (cv2.dilate(glass.astype('u1'), three) > 0)
    lit = cv2.dilate((~glass & ~dark).astype('u1'), three) > 0
    return rim & lit, rim & dark & ~lit


def hollow(far, use, wide, facing):
    """How much of the sky the drawn folds round a dot leave it, from their depth alone.

    Dots are asked in pairs on either side, so a slanting wall counts as flat. `wide` is a dot in metres.
    On ground seen along its length a pebble moves the dot by a hand, so `facing` brings that to scale.
    Further off a stem or a wire no longer counts, or it would throw specks all round.
    """
    calm = cv2.medianBlur(np.minimum(far, 1e4).astype('f4'), 5)
    lost, ways = np.zeros_like(far, 'f4'), ((1, 0), (0, 1), (1, 1), (1, -1), (2, 1), (1, 2), (2, -1), (1, -2))
    for y, x in ways:
        steep = np.zeros_like(lost)
        for step in (1, 2, 3, 5, 8, 12):
            i, j = (round(a * step / np.hypot(y, x)) for a in (y, x))
            if not (i or j):
                continue
            deep = far if step < 3 else calm
            a, b = np.roll(deep, (i, j), (0, 1)), np.roll(deep, (-i, -j), (0, 1))
            both = use & np.roll(use, (i, j), (0, 1)) & np.roll(use, (-i, -j), (0, 1))
            both &= (np.abs(a - far) < 0.25) & (np.abs(b - far) < 0.25)
            steep = np.maximum(steep, np.where(both, (deep - (a + b) / 2) * facing, 0) / (wide * np.hypot(i, j)))
        lost += steep / np.sqrt(1 + steep * steep)
    return np.maximum(0.4, 1 - lost / len(ways))


def crown(far, leafy):
    """Light lost on the way into a crown, by how far a leaf lies behind the leaves round it."""
    D = np.minimum(far, 3000).astype('f4')
    s = max(3, int(D.shape[1] * 0.011) | 1)
    # A statue or a mast before the tree is no leaf, or a dark rim would run round it.
    front = cv2.erode(np.where(leafy, cv2.medianBlur(D, 3), 3000).astype('f4'), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (s, s)))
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
# The mean over neighbours washes folds out, which come back this strongly.
DENT = 1.5
os.makedirs(OUT, exist_ok=True)
def finish(ID, T, chance, N, far, look, seen):
    """From the light of single rays to the pictures the page reads."""
    ball = seen & (np.abs(N).sum(-1) < 0.1)
    leafy = (dots[..., 1] >= 0) & ball
    own = (crown(far, leafy) * shading(dots[..., 1], leafy))[..., None]
    # Ground seen along its length grows far within a few dots, and is one surface all the same.
    facing = np.clip(np.abs((look * N).sum(-1)) / np.linalg.norm(look, axis=-1), 0.03, 1).astype('f4')
    grain = np.random.default_rng(1).random((H, W, 1))
    if '--raw' in sys.argv:
        np.savez(f'{folder}/{ID}-raw.npz', T=T, N=N, far=far, ball=ball, own=own)
    most = np.where(seen & ~leafy, T.sum(2).max(-1), 9)
    ready = through(dots[..., 1] == -2, most < 0.03, most < 0.15)
    rim, lost = rims(ready | (seen & (shown.max(-1) < 0.03)), seen & (most < 0.15))
    ready |= lost
    flat = np.where(ball, 0, 1)[..., None]
    # Leaves throw their shade by themselves, a few dots round them included.
    green = cv2.dilate((leafy | (dots[..., 1] >= 0)).astype('u1'), np.ones((7, 7), 'u1')) > 0
    use = seen & ~ball & ~green & (far < 200)
    dent = hollow(far, use, far * ray[1] / H, facing)[..., None]
    up = (1 + flat * 0.6 * N[..., 1:2]) * dent**DENT
    sunny = 1 + flat * (np.maximum(0, N @ SUN.astype('f4'))[..., None] * 3 - 0.8)
    sunny *= dent ** (DENT / 2)
    # Light that came through a leaf is greener. The crowns of A46201 and A46147S are still
    # darker beside their ground than ours, and two fifths less brings them nearer.
    glow = np.where(leafy[..., None], 0.6 * (1 + PASS[1]) / 2, 1)
    for part, light, luck, form, smooth in (
        ('sky', T[:, :, 0], chance[..., 0], up, (4, 0.35)),
        ('sun', T[:, :, 1], chance[..., 1], sunny, (4 if dim else 3, 0.25)),
    ):
        crowns = clean(light, 0 * luck, N, form, far, facing, ball, 1, 0.8)
        light = np.where(ball[..., None], crowns, clean(light, luck, N, form, far, facing, ball, *smooth))
        light = seams(mend(light, far, ball), shown)
        light = np.where(rim[..., None], np.maximum(light, 0.6 * cv2.dilate(light, np.ones((3, 3), 'u1'))), light)
        code = np.clip((np.log2(np.maximum(light * own * glow, 1 / 256)) + 8) / 9 * 255 + grain, 0, 255).astype('u1')
        Image.fromarray(code).save(f'{OUT}{ID}-{part}.webp', quality=88, method=5)
    code = np.clip(np.log2(np.clip(far, 0.25, 16000) / 0.25) / 16 * 255 + 0.5, 0, 255).astype('u1')
    Image.fromarray(np.stack([np.where(ready, 255, 0).astype('u1'), code, code], -1)).save(f'{OUT}{ID}-depth.webp', lossless=True, method=5)


def trace(ID):
    global dim, W, H, ray, dots, turned, shown, first, F, R, U, eye, SUN, DISC, tris, paint, leaf, scene
    start, view = time.time(), views[ID]
    m = json.load(open(f'{folder}/{ID}.json'))
    W, H, ray = m['w'], m['h'], m['ray']
    dots = np.fromfile(f'{folder}/{ID}.dots', 'f4').reshape(H, W, 2)
    F, R, U = frame_of(view)
    turned = np.fromfile(f'{folder}/{ID}.turned', 'i1').reshape(H, W, 6).astype('f4') / 127
    turned, shown = turned[..., :3], turned[..., 3:]
    dots[..., 0] = cracks(dots[..., 0], shown)
    length = np.linalg.norm(turned, axis=-1, keepdims=True)
    turned = np.where(np.abs(length - 1) < 0.2, turned @ np.stack([R, U, -F]).astype('f4') / np.maximum(length, 0.1), 0)
    eye, SUN = np.array(view['at']), np.array(view['sun'])
    DISC = np.radians(0.3 + 8 * view['cloud'] ** 6)
    k = near(view, (F, R, U))
    # The last picture's shapes go first, or two sets have to fit in memory.
    tris = scene = None
    embreeMesh.kept.clear()
    gc.collect()
    X = ray[0] * (np.arange(W) + 0.5) / W + ray[2]
    Y = ray[1] * (1 - (np.arange(H) + 0.5) / H) + ray[3]
    look = F + X[None, :, None] * R + Y[:, None, None] * U
    seen = dots[..., 0] > 1 / 9000
    far = np.where(seen, np.linalg.norm(look, axis=-1) / np.maximum(dots[..., 0], 1e-7), 1e5)
    k = shown_through(k, far, (F, R, U))
    folds, tint = drawn(far, look, seen & (turned ** 2).any(-1) & (dots[..., 1] == -1), shown)
    first = len(k)
    tris = gather(k, folds)
    paint = np.concatenate([colours[k], tint])
    leaf = np.concatenate([leaves[k], np.zeros(len(folds), 'u1')])
    many = len(k)
    del k
    scene = embreeMesh.open_scene(tris, compact=100e6)
    # The first ray builds the tree. Built after the fork, every worker would hold one of its own.
    scene.run(np.zeros((1, 3), 'f4'), np.array([[0, 1, 0]], 'f4'))
    both, N = np.zeros((2, H, W, 2, 3), 'f4'), np.zeros((H, W, 3), 'f4')
    # A pool of this kind says so when the machine stops a worker, instead of waiting for ever.
    with ProcessPoolExecutor(os.cpu_count(), mp_context=mp.get_context('fork')) as pool:

        def shine(rays, seed, share):
            for (a, b, *_), light, n in pool.map(rows, [(y, min(H, y + 4), rays, seed) for y in range(0, H, 4)]):
                both[:, a:b] += share * (light.reshape(2, b - a, W, 2, 3) - both[:, a:b])
                N[a:b] = n.reshape(b - a, W, 3)

        shine(RAYS, 0, 1)
        some = both.sum((3, 4))[:, seen]
        doubt = float(np.median(np.abs(some[0] - some[1]) / np.maximum(some.sum(0), 1e-3)))
        # A covered walk gets twice the rays, and a room, where few find the way out, four times.
        dim = doubt > 0.15
        if dim:
            more = 3 if doubt > 0.3 else 1
            shine(more * RAYS, 1, more / (more + 1))
    # The spread of the two, evened out over the dots around, as two throws alone tell little.
    apart = (both[0] - both[1]).mean(-1) / 2
    chance = np.sqrt(np.stack([cv2.GaussianBlur(apart[..., i] ** 2, (0, 0), 3) for i in (0, 1)], -1))
    finish(ID, both.mean(0), chance, N, far, look, seen)
    size = [os.path.getsize(f'{OUT}{ID}-{p}.webp') // 1024 for p in ('sky', 'sun', 'depth')]
    print(ID, many, 'triangles,', f'doubt {doubt:.2f},', round(time.time() - start), 's, KB:', *size, flush=True)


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
