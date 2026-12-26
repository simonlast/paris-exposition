"""Light tiles: python3 tiles.py keep.npy STEP PATHS OUT.npz x0 y0 z0 x1 y1 z1
Space is cut in cells of 7 steps. Each cell holds for each of six ways a face can look at most one tile
of 8 x 8 spots, whose outermost row lies on the next tile's first, so a card can blend within one."""
import sys, numpy as np
from common import *
import common as C
N = 7
def cells(tris, lo, hi, h, rng):
    """All (cell, way) pairs that a surface touches."""
    a = N * h; dims = np.ceil((hi - lo) / a).astype('i8'); found = []
    cr = np.cross(tris[:, 1] - tris[:, 0], tris[:, 2] - tris[:, 0]); A = np.linalg.norm(cr, axis=1); n = cr / np.maximum(A, 1e-12)[:, None]; A *= .5
    count = np.maximum(3, np.ceil(A * 30 / a ** 2)).astype('i8')
    # A road is made of a few triangles, some a kilometre long. Lay a grid over the part of them that is here.
    big = np.flatnonzero(A > 400 * a * a); count[big] = 0
    for i in big:
        for ax in range(3):
            if abs(n[i, ax]) <= .45: continue
            o = [x for x in range(3) if x != ax]; v = tris[i]; f = np.maximum(lo[o], v[:, o].min(0)); g = np.minimum(hi[o], v[:, o].max(0))
            if (g <= f).any(): continue
            U, V = np.meshgrid(np.arange(f[0], g[0], a / 4), np.arange(f[1], g[1], a / 4)); q = np.stack([U.ravel(), V.ravel()], 1).astype('f8')
            e = [v[(j + 1) % 3][o].astype('f8') - v[j][o] for j in range(3)]
            w = np.stack([e[j][0] * (q[:, 1] - v[j][o[1]]) - e[j][1] * (q[:, 0] - v[j][o[0]]) for j in range(3)], 1)
            q = q[(w >= 0).all(1) | (w <= 0).all(1)]; p = np.zeros((len(q), 3)); p[:, o] = q
            p[:, ax] = v[0][ax] - ((q - v[0][o]) @ n[i][o]) / n[i, ax]
            c = np.floor((p - lo) / a).astype('i8'); c = c[((c >= 0) & (c < dims)).all(1)]
            if len(c): found.append(np.unique(((c[:, 0] * dims[1] + c[:, 1]) * dims[2] + c[:, 2]) * 6 + ax * 2 + (n[i, ax] > 0)))
    for s in range(0, len(tris), 200000):
        e = slice(s, s + 200000); who = np.repeat(np.arange(len(tris))[e], count[e])
        for b in range(0, len(who), 4000000):
            w = who[b:b + 4000000]; r = np.sort(rng.random((len(w), 2)), 1)
            u = np.stack([r[:, 0], r[:, 1] - r[:, 0], 1 - r[:, 1]], 1)
            p = (tris[w] * u[..., None]).sum(1); nn = n[w]
            for ax in range(3):
                on = np.abs(nn[:, ax]) > .45
                q = p[on]; g = nn[on, ax] > 0
                c = np.floor((q - lo) / a).astype('i8'); inn = ((c >= 0) & (c < dims)).all(1)
                c, g = c[inn], g[inn]
                found.append(np.unique((((c[:, 0] * dims[1] + c[:, 1]) * dims[2] + c[:, 2]) * 6 + ax * 2 + g)))
    return np.unique(np.concatenate(found)), dims
def starts(ids, dims, lo, h, M):
    """Every spot of every tile on the front of its cell, the way from there into the cell, and how deep that is."""
    way = ids % 6; r = ids // 6; c = np.stack([r // (dims[1] * dims[2]), r // dims[2] % dims[1], r % dims[2]], 1)
    ax, sg = way // 2, np.where(way % 2, 1., -1.); a = N * h
    g = np.arange(M) * 7 / (M - 1); V, U = np.meshgrid(g, g, indexing='ij')
    base = lo + c * a
    P = np.repeat(base[:, None], M * M, 1).astype('f4')
    for x in range(3):
        m = ax == x; o = [i for i in range(3) if i != x]
        P[m, :, o[0]] += (U.ravel() * h).astype('f4'); P[m, :, o[1]] += (V.ravel() * h).astype('f4')
        P[m, :, x] += np.where(sg[m] > 0, a, 0)[:, None].astype('f4')
    D = np.zeros((len(ids), 3), 'f4'); D[np.arange(len(ids)), ax] = -sg
    P = P.reshape(-1, 3); D = np.repeat(D, M * M, 0); left = np.full(len(P), a + .004, 'f4')
    P -= D * .002
    return P, D, left
def covered(ids, dims, lo, h):
    """Spots whose search began inside something solid: a wall a little out of true leaves its cell half way,
    and what lies behind it is found instead of its face."""
    P, D, left = starts(ids, dims, lo, h, 8); out = np.zeros(len(P), bool)
    for s in range(0, len(P), 2000000):
        d = -D[s:s + 2000000]; o = C.scene.run(P[s:s + 2000000], d, output=1); pr = o['primID'].astype('i8')
        k = np.flatnonzero((pr >= 0) & (o['tfar'] < left[s:s + 2000000])); tr = C.tris[pr[k]]
        m = np.cross(tr[:, 1] - tr[:, 0], tr[:, 2] - tr[:, 0]); out[s + k] = ((m * d[k]).sum(1) > 0) & (C.leaf[pr[k]] != 1) & (C.leaf[pr[k]] != C.CITY) & (~C.both[pr[k]] | C.stone[pr[k]])
    return out
def behind(cover, ok, light):
    """Those of them that are much darker than the open spots of their tile. Ground under a bench stays."""
    open_ = (ok & ~cover).reshape(-1, 64); v = np.zeros(len(ok), 'f4'); v[ok] = light; v = v.reshape(-1, 64)
    usual = (v * open_).sum(1) / np.maximum(1, open_.sum(1))
    return (cover.reshape(-1, 64) & open_.any(1)[:, None] & (v < .3 * usual[:, None])).ravel()[ok]
def spots(ids, dims, lo, h, M=8):
    """Where the true face lies under every spot of every tile."""
    P, D, left = starts(ids, dims, lo, h, M)
    at, nn, ok = P.copy(), -D.copy(), np.zeros(len(P), bool); live = np.arange(len(P)); q = P.copy()
    for _ in range(5):
        if not len(live): break
        out = [C.scene.run(q[live[s:s + 2000000]], D[live[s:s + 2000000]], output=1) for s in range(0, len(live), 2000000)]
        pr = np.concatenate([o['primID'] for o in out]).astype('i8'); t = np.concatenate([o['tfar'] for o in out])
        hit = (pr >= 0) & (t <= left[live]); live, pr, t = live[hit], pr[hit], t[hit]
        if not len(live): break
        tr = C.tris[pr]; m = np.cross(tr[:, 1] - tr[:, 0], tr[:, 2] - tr[:, 0]); m /= np.maximum(1e-12, np.linalg.norm(m, axis=1))[:, None]
        m[C.both[pr] & ((m * D[live]).sum(1) > 0)] *= -1; good = ((m * D[live]).sum(1) < -.3) & (C.leaf[pr] != 1) & (C.leaf[pr] != C.CITY) & ~C.stone[pr]
        x = live[good]; at[x] = q[x] + D[x] * t[good, None]; nn[x] = m[good]; ok[x] = True
        q[live] += D[live] * (t + 5e-4)[:, None]; left[live] -= t + 5e-4; live = live[~good]
    return at, nn, ok
def pick(folder):
    pass
def spread(T, ok, turns):
    """Spots beside an edge take the nearest of their own tile."""
    M = T.shape[1]; o = ok.copy()
    for _ in range(turns):
        acc, w = np.zeros_like(T), np.zeros(o.shape, 'f4')
        for dy, dx in ((0, 1), (1, 0), (0, -1), (-1, 0)):
            ys, yd = slice(max(0, -dy), M - max(0, dy)), slice(max(0, dy), M - max(0, -dy)); xs, xd = slice(max(0, -dx), M - max(0, dx)), slice(max(0, dx), M - max(0, -dx))
            acc[:, yd, xd] += T[:, ys, xs] * o[:, ys, xs][..., None]; w[:, yd, xd] += o[:, ys, xs]
        new = ~o & (w > 0)
        if not new.any(): break
        T[new] = acc[new] / w[new][:, None]; o |= new
    return T
def peek(job):
    p, n, seed = job; rng = np.random.default_rng(seed); back = np.zeros(len(p), 'f4')
    for _ in range(12):
        d = scatter(n, rng); k = C.scene.run(p, d, output=1)['primID']; hit = np.flatnonzero(k >= 0); t = C.tris[k[hit]]
        m = np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0]); back[hit] += ((m * d[hit]).sum(1) > 0) & (C.leaf[k[hit]] == 0) & (~C.both[k[hit]] | C.stone[k[hit]])
    return back / 12
def inside(p, n, light):
    """Spots that get no light, or little and look at the back of other faces: a bough is a tube, open at its end."""
    out = light < .002; k = np.flatnonzero(~out & (light < .3)); q, m = p[k].astype('f4'), n[k].astype('f4')
    if not len(k): return out
    with mp.get_context('fork').Pool(4) as pool: back = np.concatenate(pool.map(peek, [(q[a:a + 20000], m[a:a + 20000], a) for a in range(0, len(k), 20000)], chunksize=1))
    out[k] = back > .4; return out
def unbury(z, ok, dark):
    """Spots inside wood that another bough covers got no light at all. They take their neighbours', and a
    tile without any other goes, so that the live light stands there. `dark` says which spots those are."""
    good = ok & ~dark; z = dict(z); T = z['T'].astype('f4'); hurt = (ok & dark).any((1, 2)); stay = good.any((1, 2))
    T[hurt] = spread(T[hurt] * good[hurt][..., None], good[hurt], 14)
    if 'crossed' in z:
        k = z['crossed']; near = np.rint(np.arange(29) / 4).astype(int); m = np.flatnonzero(hurt[k] & stay[k]); f = z['sun'].copy()
        bad = dark[k[m]][:, near][:, :, near]; f[m] = np.rint(spread(f[m].astype('f4')[..., None] * ~bad[..., None], ~bad, 56)[..., 0]).astype('u1')
        on = stay[k]; z['crossed'], z['sun'] = (np.cumsum(stay) - 1)[k[on]], f[on]
    z['ids'], z['rim'], z['T'] = z['ids'][stay], z['rim'][stay], T[stay].astype('f2')
    print('buried spots in', hurt.sum(), 'tiles,', (~stay).sum(), 'of them whole', flush=True); return z
def lend(z, asked):
    """A cell that a face only clips at a corner holds none of the spots, and so no tile, and the live light
    would show there as a gash. It takes the nearest edge of the tile beside it."""
    ids, dims = z['ids'], z['dims']; size = int(np.prod(dims)) * 6; at = np.full(size, -1, 'i4'); at[ids] = np.arange(len(ids))
    want = np.setdiff1d(asked, ids); r = want // 6; c = np.stack([r // (dims[1] * dims[2]), r // dims[2] % dims[1], r % dims[2]], 1); axis = want % 6 // 2
    T = np.zeros((len(want), 8, 8, z['T'].shape[-1]), 'f4'); w = np.zeros(len(want), 'f4')
    for a in range(3):
        for d in (-1, 1):
            q = c.copy(); q[:, a] += d; k = np.flatnonzero((axis != a) & (q[:, a] >= 0) & (q[:, a] < dims[a]))
            j = at[((q[k, 0] * dims[1] + q[k, 1]) * dims[2] + q[k, 2]) * 6 + want[k] % 6]; k, j = k[j >= 0], j[j >= 0]
            # Tiles run along the first of the two other axes in their columns, along the second in their rows.
            first = a == np.where(axis[k] == 0, 1, 0); end = 0 if d > 0 else 7; b = z['T'][j].astype('f4')
            T[k] += np.where(first[:, None, None, None], b[:, :, end:end + 1], b[:, end:end + 1]); w[k] += 1
    on = w > 0; z = dict(z); z['ids'] = np.concatenate([ids, want[on]]); z['T'] = np.concatenate([z['T'], (T[on] / w[on][:, None, None, None]).astype('f2')])
    z['rim'] = np.concatenate([z['rim'], np.full((on.sum(), 2), .5 * N * float(z['h']), 'f4')]); print('lent', on.sum(), 'of', len(want), 'cells', flush=True); return z
def disc(job):
    p, n, wide, seed, rays = job; rng = np.random.default_rng(seed); e = np.zeros(len(p), 'f4')
    u = np.cross(n, np.where(np.abs(n[:, 1:2]) < .9, [[0, 1, 0]], [[1, 0, 0]])); u /= np.linalg.norm(u, axis=1)[:, None]; v = np.cross(n, u)
    for _ in range(rays):
        a = (rng.random((len(p), 2)) - .5) * wide
        d = S; r, b = .00465 * np.sqrt(rng.random(len(p))), 6.2832 * rng.random(len(p))
        d = S + (r * np.cos(b))[:, None] * side + (r * np.sin(b))[:, None] * rise
        e += C.scene.run((p + a[:, :1] * u + a[:, 1:] * v).astype('f4'), d.astype('f4'), query='OCCLUDED') < 0
    return e / rays
def edges_of(z, FINE=29, rays=48, only=None, held=None):
    """The sun again, four times finer, where the edge of a shadow crosses a tile. `held` has the places, normals
    and marks of spots that moved to another face (seen.py): the finer ones around them lie on that face too."""
    z = dict(z); s = z['T'][..., 0].astype('f4')
    crossed = (s.max((1, 2)) - s.min((1, 2)) > .04) & (True if only is None else only); k = np.flatnonzero(crossed); t = time.time()
    if not len(k): z['crossed'], z['sun'] = k, np.zeros((0, FINE, FINE), 'u1'); return z
    at, nn, ok = spots(z['ids'][k], z['dims'], z['lo'], float(z['h']), FINE)
    if held is not None:
        near = np.rint(np.arange(FINE) / 4).astype(int); of = (k[:, None] * 64 + (near[:, None] * 8 + near).ravel()).ravel(); m = np.flatnonzero(held[2][of])
        axis = np.repeat(z['ids'][k] % 6 // 2, FINE * FINE)[m]; n = np.arange(len(m)); a, b = held[0][of[m]], held[1][of[m]]; q = at[m].copy(); q[n, axis] = a[n, axis]
        slip = ((a - q) * b).sum(1) / np.where(np.abs(b[n, axis]) < .3, 1, b[n, axis]); q[n, axis] += np.clip(slip, -float(z['h']), float(z['h']))
        at[m], nn[m], ok[m] = q, b, True
    sees = ok & (nn @ S > .02)
    if not sees.any(): z['crossed'], z['sun'] = k[:0], np.zeros((0, FINE, FINE), 'u1'); return z
    p, n = at[sees] + nn[sees] * .012, nn[sees]; wide = float(z['h']) / 4
    with mp.get_context('fork').Pool(4) as pool: e = np.concatenate(pool.map(disc, [(p[a:a + 20000], n[a:a + 20000], wide, a, rays) for a in range(0, len(p), 20000)], chunksize=1))
    T = np.zeros((len(ok), 1), 'f4'); T[sees, 0] = e; T = spread(T.reshape(-1, FINE, FINE, 1), ok.reshape(-1, FINE, FINE), 20)[..., 0]
    # A soft edge needs no finer spots: where the tile's own can say it, they do.
    M = T[:, ::4, ::4]; u = np.linspace(0, 7, FINE); i = np.minimum(u.astype(int), 6); f = (u - i).astype('f4'); need = np.zeros(len(T), bool)
    for a in range(0, len(T), 20000):
        m = M[a:a + 20000]; m = m[:, i] * (1 - f)[:, None] + m[:, i + 1] * f[:, None]; m = m[:, :, i] * (1 - f) + m[:, :, i + 1] * f
        need[a:a + 20000] = (np.abs(m - T[a:a + 20000]) > .2).mean((1, 2)) > .04
    z['T'] = z['T'].copy(); z['T'][k, ..., 0] = M; k, T = k[need], T[need]
    print('edges cross', len(k), 'of', len(s), 'tiles,', len(p), 'spots', round(time.time() - t), 's', flush=True)
    z['crossed'], z['sun'] = k, (T * 255 + .5).astype('u1'); return z
def edges(out): np.savez(out, **edges_of(np.load(out)))
if __name__ == '__main__':
    keep, h, paths, out = sys.argv[1], float(sys.argv[2]), int(sys.argv[3]), sys.argv[4]
    lo, hi = np.array(sys.argv[5:8], 'f4'), np.array(sys.argv[8:11], 'f4')
    load(keep)
    C.stone = (np.abs(C.albedo - np.array([.36, .32, .26])).max(1) < .004)
    t = time.time(); c0, c1 = C.tris.min(1), C.tris.max(1)
    near = ((c1 > lo) & (c0 < hi)).all(1) & (C.leaf != 1) & (C.leaf != C.CITY) & ~C.stone
    ids, dims = cells(C.tris[near], lo, hi, h, np.random.default_rng(1))
    at, nn, ok = spots(ids, dims, lo, h)
    some = ok.reshape(-1, 64).any(1); clipped = ids[~some]; ids = ids[some]; k = np.repeat(some, 64); at, nn, ok = at[k], nn[k], ok[k]
    print(h, 'cells', dims, 'tiles', len(ids), 'spots', ok.sum(), 'of', len(ok), round(time.time() - t), 's', flush=True)
    # How deep the face lies in its cell, for faces that lie on the border of two.
    r = ids // 6; c = np.stack([r // (dims[1] * dims[2]), r // dims[2] % dims[1], r % dims[2]], 1); ax = ids % 6 // 2
    deep = ((at.reshape(-1, 64, 3)[np.arange(len(ids))[:, None], np.arange(64)[None], ax[:, None]]) - (lo[ax] + c[np.arange(len(ids)), ax] * N * h)[:, None])
    deep = np.where(ok.reshape(-1, 64), deep, np.nan); rim = np.stack([np.nanmin(deep, 1), np.nanmax(deep, 1)], 1).astype('f4')
    p = at[ok] + nn[ok] * .012
    s, sky, back, ways = many(p, nn[ok], paths, tell='trace')
    np.savez(out[:-4] + '-raw', s=s.astype('f2'), sky=sky.astype('f2'), back=back.astype('f2'), ways=ways.astype('f2'))
    seen = ~inside(p, nn[ok], np.maximum(sky.max(1), back.max(1)) + s)
    C.scene = C.tris = C.albedo = C.leaf = None; C.embreeMesh.kept.clear()
    q, m = p[seen], nn[ok][seen]; e = np.zeros((len(p), 6), 'f4')
    e[seen] = settle(q, m, smooth(q, m, np.concatenate([sky, back], 1)[seen], max(.06, 2.2 * h), 16))
    turn = np.zeros_like(ways); turn[seen] = smooth(q, m, ways[seen], .2, 24)
    T = np.zeros((len(ok), 10), 'f4'); g = nn[ok] @ S; T[ok, 0] = np.where(g > .02, s / np.maximum(g, .02), 0).clip(0, 1); T[ok, 1:7] = e; T[ok, 7:] = turn
    dark = np.zeros(len(ok), bool); dark[ok] = ~seen; ok = ok.reshape(-1, 8, 8)
    T = spread(T.reshape(-1, 8, 8, 10), ok, 7)
    np.savez(out, **unbury(dict(ids=ids, dims=dims, lo=lo, h=h, rim=rim, T=T), ok, dark.reshape(-1, 8, 8)))
    load(keep); C.stone = (np.abs(C.albedo - np.array([.36, .32, .26])).max(1) < .004); edges(out); np.savez(out, **lend(np.load(out), clipped))
