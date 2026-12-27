"""Holds finished soft light against light that was traced for every dot of a view.

    python3 tools/light/air/hold.py <folder of the page> <NAME-light.npz> ...

Mixes the cells over their levels as src/light/air.ts does. For each view it tells how far off the dots are, in stops,
and writes NAME-held.jpg into the folder: the truth, the cells, and where they are too bright (orange) or too dark
(blue). Leaves are left out, as they have light of their own. NAME-view.json beside each file has the camera.
"""
import gzip
import json
import os
import sys

import numpy as np
from PIL import Image
from scipy.ndimage import map_coordinates

from air import BLOCK, STEPS
from place import LUMA, coloured

RIGHT = 2  # Every second dot is enough.


def unpacked(data, wide, high, deep):
    """Undoes `bytes_of`. All cells of one x + y + z only need those of the sum before."""
    given = np.frombuffer(data, 'u1').reshape(8, deep, high, wide)
    z, y, x = (a.ravel() for a in np.indices((deep, high, wide)))
    order = np.argsort(x + y + z, kind='stable')
    cuts = np.searchsorted((x + y + z)[order], np.arange(wide + high + deep - 1))
    out = np.zeros((8, deep + 1, high + 1, wide + 1), 'u1')
    for k in np.split(order, cuts[1:]):
        a, b, c = z[k], y[k], x[k]
        before = np.sort(np.stack([out[:, a + 1, b + 1, c], out[:, a + 1, b, c + 1], out[:, a, b + 1, c + 1]]), 0)
        out[:, a + 1, b + 1, c + 1] = given[:, a, b, c] + before[1]
    return (out[:, 1:, 1:, 1:].transpose(3, 2, 1, 0) / STEPS).astype('f4')


def view(file):
    """The dots of a view: where they lie, the way they face, how far off, which count, and their light."""
    z, told = np.load(file), json.load(open(file.replace('-light.npz', '-view.json')))
    r, eye = told['ray'], np.array(told['view']['at'])
    yaw, pitch = np.radians(told['view']['turn'][:2])
    ahead = np.array([np.sin(yaw) * np.cos(pitch), np.sin(pitch), -np.cos(yaw) * np.cos(pitch)])
    right = np.array([np.cos(yaw), 0, np.sin(yaw)])
    up = np.cross(right, ahead)
    h, w = z['far'].shape
    x, y = np.meshgrid(np.arange(w), np.arange(h))
    d = ahead + ((x + .5) / w * r[0] + r[2])[..., None] * right - ((y + .5) / h * r[1] + r[3])[..., None] * up
    d /= np.linalg.norm(d, axis=-1, keepdims=True)
    P = eye + d * z['far'][..., None]

    def slope(axis):
        a = np.diff(P, axis=axis, append=np.take(P, [-1], axis))
        b = np.roll(a, 1, axis)
        return np.where((np.linalg.norm(a, axis=-1) < np.linalg.norm(b, axis=-1))[..., None], a, b)

    N = np.cross(slope(1), slope(0))
    N /= np.maximum(np.linalg.norm(N, axis=-1, keepdims=True), 1e-12)
    N *= np.where((N * d).sum(-1) > 0, -1, 1)[..., None]
    light = coloured(*(np.nan_to_num(z[k].astype('f4')) for k in ('sky', 'back')))
    fine = np.isfinite(P).all(-1) & (z['far'] < 200) & ~z['ready'] & ~z['leaf'] & (light @ LUMA > 1e-4)
    P, N, far, fine, light = (a[::RIGHT, ::RIGHT] for a in (P, N, z['far'], fine, light))
    return eye, np.where(fine[..., None], P, 0), np.where(fine[..., None], N, 0), far, fine, light


def lit(folder, eye, P, N):
    """The light on these points, and what share of it the cells know."""
    start = gzip.open(folder + '/air.gz').read()
    long = int.from_bytes(start[:4], 'little')
    head = json.loads(start[4:4 + long])
    file = open(f"{folder}/{head['file']}", 'rb').read()
    blocks = {(level, i, j): file[a:b] for level, i, j, a, b in head['blocks']}
    ease = lambda a, b, v: (lambda t: t * t * (3 - 2 * t))(np.clip((v - a) / (b - a), 0, 1))
    away = np.maximum(abs(P[..., 0] - eye[0]), abs(P[..., 2] - eye[2]))
    total, left = np.zeros((*away.shape, 8), 'f4'), np.ones(away.shape, 'f4')
    for level, cell in enumerate(head['cells']):
        at = (P + N * .5 * cell - [0, head['low'], 0]) / cell
        if level < len(head['cells']) - 1:
            i, j = (int(eye[k] // (BLOCK * cell)) - 2 for k in (0, 2))
            cells = np.zeros((5 * BLOCK, BLOCK, 5 * BLOCK, 8), 'f4')
            for a in range(5):
                for b in range(5):
                    if (level, i + a, j + b) in blocks:
                        plain = gzip.decompress(blocks[level, i + a, j + b])
                        cells[a * BLOCK:(a + 1) * BLOCK, :, b * BLOCK:(b + 1) * BLOCK] = unpacked(plain, BLOCK, BLOCK, BLOCK)
            here = (1 - ease(1.5 * BLOCK, 2 * BLOCK, away / cell)) * (1 - ease(BLOCK - 2, BLOCK - .5, at[..., 1]))
            at = at - [i * BLOCK, 0, j * BLOCK]
        else:
            cells, here = unpacked(start[4 + long:], 5 * BLOCK, BLOCK, 5 * BLOCK), 1.
        at[..., 1] = np.clip(at[..., 1], .5, BLOCK - .5)
        got = np.stack([map_coordinates(cells[..., k], np.moveaxis(at - .5, -1, 0), order=1, mode='grid-wrap') for k in range(8)], -1)
        total += (left * here)[..., None] * got
        left = left * (1 - here * got[..., 3])
    light, way = total[..., :4] / np.maximum(total[..., 3:4], 1e-3), total[..., 4:] / np.maximum(1 - left, .02)[..., None]
    hue = np.clip(light[..., 1:3] + ((way[..., 3] - .5) * .5 * N[..., 1])[..., None] * [-.5, 1], 0, 1) * 2.5
    colour = np.stack([hue[..., 0], (1 - hue @ LUMA[[0, 2]]) / LUMA[1], hue[..., 1]], -1)
    side = np.maximum(.08, 1 + 2 * ((way[..., :3] * 2 - 1) * N).sum(-1))
    return colour * (2 ** (light[..., 0] * 12 - 9) * side)[..., None], 1 - left


def main(folder, *files):
    for file in files:
        name = os.path.basename(file).removesuffix('-light.npz')
        eye, P, N, far, ok, true = view(file)
        got, known = lit(folder, eye, P, N)
        ok &= known > .98
        off = np.log2(np.maximum(got @ LUMA, 1e-4) / np.maximum(true @ LUMA, 1e-4))
        warm = lambda c: np.log2(np.maximum(c[ok][:, 0], 1e-4) / np.maximum(c[ok][:, 2], 1e-4))
        print(f'{name}: {ok.mean():.0%} of the dots, middle {np.median(off[ok]):+.2f} stops,',
              f'{(abs(off[ok]) > .5).mean():.1%} over half a stop, {(abs(off[ok]) > .25).mean():.1%} over a quarter,',
              'red to blue', np.percentile(warm(got) - warm(true), [5, 50, 95]).round(2))
        for a, b in ((0, 4), (4, 8), (8, 20), (20, 60), (60, 200)):
            some = ok & (far >= a) & (far < b)
            if some.sum() > 500:
                print(f'   {a} to {b} m: {(abs(off[some]) > .5).mean():.1%}', np.percentile(off[some], [5, 50, 95]).round(2))
        film = lambda c: 255 * np.clip(np.where(ok[..., None], c, 0) * .35 / np.median((true @ LUMA)[ok]), 0, 1) ** (1 / 2.2)
        bad = np.where(ok, np.clip(off / 1.5, -1, 1), 0)
        wrong = np.where(ok[..., None], np.stack([.5 + bad * .5, .5 - abs(bad) * .2, .5 - bad * .5], -1) * 255, 0)
        Image.fromarray(np.vstack([film(true), film(got), wrong]).astype('u1')).save(f'{folder}/{name}-held.jpg', quality=88)


if __name__ == '__main__':
    main(*sys.argv[1:])
