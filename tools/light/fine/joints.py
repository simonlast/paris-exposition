"""Where stored light jumps on a face that runs on: hard edges the true light does not have.

Two looks a hair apart at one face see nearly the same light. If they ask two different tiles, though, the tiles
may disagree, because each was filled from what lies in its own cube. Then a square stands out on the wall. This
finds such pairs in any store without tracing a ray of light, for a picture from any place:

python3 joints.py FOLDER OUT.png X Z Y YAW PITCH [WIDTH]
python3 joints.py places OUTFOLDER FOLDER [FOLDER...]
The second looks from 40 places of the walk that nobody chose, in each of the stores.
"""
import sys

import numpy as np

import check
import common as C
from check import Store
from heal import found
from layers import LOW, STOPS
from square import near

REACH = 30.0, 70.0
# Jumps in stops of brightness: from here on an edge shows on a plain wall.
SHOWS = 0.2


def asked(store, p, n, first, order=None):
    """What the page's shader reads (fineLit in src/renderer/fine.ts): for each point the tile that answers,
    beginning with layer `first`: layer, square, tile, place in it. A tile of -1 says that there is none."""
    order = np.argsort(-np.abs(n), 1, kind='stable') if order is None else order
    N = len(p)
    out = dict(layer=np.full(N, -1), x=np.zeros(N, int), z=np.zeros(N, int), tile=np.full(N, -1), edge=np.full(N, -1), u=np.zeros(N), v=np.zeros(N))
    left = np.arange(N)
    for turn in range(3):
        for layer in range(3):
            k = left[first[left] <= layer]
            if not len(k):
                continue
            a = found(store, layer, p[k], n[k], order[k, turn])
            has = a['tile'] >= 0
            for key in ('x', 'z', 'tile', 'edge', 'u', 'v'):
                out[key][k[has]] = a[key][has]
            out['layer'][k[has]] = layer
            left = left[out['tile'][left] < 0]
    return out


def read(store, a, what='bright'):
    """The stored brightness in stops, the share of the sun, or the red or blue of its colour."""
    M = 8 if what in ('bright', 'sun') else 4
    out = np.zeros(len(a['tile']))
    name = (a['layer'].astype('i8') << 40) | (a['x'].astype('i8') << 20) | a['z']
    for one in np.unique(name[a['tile'] >= 0]):
        k = np.flatnonzero((name == one) & (a['tile'] >= 0))
        s = store.square((int(one >> 40), int(one >> 20) & 0xFFFFF, int(one) & 0xFFFFF))
        # Colour has four spots a side, and its pictures lie below each other.
        from_ = s[what] if M == 8 else np.split(s['hue'], 4)[('red', 'blue').index(what)]
        row = from_.shape[1] // M
        out[k] = Store.blend(from_, a['tile'][k] % row * M, a['tile'][k] // row * M, a['u'][k] * (M - 1) / 7, a['v'][k] * (M - 1) / 7)
    return out * STOPS + LOW if what == 'bright' else out * 2.5 if M == 4 else out


def first_layer(metres):
    return (metres >= REACH[0]).astype(int) + (metres >= REACH[1])


def seen(eye, way):
    """What rays meet: whether anything, the place, the side that shows, how far, and whether it is a leaf."""
    q = C.scene.run(eye.astype('f4'), way.astype('f4'), output=1)
    prim, far = q['primID'].astype('i8'), q['tfar'].astype('f8')
    hit = prim >= 0
    t = np.asarray(C.tris[np.maximum(prim, 0)], 'f8')
    n = np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0])
    n /= np.maximum(np.linalg.norm(n, axis=1), 1e-12)[:, None]
    n *= -np.sign((n * way).sum(1))[:, None]
    far = np.where(hit, far, 0)
    return hit, eye + way * far[:, None], n, far, C.leaf[np.maximum(prim, 0)] > 0


def runs_on(p, n, q, m, far):
    """Whether two dots side by side lie on one face, or on one that bends gently."""
    d = q - p
    off = np.maximum(np.abs((d * n).sum(1)), np.abs((d * m).sum(1)))
    size = np.linalg.norm(d, axis=1)
    return (size < 0.004 * far + 0.02) & ((n * m).sum(1) > 0.93) & (off < 0.25 * size + 0.001)


def view(store, x, z, y, yaw, pitch, wide=960, fov=62.0):
    """One picture: brightness, whether a tile answers, and the jump at each dot to its right or lower neighbour."""
    high = int(wide / 1.6)
    a, b = np.radians(yaw), np.radians(pitch)
    ahead = np.array([np.sin(a) * np.cos(b), np.sin(b), -np.cos(a) * np.cos(b)])
    right = np.array([np.cos(a), 0, np.sin(a)])
    up, t = np.cross(right, ahead), np.tan(np.radians(fov / 2))
    X, Y = np.meshgrid((np.arange(wide) + 0.5) / wide * 2 - 1, 1 - (np.arange(high) + 0.5) / high * 2)
    way = (ahead + X[..., None] * t * right + Y[..., None] * t / 1.6 * up).reshape(-1, 3)
    way /= np.linalg.norm(way, axis=1)[:, None]
    hit, p, n, far, leaf = seen(np.broadcast_to(np.array([x, y, z], 'f8'), way.shape), way)
    solid = hit & ~leaf & (far < 90)
    k = np.flatnonzero(solid)
    a = asked(store, p[k], n[k], first_layer(far[k]))
    bright, name = np.zeros(len(p)), np.full(len(p), -1, 'i8')
    bright[k] = read(store, a)
    name[k] = np.where(a['tile'] >= 0, (((a['layer'].astype('i8') << 14 | a['x']) << 14 | a['z']) << 28) + a['tile'], -1)
    jump = np.zeros(len(p))
    for step in (1, wide):
        i = np.arange(len(p) - step)
        i = i[solid[i] & solid[i + step] & ((i % wide < wide - 1) | (step > 1))]
        i = i[(name[i] != name[i + step]) & runs_on(p[i], n[i], p[i + step], n[i + step], far[i])]
        # One without a tile has the live light, which is far darker.
        gap = np.where((name[i] < 0) | (name[i + step] < 0), 2.0, np.abs(bright[i] - bright[i + step]))
        jump[i] = np.maximum(jump[i], gap)
    shape = high, wide
    return hit.reshape(shape), leaf.reshape(shape), bright.reshape(shape), (name >= 0).reshape(shape), jump.reshape(shape), solid.reshape(shape)


def told(solid, jump, known):
    n = max(1, solid.sum())
    return f'{1000 * (jump > SHOWS).sum() / n:6.2f} {1000 * (jump > 0.5).sum() / n:6.2f} of 1000 dots at edges over {SHOWS} and .5 stops, {100 * (solid & ~known).sum() / n:5.2f} % without light'


def drawn(hit, leaf, bright, known, jump, solid):
    grey = np.clip((2.0**bright * 0.6) ** (1 / 2.2), 0, 1)[..., None].repeat(3, -1)
    grey[~hit], grey[leaf], grey[solid & ~known] = [0.6, 0.7, 0.9], [0.25, 0.35, 0.2], [1, 0, 1]
    red = grey.copy()
    red[jump > SHOWS] = [1, 0.6, 0]
    red[jump > 0.5] = [1, 0, 0]
    return (np.concatenate([grey, red]) * 255).astype('u1')


def anywhere(count, seed=40):
    """Places of the walk with a way to look, some of them close to a wall."""
    from heal import SIZE, outside
    from layers import ORIGIN
    from plan import GROUND
    from seen import stands

    rng = np.random.default_rng(seed)
    while count:
        x, z = rng.uniform(GROUND[0], GROUND[2]), rng.uniform(GROUND[1], GROUND[3])
        at = [int((v - o) // SIZE) for v, o in ((x, ORIGIN[0]), (z, ORIGIN[2]))]
        kept = near(*at, 80)
        if not len(kept):
            continue
        C.load(kept)
        eyes = stands(np.array([x - 4, 0, z - 4]), np.array([x + 4, 0, z + 4]), 0)
        if not len(eyes):
            continue
        eyes = eyes[outside(eyes, rng)]
        yaw = rng.uniform(0, 360)
        if not len(eyes):
            continue
        x, y, z = map(float, eyes[rng.integers(len(eyes))])
        # An open view shows little of any wall. There one looks at the nearest thing of nine ways.
        ways = yaw + np.arange(-4, 5) * 40
        ahead = np.stack([np.sin(np.radians(ways)), np.zeros(9), -np.cos(np.radians(ways))], 1)
        hit, *_, far, _ = seen(np.broadcast_to(np.array([x, y, z]), ahead.shape), ahead)
        far = np.where(hit & (far > 1.2), far, 1e3)
        if far.min() > 30:
            continue
        count -= 1
        yield x, z, y, float(ways[far.argmin()] % 360), float(rng.uniform(-8, 14))


def places(out, *folders):
    from PIL import Image

    stores, sums = [Store(f) for f in folders], np.zeros((len(folders), 3))
    for i, (x, z, y, yaw, pitch) in enumerate(anywhere(40)):
        rows = []
        for j, store in enumerate(stores):
            one = view(store, x, z, y, yaw, pitch)
            solid, jump, known = one[5], one[4], one[3]
            sums[j] += np.array([(jump > SHOWS).sum(), (jump > 0.5).sum(), (solid & ~known).sum()]) / max(1, solid.sum()) / 40
            rows.append(np.concatenate(np.split(drawn(*one), 2), 1))
            print(f'{i:2} {x:7.1f} {z:7.1f} {yaw:4.0f}', told(solid, jump, known), flush=True)
        Image.fromarray(np.concatenate(rows)).save(f'{out}/{i:02}.png')
    for folder, (some, many, none) in zip(folders, sums):
        print(f'{folder}: of 1000 dots {1000 * some:.2f} at edges over {SHOWS} stops, {1000 * many:.2f} over .5; {100 * none:.2f} % without light')


def main(folder, out, x, z, y, yaw, pitch, wide=960):
    from PIL import Image

    x, z = float(x), float(z)
    C.load(near(int((x + 816) // 67.2), int((z + 800) // 67.2), 80))
    seen_ = view(Store(folder), x, z, float(y), float(yaw), float(pitch), int(wide))
    print(x, z, yaw, told(seen_[5], seen_[4], seen_[3]))
    Image.fromarray(drawn(*seen_)).save(out)


if __name__ == '__main__':
    places(*sys.argv[2:]) if sys.argv[1] == 'places' else main(*sys.argv[1:])
