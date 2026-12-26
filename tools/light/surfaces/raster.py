"""Which places of a flat face lie at the spots of its pictures."""
import numba
import numpy as np

# How many places are tried for each spot. Two are kept, and all where a face is narrower than a spot.
TRIES = 8


@numba.njit(cache=True)
def _chance(a, b, k, side):
    """The same number for the same place whichever triangle asks, or those that come first would get more."""
    h = (a * 73856093) ^ (b * 19349663) ^ (k * 83492791) ^ (side * 49979687)
    h = ((h ^ (h >> 13)) * 1274126177) & 0x7FFFFFFF
    h = ((h ^ (h >> 16)) * 1103515245 + 12345) & 0x7FFFFFFF
    return ((h ^ (h >> 15)) & 0xFFFFFF) / 16777216


@numba.njit(cache=True)
def _strewn(spot, wide, a, b, k, side):
    """A place in a tent round the spot. What falls past an end comes back from it. A side that is far narrower
    than a spot is covered evenly: held at its ends, places told of the bottom of a groove alone, and it was
    black from afar."""
    one, two = _chance(a, b, k, side), _chance(a, b, k, side + 1)
    if wide <= 0.5:
        # Each try has its own part of it.
        return wide * (((k * 3 if side else k) % TRIES) + one) / TRIES
    u = abs(min(spot, wide) + min(wide, 1) * (one - two))
    return abs(2 * wide - u) if u > wide else u


@numba.njit(cache=True)
def _laid(tri, slot, tile, wide, high, at, got, bent, spread=True):
    for t in range(len(tri)):
        (ax, ay, az), (bx, by, bz), (cx, cy, cz) = tri[t]
        turn = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax)
        if turn == 0:
            continue
        x0, x1 = min(ax, bx, cx), max(ax, bx, cx)
        y0, y1 = min(ay, by, cy), max(ay, by, cy)
        for tx in range(max(0, int((x0 - 1) // tile)), min(slot.shape[0] - 1, int((x1 + 1) // tile)) + 1):
            for ty in range(max(0, int((y0 - 1) // tile)), min(slot.shape[1] - 1, int((y1 + 1) // tile)) + 1):
                s = slot[tx, ty]
                if s < 0:
                    continue
                for i in range(max(0, int(np.floor(x0 - 1)) - tx * tile), min(tile, int(np.ceil(x1 + 1)) - tx * tile) + 1):
                    for j in range(max(0, int(np.floor(y0 - 1)) - ty * tile), min(tile, int(np.ceil(y1 + 1)) - ty * tile) + 1):
                        for k in range(at.shape[3]):
                            if got[s, i, j, k]:
                                continue
                            # Spread like a tent round the spot, but never past the ends of the picture.
                            m, n = tx * tile + i, ty * tile + j
                            u, v = float(m), float(n)
                            if spread:
                                u, v = _strewn(u, wide, m, n, k, 0), _strewn(v, high, m, n, k, 2)
                            u = min(max(u, 0.02 * min(wide, 1)), wide - 0.02 * min(wide, 1))
                            v = min(max(v, 0.02 * min(high, 1)), high - 0.02 * min(high, 1))
                            b = ((u - ax) * (cy - ay) - (v - ay) * (cx - ax)) / turn
                            c = ((bx - ax) * (v - ay) - (by - ay) * (u - ax)) / turn
                            if b < 0 or c < 0 or b + c > 1:
                                continue
                            got[s, i, j, k] = True
                            if bent:
                                # Which triangle it lies on, and where.
                                at[s, i, j, k, 0], at[s, i, j, k, 1], at[s, i, j, k, 2] = b, c, t
                                continue
                            at[s, i, j, k, 0] = u
                            at[s, i, j, k, 1] = v
                            at[s, i, j, k, 2] = az + b * (bz - az) + c * (cz - az)


def faces_at(face, T, W, unit, spots, names, tile):
    """For tiles (x, y): spots along both, places in the shape's metres (some a spot), which exist, and for a
    bent face which way each looks, and the very place of the spot as the last. `T` and `W` are the corners of its triangles and their ways."""
    bent = 'bent' in face
    tri = np.concatenate([face['uv'] / unit, np.zeros((len(T), 3, 1))], -1) if bent else np.stack([(T @ face['u'] - face['lo'][0]) / unit[0], (T @ face['v'] - face['lo'][1]) / unit[1], T @ face['m']], -1)
    wide, high = spots
    if bent and face['round']:
        # What crosses the cut is there on both sides of it.
        over = np.flatnonzero(tri[..., 0].max(1) > wide + 1e-6)
        tri = np.concatenate([tri, tri[over] - [wide, 0, 0]])
        T, W = np.concatenate([T, T[over]]), np.concatenate([W, W[over]])
    # Two that turn against each other in the plane are both found.
    across = np.maximum(np.ceil(np.array([wide, high]) / tile), 1).astype(int)
    slot = np.full(across, -1)
    for i, (x, y) in enumerate(names):
        slot[x, y] = i
    at = np.zeros((len(names), tile + 1, tile + 1, TRIES, 3))
    got = np.zeros(at.shape[:-1], '?')
    _laid(tri, slot, tile, wide, high, at, got, bent)
    if bent:
        # And the very places of the spots, from which the edges of the sun are asked.
        very, there = np.zeros((*at.shape[:3], 1, 3)), np.zeros((*got.shape[:3], 1), '?')
        _laid(tri, slot, tile, wide, high, very, there, bent, False)
    out = {}
    for i, (x, y) in enumerate(names):
        w = min(tile, max(1, int(np.ceil(wide)) - x * tile)) + 1
        h = min(tile, max(1, int(np.ceil(high)) - y * tile)) + 1
        first = np.argsort(~got[i, :w, :h], axis=-1, kind='stable')[..., :TRIES if min(wide, high) <= 1 else 2]
        ok = np.take_along_axis(got[i, :w, :h], first, -1)
        q = np.take_along_axis(at[i, :w, :h], first[..., None], -2)
        if bent:
            q = np.concatenate([q, very[i, :w, :h]], 2)
            b, c, t = q[..., :1], q[..., 1:2], q[..., 2].astype(int)
            p, way = ((1 - b - c) * a[t, 0] + b * a[t, 1] + c * a[t, 2] for a in (T, W))
            way = way / np.maximum(np.linalg.norm(way, axis=-1), 1e-9)[..., None]
            out[x, y] = (w, h, p.astype('f4'), np.concatenate([ok, there[i, :w, :h]], 2), way.astype('f4')) if ok.any() else None
            continue
        p = (q[..., :1] * unit[0] + face['lo'][0]) * face['u'] + (q[..., 1:2] * unit[1] + face['lo'][1]) * face['v'] + q[..., 2:] * face['m']
        out[x, y] = (w, h, p.astype('f4'), ok, None) if ok.any() else None
    return out
