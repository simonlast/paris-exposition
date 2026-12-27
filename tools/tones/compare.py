"""Hold the tones of the scene against the colour plates, by material and distance.

python3 tools/tones/compare.py <release> [--from=.test/tones] [--sheets=DIR]

Reads what draw.mjs wrote. Every kind of thing in a photo, in every band of
distance, gives three tones: its dark tenth, its middle and its light tenth, in the
plate and in the scene (CIE Lab). Outlines need not register for that.

A plate has faults of its own: how long it was exposed, how it was printed, a cast
from its dyes, edges that faded. They touch the whole picture, while a fault of ours
comes back in photo after photo on the same material. So one fit takes both apart:

  plate - scene = this plate's level, contrast and cast + the fading of the edges
                + what all plates share + material by tone + distance by tone + rest

What all plates share cannot be told apart from the taste of the process, so it is
listed on its own. Writes docs/critique/tones/<release>.json and prints the tables.
"""
import glob, gzip, json, os, sys
import numpy as np
from PIL import Image, ImageFilter

opt = dict(a[2:].split('=') for a in sys.argv[1:] if a.startswith('--'))
release = next((a for a in sys.argv[1:] if not a.startswith('--')), 'now')
src = opt.get('from', '.test/tones')
KINDS = [l.strip().strip("',") for l in open('tools/tones/kinds.js').read().split('kinds = [')[1].split(']')[0].strip().splitlines()]
PLATES = json.load(open('tools/tones/plates.json'))
BANDS = [0, 12, 30, 60, 130, 300, 900, 1e9]
TONES = ['shade', 'middle', 'light']
CUT = [(4, 14), (43, 57), (86, 96)]
# Skipped, because people, rain and season decide them more than we do.
WET = {'gravel, earth and roads', 'paving and steps'}


def lab(rgb):
    c = rgb.astype('f4') / 255
    c = np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)
    xyz = c @ np.array([[0.4124, 0.2126, 0.0193], [0.3576, 0.7152, 0.1192], [0.1805, 0.0722, 0.9505]], 'f4')
    f = xyz / np.array([0.9505, 1, 1.089], 'f4')
    f = np.where(f > 0.008856, np.cbrt(f), 7.787 * f + 16 / 116)
    return np.stack([116 * f[..., 1] - 16, 500 * (f[..., 0] - f[..., 1]), 200 * (f[..., 1] - f[..., 2])], -1)


def sheet(path, shape, kind='u1'):
    return np.frombuffer(gzip.open(path).read(), kind).reshape(shape)


def subkind(kind, paint, up):
    """Walls carry their colour as paint, so the paint says what kind of wall."""
    name = np.array(KINDS, object)[kind]
    c = (paint.astype('f4') / 255) ** 2
    light = c @ np.array([0.2126, 0.7152, 0.0722], 'f4')
    spread = (c.max(-1) - c.min(-1)) / (c.max(-1) + 1e-3)
    wall = kind == KINDS.index('walls')
    name[wall] = 'walls, painted in colour'
    name[wall & (spread < 0.42)] = 'walls, pale plaster and stone'
    name[wall & (light < 0.12)] = 'walls, dark paint'
    # Many buildings bring their own floors, steps and roofs in the finish of their walls.
    name[wall & (up > 185)] = 'paving and steps'
    name[wall & (up < 15)] = 'ceilings and soffits'
    return name


def rows(id):
    size = json.load(open(f'{src}/{id}.json'))
    h, w = size['h'], size['w']
    ours = Image.open(f'{src}/{id}.png').convert('RGB')
    plate = Image.open(f'public/photos/{id}.jpg').convert('RGB').resize((w, h), Image.BOX)
    # Grain and carving of a few pixels are not tones of a surface.
    p, o = (lab(np.asarray(im.filter(ImageFilter.BoxBlur(1)))) for im in (plate, ours))
    kind = sheet(f'{src}/{id}.kind.gz', (h, w))
    far = sheet(f'{src}/{id}.far.gz', (h, w), '<f4')
    name = subkind(kind, sheet(f'{src}/{id}.paint.gz', (h, w, 3)), sheet(f'{src}/{id}.up.gz', (h, w)))
    y, x = np.mgrid[0:h, 0:w]
    inside = (abs(x / w - 0.5) < 0.43) & (abs(y / h - 0.5) < 0.43)
    out = np.hypot((x / w - 0.5) / 0.43, (y / h - 0.5) / 0.43)
    band = np.digitize(far, BANDS) - 1
    label = np.unique(name.ravel(), return_inverse=True)
    codes = label[1].reshape(h, w) * 10 + band
    for code in np.unique(codes):
        what = label[0][code // 10]
        if PLATES.get(id) == 'wet' and what in WET:
            continue
        here = Image.fromarray(((codes == code) * 255).astype('u1')).filter(ImageFilter.MinFilter(5))
        here = (np.asarray(here) > 0) & inside
        n = int(here.sum())
        if n < 0.0025 * h * w:
            continue
        a, b = p[here], o[here]
        for tone, (lo, hi) in zip(TONES, CUT):
            got = []
            for c in (a, b):
                l, r = np.percentile(c[:, 0], [lo, hi])
                got.append(np.median(c[(c[:, 0] >= l) & (c[:, 0] <= r)], 0))
            yield dict(id=id, kind=what, band=0 if what == 'sky' else int(code % 10), tone=tone, share=n / (h * w),
                       edge=float(np.median(out[here])), plate=got[0].tolist(), ours=got[1].tolist())


def fit(R):
    """A ridge fit of all parts at once. Its strength keeps rare parts near nothing."""
    ids = sorted({r['id'] for r in R})
    parts, cols, stiff, group = [], {}, [], []

    def col(g, key, k):
        if (g, key) not in cols:
            cols[g, key] = len(cols)
            stiff.append(k)
            group.append(g)
        return cols[g, key]

    entries = []
    middle = np.mean([r['ours'][0] for r in R])
    for i, r in enumerate(R):
        t = (r['ours'][0] - middle) / 25
        T, B = r['tone'], r['band']
        for g, key, value, k in [
            ('all', 'level', 1, 0.0), ('all', 'contrast', t, 0.0),
            ('plate', (r['id'], 'level'), 1, 0.3), ('plate', (r['id'], 'contrast'), t, 0.6),
            ('edge', 'fading', r['edge'] ** 2 - 0.4, 0.5),
            ('material', (r['kind'], T), 1, 0.6),
            ('distance', (B, T), 1, 0.6),
        ]:
            if g == 'distance' and r['kind'] == 'sky':
                continue
            entries.append((i, col(g, key, k), value))
    X = np.zeros((len(R), len(cols)))
    for i, j, v in entries:
        X[i, j] = v
    Y = np.array([np.subtract(r['plate'], r['ours']) for r in R])
    W = np.sqrt(np.array([min(r['share'], 0.1) for r in R]) / 0.1)
    K = np.diag(np.array(stiff) + 1e-6)
    A = np.ones(len(R))
    for _ in range(12):
        w = W * A
        N = (X * w[:, None]).T @ X + K
        C = np.linalg.solve(N, (X * w[:, None]).T @ Y)
        rest = Y - X @ C
        off = np.linalg.norm(rest, axis=1)
        # A photo of something else than ours must not bend the rest.
        A = np.minimum(1, 8 / np.maximum(off, 1e-6))
    return dict(X=X, Y=Y, C=C, W=W, cols=cols, group=np.array(group), rest=rest, ids=ids)


def listed(id):
    return list(rows(id))


def size(d, w):
    """The mean difference, in steps of Lab, each surface counted by its area."""
    return float(np.sqrt((w * (d**2).sum(1)).sum() / w.sum()))


if __name__ == '__main__':
    from concurrent.futures import ProcessPoolExecutor

    ids = [i for i in PLATES if os.path.exists(f'{src}/{i}.json')]
    with ProcessPoolExecutor(4) as pool:
        R = [r for found in pool.map(listed, ids) for r in found]
    F = fit(R)
    X, Y, C, W, group = (F[k] for k in ('X', 'Y', 'C', 'W', 'group'))
    part = {g: X[:, group == g] @ C[group == g] for g in ('all', 'plate', 'edge', 'material', 'distance')}
    ours = Y - part['plate'] - part['edge']
    total = size(Y, W) ** 2
    # What a cause explains is what the difference grows by when it is left standing.
    left = size(F['rest'], W) ** 2
    explains = {g: (size(F['rest'] + part[g], W) ** 2 - left) / total for g in part}
    print(f'{len(ids)} photos, {len(R)} tones')
    print(f'difference {total**0.5:.1f}, without the faults of the plates {size(ours, W):.1f}, unexplained {left**0.5:.1f}')
    print('shares of the difference:', {g: round(100 * v) for g, v in explains.items()}, 'rest', round(100 * left / total))
    a, b = C[F['cols']['all', 'level']], C[F['cols']['all', 'contrast']]
    print('shared by all plates: level L %+.1f a %+.1f b %+.1f, per 25 of L %+.1f %+.1f %+.1f' % (*a, *b))
    out = dict(release=release, photos=len(ids), difference=total**0.5, ours=size(ours, W), rest=left**0.5,
               shares=explains, all=dict(level=a.tolist(), contrast=b.tolist()), materials={}, distances={}, photos_={})

    def table(title, key, names, store):
        print(f'\n{title}\n| | photos | area | ' + ' | '.join(f'{t}: plate L, ours, ΔL Δa Δb' for t in TONES) + ' | share of our fault |')
        print('|---|---|---|' + '---|' * 4)
        for n in names:
            sel = np.array([key(r) == n for r in R])
            many = {r['id'] for r, s in zip(R, sel) if s}
            if len(many) < 3:
                continue
            cells, kept = [], {}
            for t in TONES:
                q = sel & np.array([r['tone'] == t for r in R])
                w = W[q] ** 2
                mean = lambda v: (w[:, None] * v[q]).sum(0) / w.sum()
                P, O = (np.array([r[k] for r in R]) for k in ('plate', 'ours'))
                d = mean(ours)
                cells.append('%.0f, %.0f, **%+.0f %+.0f %+.0f**' % (mean(P)[0], mean(O)[0], *d))
                kept[t] = dict(plate=mean(P).round(1).tolist(), ours=mean(O).round(1).tolist(), off=d.round(1).tolist())
            area = sum(r['share'] for r, s in zip(R, sel) if s) / 3 / len(ids)
            weight = float((W[sel] * (ours[sel] ** 2).sum(1)).sum() / (W * (ours**2).sum(1)).sum())
            store[str(n)] = dict(photos=len(many), area=round(area, 4), weight=round(weight, 4), **kept)
            print(f'| {n} | {len(many)} | {100 * area:.1f}% | ' + ' | '.join(cells) + f' | {100 * weight:.0f}% |')

    order = sorted({r['kind'] for r in R}, key=lambda k: -sum(r['share'] for r in R if r['kind'] == k))
    table('By material, after taking out the plates\' own faults', lambda r: r['kind'], order, out['materials'])
    near = lambda r: None if r['kind'] == 'sky' else f"{BANDS[r['band']]:.0f} to {BANDS[r['band'] + 1]:.0f} m"
    table('By distance', near, [f'{a:.0f} to {b:.0f} m' for a, b in zip(BANDS, BANDS[1:])], out['distances'])

    print('\nWorst places: what the plate itself and the materials do not explain')
    worst = sorted(zip(R, F['rest'], W, ours), key=lambda q: -q[2] * np.linalg.norm(q[1]))
    for r, d, w, o in worst[:40]:
        print(f"{r['id']:8} {r['kind']}, {near(r) or ''}, {r['tone']}: plate {np.round(r['plate'])} ours {np.round(r['ours'])} off {np.round(d)}")
    for i in ids:
        sel = np.array([r['id'] == i for r in R])
        lv = C[F['cols']['plate', (i, 'level')]], C[F['cols']['plate', (i, 'contrast')]]
        out['photos_'][i] = dict(difference=round(size(Y[sel], W[sel]), 1), ours=round(size(ours[sel], W[sel]), 1),
                                 plate=np.round(lv[0], 1).tolist(), contrast=np.round(lv[1], 1).tolist())
    os.makedirs('docs/critique/tones', exist_ok=True)
    json.dump(out, open(f'docs/critique/tones/{release}.json', 'w'), indent=1, ensure_ascii=False)
    json.dump([dict(r, off=o.round(1).tolist()) for r, o in zip(R, ours)], open(f'{src}/rows.json', 'w'))
