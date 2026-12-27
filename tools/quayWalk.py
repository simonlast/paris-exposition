"""Where a visitor can stand below the street: the river stairs, both low quays
and the gangways. Writes src/baked/quayWalk.json, read by src/world/quayFloor.ts.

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
west, east = -240, 326
# Metres inland from the middle of the river, along lines parallel to its banks.
near, far = 40.0, 86.0
bottom, top, bin_ = -7.0, 2.6, 0.04
step, head, body = 0.32, 1.9, 0.25
# How far either side of the bridge the lower floor is kept apart.
under = 45
# On open paving: x, bank, metres from the middle of the river, height.
seeds = [(-60, 1, 60, -6.05), (60, 1, 60, -6.05), (-36, -1, 60, -5.95), (-150, -1, 63, -5.98), (40, -1, 60, -5.97)]

# A raised deck that hides the quay below it: a visitor walks on top.
decks = [(-148.2, 1, 67.5, -2.85)]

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


def flood(full, starts, ceiling=top, raised=()):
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
        lo, hi = max(0, k - reach), min(bins, k + reach + 1, round((ceiling - bottom) / bin_))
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
    # From a deck, down its stairs until they meet the quay.
    for i, j, k in raised:
        height[i, j] = bottom + (k + 1) * bin_
    over = deque((i, j) for i, j, _ in raised)
    while over:
        i, j = over.popleft()
        k = round((height[i, j] - bottom) / bin_) - 1
        for di, dj in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            a, b = i + di, j + dj
            if not (0 <= a < across and 0 <= b < deep):
                continue
            lo = max(0, k - reach)
            found = np.nonzero(stand[a, b, lo : k + reach + 1])[0]
            if len(found):
                found = bottom + (lo + found[-1] + 1) * bin_
                if not height[a, b] > found - 0.1:
                    height[a, b] = found
                    over.append((a, b))
    return height


def brink(height):
    """Beside a drop from a deck there is no room, above or below."""
    drop = np.zeros(height.shape, bool)
    for i, j in disc(body):
        drop |= np.abs(height - shift(height, i, j, np.nan)) > 1.5
    return drop


def disc(r):
    n = int(np.ceil(r / cell))
    return [(i, j) for i in range(-n, n + 1) for j in range(-n, n + 1) if (i * i + j * j) * cell * cell <= r * r]


def roomy(on):
    """Where a body fits, without the ledges and corners that nothing leads to."""
    room = on.copy()
    for i, j in disc(body):
        room &= shift(on, i, j, False)
    done = np.zeros_like(room)
    for start in zip(*np.nonzero(room)):
        if done[start]:
            continue
        done[start] = True
        piece = [start]
        for i, j in piece:
            for a, b in ((i + 1, j), (i - 1, j), (i, j + 1), (i, j - 1)):
                if 0 <= a < across and 0 <= b < deep and room[a, b] and not done[a, b]:
                    done[a, b] = True
                    piece.append((a, b))
        if len(piece) * cell**2 < 150:
            if len(piece) * cell**2 > 2:
                print('shut', round(len(piece) * cell**2), 'm2 near', west + start[0] * cell, near + start[1] * cell)
            room[tuple(np.transpose(piece))] = False
    return room


def runs_of(height, room):
    # The floor runs on past the edge of the walk, for the average under a stride.
    # Further from where anyone can stand, a height serves nobody.
    close = np.zeros_like(room)
    for i, j in disc(1):
        close |= shift(room, i, j, False)
    floor = np.where(close, height, np.nan)
    for _ in range(2):
        for i, j in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            near_by = shift(floor, i, j, np.nan)
            floor = np.where(np.isnan(floor), near_by, floor)
    level = np.where(np.isfinite(floor), np.clip(np.round((np.nan_to_num(floor) - bottom) / bin_), 0, 254).astype(int) + 1, 0)
    flat = (level * 2 + room).reshape(-1)
    cuts = np.nonzero(np.diff(flat))[0] + 1
    edges = np.concatenate([[0], cuts, [len(flat)]])
    return [int(n) for a, b in zip(edges[:-1], edges[1:]) for n in (flat[a], b - a)]


def off_rails(height):
    """Take away what is too narrow to walk on: the walker also climbs along the
    stay of a railing and then balances on top of it."""
    low = np.where(np.isfinite(height), height, np.inf)
    for i, j in disc(body):
        low = np.fmin(low, shift(np.where(np.isfinite(height), height, np.inf), i, j, np.inf))
    opened = low.copy()
    for i, j in disc(body):
        opened = np.fmax(opened, shift(np.where(np.isfinite(low), low, -np.inf), i, j, -np.inf))
    return np.where(height - opened > step, np.nan, height)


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
    if side < 0:
        # Behind the open leaves of the north gate lies only a dark backdrop. See
        # gateReveal in src/places/quays/northQuay.ts for its frame.
        dx = west + (np.arange(across) + 0.5)[:, None] * cell + 30.94
        dz = -(near + (np.arange(deep) + 0.5) * cell) - 0.1 * (dx - 30.94) + 68.15
        turn = np.radians(-50)
        aside, into = dx * np.cos(turn) - dz * np.sin(turn), dx * np.sin(turn) + dz * np.cos(turn)
        full[(abs(aside) < 1.9) & (into < -0.6) & (into > -8.6)] = True
    starts = []
    for x, s, v, y in seeds:
        if s == side:
            starts.append((round((x - west) / cell), round((v - near) / cell), round((y - bottom) / bin_)))
    raised = [
        (round((x - west) / cell), round((v - near) / cell), round((y - bottom) / bin_) - 1)
        for x, s, v, y in decks
        if s == side
    ]
    height = off_rails(flood(full, starts, raised=raised))
    on = np.isfinite(height)
    for i, _, _ in raised:
        about = slice(i - 140, i + 60)
        on[about] &= ~brink(height[about])
    room = roomy(on)
    # The bridge and its head have rules of their own, in src/world/model.ts.
    x = np.abs(west + (np.arange(across) + 0.5) * cell)[:, None]
    inland = near + (np.arange(deep) + 0.5) * cell
    height[(x < 19.4) | ((x < 28) & (inland < 71) & (height > -0.3))] = np.nan
    room &= np.isfinite(height)
    runs = out[name] = runs_of(height, room)
    # The lower floor alone, where the bridge and the street pass over it.
    low = off_rails(flood(full, starts, -1))
    fits = roomy(np.isfinite(low)) & (x < under)
    low[np.broadcast_to(x > under + 1, low.shape)] = np.nan
    out[name + 'Under'] = runs_of(low, fits)
    print(name, 'walkable m2', room.sum() * cell**2, 'lowest', np.nanmin(height), 'highest', np.nanmax(height), 'runs', len(runs) // 2)
    pictures += [(full, height, room), (full, low, fits)]

json.dump(out, open('src/baked/quayWalk.json', 'w'), separators=(',', ':'))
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
        # One bank above the other, first the whole walk, then the lower floor alone.
        rows = [rows[2][::-1], rows[0], rows[3][::-1], rows[1]]
        img = np.concatenate([r for row in rows for r in (row, np.zeros((4, across, 3), np.uint8))])
        Image.fromarray(img).resize((across * 2, img.shape[0] * 2), 0).save(a.split('=')[1])
