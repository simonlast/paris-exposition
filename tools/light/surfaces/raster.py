"""Which places of a flat face lie at the spots of its pictures."""
import numba
import numpy as np

from samples import STEP

# How many places are tried for each spot, of which two are kept.
TRIES = 8


@numba.njit(cache=True)
def _laid(tri, slot, tile, unit, wide, high, at, got, seed):
    np.random.seed(seed)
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
                            u = tx * tile + i + np.random.random() - np.random.random()
                            v = ty * tile + j + np.random.random() - np.random.random()
                            u = min(max(u, 0.02), wide - 0.02) if wide > 0.04 else wide / 2
                            v = min(max(v, 0.02), high - 0.02) if high > 0.04 else high / 2
                            b = ((u - ax) * (cy - ay) - (v - ay) * (cx - ax)) / turn
                            c = ((bx - ax) * (v - ay) - (by - ay) * (u - ax)) / turn
                            if b < 0 or c < 0 or b + c > 1:
                                continue
                            got[s, i, j, k] = True
                            at[s, i, j, k, 0] = u
                            at[s, i, j, k, 1] = v
                            at[s, i, j, k, 2] = az + b * (bz - az) + c * (cz - az)


def faces_at(face, T, level, names, tile):
    """For tiles (x, y) of a level: spots along both, places in the shape's metres (2 a spot), and which exist."""
    unit = STEP * 2**level
    tri = np.stack([(T @ face['u'] - face['lo'][0]) / unit, (T @ face['v'] - face['lo'][1]) / unit, T @ face['m']], -1)
    wide, high = face['spots'] / 2**level
    # Two that turn against each other in the plane are both found.
    across = np.maximum(np.ceil(np.array([wide, high]) / tile), 1).astype(int)
    slot = np.full(across, -1)
    for i, (x, y) in enumerate(names):
        slot[x, y] = i
    at = np.zeros((len(names), tile + 1, tile + 1, TRIES, 3))
    got = np.zeros(at.shape[:-1], '?')
    _laid(tri, slot, tile, unit, wide, high, at, got, 7 + level)
    out = {}
    for i, (x, y) in enumerate(names):
        w = min(tile, max(1, int(np.ceil(wide)) - x * tile)) + 1
        h = min(tile, max(1, int(np.ceil(high)) - y * tile)) + 1
        first = np.argsort(~got[i, :w, :h], axis=-1, kind='stable')[..., :2]
        ok = np.take_along_axis(got[i, :w, :h], first, -1)
        q = np.take_along_axis(at[i, :w, :h], first[..., None], -2)
        p = (q[..., :1] * unit + face['lo'][0]) * face['u'] + (q[..., 1:2] * unit + face['lo'][1]) * face['v'] + q[..., 2:] * face['m']
        out[x, y] = (w, h, p.astype('f4'), ok) if ok.any() else None
    return out
