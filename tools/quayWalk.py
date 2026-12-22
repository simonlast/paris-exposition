"""Where a visitor can stand below the street: the river stairs, both low quays
and the gangways. Writes src/quayWalk.json, read by src/quayFloor.ts.

  node tools/bounce.mjs && python3 tools/quayWalk.py [--picture=file.png]

Reads the assembled scene that bounce.mjs exports, so everything that stands on
the quays is in the way without being listed anywhere. A walker starts on the
quay, takes steps of up to 32 cm, and needs 1.9 m of headroom.
"""
import json
import sys
from collections import deque

import numpy as np

cell = 0.25
west, east = -240, 200
# Metres inland from the middle of the river, along lines parallel to its banks.
near, far = 40.0, 86.0
bottom, top, bin_ = -7.0, 2.6, 0.04
step, head, body = 0.32, 1.9, 0.25
# On open paving: x, bank, metres from the middle of the river, height.
seeds = [(-60, 1, 60, -6.05), (60, 1, 60, -6.05), (-36, -1, 60, -5.95), (-150, -1, 63, -5.98), (40, -1, 60, -5.97)]

across = round((east - west) / cell)
deep = round((far - near) / cell)
bins = round((top - bottom) / bin_)
triangles = np.memmap('.test/bounce/positions.bin', np.float32, 'r').reshape(-1, 3, 3)
leaves = np.memmap('.test/bounce/leaves.bin', np.uint8, 'r').reshape(-1)


def fill(side):
    """Which bins of height hold any surface over each cell."""
    full = np.zeros(across * deep * bins, bool)
    for at in range(0, len(triangles), 4_000_000):
        t = np.asarray(triangles[at : at + 4_000_000])
        v = side * (t[:, :, 2] + 0.1 * t[:, :, 0])
        y = t[:, :, 1]
        x = t[:, :, 0]
        keep = (leaves[at : at + len(t)] == 0) & (v.max(1) > near) & (v.min(1) < far)
        keep &= (y.max(1) > bottom) & (y.min(1) < top) & (x.max(1) > west) & (x.min(1) < east)
        t = np.stack([x, y, v], 2)[keep]
        for lo in range(0, len(t), 200_000):
            mark(full, t[lo : lo + 200_000])
    return full.reshape(across, deep, bins)


def mark(full, t):
    a, b, c = t[:, 0], t[:, 1], t[:, 2]
    size = np.maximum(np.linalg.norm(b - a, axis=1), np.linalg.norm(c - a, axis=1))
    size = np.maximum(size, np.linalg.norm(c - b, axis=1))
    # Enough points on each triangle that none slips between two cells.
    count = np.minimum(np.ceil(size / 0.12).astype(int) + 1, 2500)
    for n in np.unique(count):
        some = count == n
        # Long ones are cut to the band first.
        for tri in np.array_split(np.nonzero(some)[0], max(1, int(some.sum()) * n * n // 8_000_000)):
            i, j = np.meshgrid(np.arange(n + 1), np.arange(n + 1), indexing='ij')
            ok = i + j <= n
            u, v = (i[ok] / n).astype(np.float32), (j[ok] / n).astype(np.float32)
            p = a[tri][:, None] + u[None, :, None] * (b - a)[tri][:, None] + v[None, :, None] * (c - a)[tri][:, None]
            p = p.reshape(-1, 3)
            k = np.floor((p - [west, bottom, near]) / [cell, bin_, cell]).astype(np.int64)
            good = (k >= 0).all(1) & (k < [across, bins, deep]).all(1)
            k = k[good]
            full[(k[:, 0] * deep + k[:, 2]) * bins + k[:, 1]] = True


def flood(full, starts):
    tall = round(head / bin_)
    # Free headroom above a bin, skipping the thickness of the floor itself.
    skip = 3
    total = np.cumsum(np.pad(full, ((0, 0), (0, 0), (1, tall + skip))), axis=2, dtype=np.int32)
    clear = total[:, :, skip + 1 + tall - skip + np.arange(bins)] - total[:, :, skip + 1 + np.arange(bins)] == 0
    stand = full & clear
    height = np.full((across, deep), np.nan, np.float32)
    queue = deque()
    reach = round(step / bin_)

    def enter(i, j, k):
        lo, hi = max(0, k - reach), min(bins, k + reach + 1)
        found = np.nonzero(stand[i, j, lo:hi])[0]
        if len(found):
            height[i, j] = bottom + (lo + found[-1] + 1) * bin_
            queue.append((i, j, lo + found[-1]))

    for i, j, k in starts:
        enter(i, j, k)
    street = round((-0.2 - bottom) / bin_)
    while queue:
        i, j, k = queue.popleft()
        # The street itself is walked by other rules. Reach a little way into it.
        if k > street and np.isfinite(height[max(0, i - 34) : i + 35, max(0, j - 34) : j + 35]).any():
            low = height[max(0, i - 34) : i + 35, max(0, j - 34) : j + 35]
            if not (np.nan_to_num(low, nan=9) < -0.2).any():
                continue
        for di, dj in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            a, b = i + di, j + dj
            if 0 <= a < across and 0 <= b < deep and np.isnan(height[a, b]):
                enter(a, b, k)
    # Where a walk at street level runs over the quay, the visitor is on top.
    over = deque(zip(*np.nonzero(height > -0.3)))
    lowest = round((-0.3 - bottom) / bin_)
    while over:
        i, j = over.popleft()
        k = round((height[i, j] - bottom) / bin_) - 1
        for di, dj in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            a, b = i + di, j + dj
            if not (0 <= a < across and 0 <= b < deep) or not height[a, b] < -1:
                continue
            lo, hi = max(lowest, k - reach), min(bins, k + reach + 1)
            found = np.nonzero(stand[a, b, lo:hi])[0]
            if len(found):
                height[a, b] = bottom + (lo + found[-1] + 1) * bin_
                over.append((a, b))
    return height


def disc(r):
    n = int(np.ceil(r / cell))
    return [(i, j) for i in range(-n, n + 1) for j in range(-n, n + 1) if (i * i + j * j) * cell * cell <= r * r]


def shift(a, i, j, empty):
    out = np.full_like(a, empty)
    s = lambda n, d: (slice(max(0, d), n + min(0, d)), slice(max(0, -d), n + min(0, -d)))
    (p, q), (r, t) = s(a.shape[0], i), s(a.shape[1], j)
    out[p, r] = a[q, t]
    return out


out = {'cell': cell, 'west': west, 'near': near, 'across': across, 'deep': deep, 'base': bottom, 'rise': bin_}
pictures = []
for side, name in ((1, 'south'), (-1, 'north')):
    full = fill(side)
    starts = []
    for x, s, v, y in seeds:
        if s == side:
            starts.append((round((x - west) / cell), round((v - near) / cell), round((y - bottom) / bin_)))
    height = flood(full, starts)
    on = np.isfinite(height)
    room = on.copy()
    for i, j in disc(body):
        room &= shift(on, i, j, False)
    # The bridge and its head have rules of their own, in src/model.ts. The
    # passages below them stay shut, since one place has only one floor there.
    x = np.abs(west + (np.arange(across) + 0.5) * cell)[:, None]
    inland = near + (np.arange(deep) + 0.5) * cell
    height[(x < 19.4) | ((x < 28) & (inland < 71) & (height > -0.3))] = np.nan
    room &= np.isfinite(height)
    # The floor runs on past the edge of the walk, for the average under a stride.
    floor = height.copy()
    for _ in range(2):
        for i, j in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            near_by = shift(floor, i, j, np.nan)
            floor = np.where(np.isnan(floor), near_by, floor)
    level = np.where(np.isfinite(floor), np.clip(np.round((np.nan_to_num(floor) - bottom) / bin_), 0, 254).astype(int) + 1, 0)
    code = level * 2 + room
    runs = []
    flat = code.reshape(-1)
    cuts = np.nonzero(np.diff(flat))[0] + 1
    edges = np.concatenate([[0], cuts, [len(flat)]])
    for a, b in zip(edges[:-1], edges[1:]):
        runs += [int(flat[a]), int(b - a)]
    out[name] = runs
    print(name, 'walkable m2', room.sum() * cell**2, 'lowest', np.nanmin(height), 'highest', np.nanmax(height), 'runs', len(runs) // 2)
    pictures.append((full, height, room))

json.dump(out, open('src/quayWalk.json', 'w'), separators=(',', ':'))
for a in sys.argv:
    if a.startswith('--picture='):
        from PIL import Image

        rows = []
        for full, height, room in pictures:
            body_ = full[:, :, round(0.3 / bin_) + 24 : round(1.9 / bin_) + 24].any(2)
            rgb = np.full((across, deep, 3), 235, np.uint8)
            rgb[body_] = (120, 120, 120)
            h = np.nan_to_num((height - bottom) / 7.2)
            rgb[np.isfinite(height)] = (255, 190, 120)
            shade = (np.stack([90 + 120 * h, 200 - 60 * h, 120 + 100 * h], 2)).astype(np.uint8)
            rgb[room] = shade[room]
            rows.append(rgb.transpose(1, 0, 2))
        rows[1] = rows[1][::-1]
        img = np.concatenate([rows[1], np.zeros((4, across, 3), np.uint8), rows[0]])
        Image.fromarray(img).resize((across * 2, img.shape[0] * 2), 0).save(a.split('=')[1])
