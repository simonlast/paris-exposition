"""Lists the surfaces whose brightness jumps from one step of a walk to the next (tools/jumps.mjs).

    python3 tools/jumps.py <folder> <way>

Each point of the scene is followed through all steps by where it stands, so what moves past isn't taken for a
change. Its brightness is the mean of a small patch, or the grain of a stone would count. A jump is a step that is
far larger than what the point does before and after it. Restless is what goes to and fro without getting anywhere.
Writes <way>-jumps.json, a picture with both marked, and strips of the worst places.
"""
import json
import sys
from os.path import join

import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import uniform_filter

SIDE, EVERY, PLACE = 9, 3, .6


def main(folder, way):
    told = json.load(open(join(folder, way + '.json')))
    w, h, many = told['w'], told['h'], len(told['steps'])
    grey, points, colours = [], [], []
    for k in range(many):
        c = np.fromfile(join(folder, f'{way}-colour-{k:03}.bin'), np.uint8).reshape(h, w, 4)[..., :3]
        colours.append(c)
        grey.append(uniform_filter(c @ np.float32([.21, .72, .07]), SIDE))
        points.append(np.fromfile(join(folder, f'{way}-points-{k:03}.bin'), np.float32).reshape(h, w, 4))
    to = [np.float32(m).reshape(4, 4).T for m in told['to']]
    eyes = np.float32(told['eyes'])
    # Points are taken from three steps, as what comes into view later has none in the first.
    found = []
    for anchor in sorted({0, many // 2, many - 1}):
        at = points[anchor][SIDE:-SIDE:EVERY, SIDE:-SIDE:EVERY].reshape(-1, 4)
        at = at[at[:, 3] > 0]
        light = np.full((many, len(at)), np.nan, np.float32)
        for k in range(many):
            p = at @ to[k].T
            u, v = ((p[:, :2] / p[:, 3:] * .5 + .5) * [w, h]).T
            ok = (p[:, 3] > .1) & (u > SIDE) & (v > SIDE) & (u < w - SIDE - 1) & (v < h - SIDE - 1)
            i, j = v[ok].astype(int), u[ok].astype(int)
            own = np.linalg.norm(at[ok, :3] - eyes[k], axis=1)
            # The whole patch has to lie on one surface, or an edge that moves across it counts.
            near = [np.linalg.norm(points[k][i + a, j + b, :3] - eyes[k], axis=1) for a, b in ((-4, -4), (-4, 4), (4, -4), (4, 4), (0, 0))]
            flat = np.all([abs(n - own) < .05 * own + .05 for n in near], 0)
            light[k, np.nonzero(ok)[0][flat]] = grey[k][i[flat], j[flat]]
        step = np.diff(light, axis=0)
        seen = np.isfinite(step).sum(0)
        good = seen > 5
        at, light, step = at[good], light[:, good], step[:, good]
        size = abs(step)
        usual = np.nanmedian(size, 0)
        k = np.nanargmax(np.where(np.isfinite(size), size, -1), 0)
        jump = size[k, np.arange(len(at))] - 3 * usual
        # The grain of a wall under a coarse grid of dots gives a little with every step: only what is over it counts.
        away = np.nansum(np.maximum(size - 4, 0), 0) - np.maximum(np.nanmax(light, 0) - np.nanmin(light, 0), 0) * .5
        found += [(*at[n, :3], jump[n], k[n] + 1, away[n], np.nanmin(light[:, n]), np.nanmax(light[:, n])) for n in np.nonzero((jump > 6) | (away > 12))[0]]
    found = np.float32(found).reshape(-1, 8)
    # What lies close together is one place.
    cells = {}
    for row in found:
        cells.setdefault(tuple(np.floor(row[:3] / PLACE).astype(int)), []).append(row)
    places = []
    for rows in cells.values():
        rows = np.array(rows)
        if len(rows) < 4:
            continue
        top = rows[rows[:, 3].argmax()]
        steps, times = np.unique(rows[:, 4], return_counts=True)
        places.append(dict(at=[round(float(x), 2) for x in np.median(rows[:, :3], 0)], points=len(rows), jump=round(float(np.percentile(rows[:, 3], 80)), 1),
                           step=int(steps[times.argmax()]), restless=round(float(np.percentile(rows[:, 5], 80)), 1), dark=round(float(top[6])), bright=round(float(top[7]))))
    places.sort(key=lambda p: -(p['jump'] + .15 * p['restless']) * p['points'] ** .5)
    json.dump(places, open(join(folder, way + '-jumps.json'), 'w'), indent=1)
    print(way, len(found), 'points,', len(places), 'places')
    for p in places[:25]:
        print(p)
    steps, times = np.unique(found[found[:, 3] > 6, 4], return_counts=True)
    print('points that jump, by step:', dict(zip(steps.astype(int).tolist(), times.tolist())))
    draw(folder, way, places, colours, to, w, h)


def draw(folder, way, places, colours, to, w, h):
    def spot(p, k):
        q = to[k] @ np.float32([*p, 1])
        return (q[0] / q[3] * .5 + .5) * w, (.5 - q[1] / q[3] * .5) * h
    last = Image.fromarray(colours[len(colours) // 2][::-1])
    pen = ImageDraw.Draw(last)
    for n, p in enumerate(places[:25]):
        x, y = spot(p['at'], len(colours) // 2)
        pen.ellipse((x - 9, y - 9, x + 9, y + 9), outline=(255, 30, 20), width=2)
        pen.text((x + 10, y - 6), str(n), fill=(255, 30, 20))
    last.save(join(folder, way + '-marked.jpg'), quality=90)
    size, rows = 160, places[:6]
    sheet = Image.new('RGB', (9 * size, max(1, len(rows)) * size))
    for r, p in enumerate(rows):
        for c in range(9):
            k = min(max(p['step'] - 4, 0), len(colours) - 9) + c
            x, y = spot(p['at'], k)
            one = Image.fromarray(colours[k][::-1]).crop((int(x) - 40, int(y) - 40, int(x) + 40, int(y) + 40)).resize((size - 2, size - 2), 0)
            ImageDraw.Draw(one).text((3, 3), str(k), fill=(255, 30, 20))
            sheet.paste(one, (c * size, r * size))
    sheet.save(join(folder, way + '-strips.jpg'), quality=92)


if __name__ == '__main__':
    given = [a for a in sys.argv[1:] if not a.startswith('--')]
    main(*given)
