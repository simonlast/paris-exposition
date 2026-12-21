"""Rebuild the tree atlas from the repository root with python tools/foliage.py LeafSet024_2K-PNG.zip.
Get the CC0 archive from https://ambientcg.com/view?id=LeafSet024.

Branch fans and warm, speckled upper surfaces use A45534 and A45420S as
visual guides. No samples from the photographs are included in the texture.
"""
import random
import sys
from math import cos, pi, sin
from pathlib import Path

import numpy as np
from leaves import branch, cutout, samples
from PIL import Image, ImageDraw
from scipy.ndimage import gaussian_filter

rng = random.Random(1925)
uniform = rng.uniform
N = 512


def spray(rows, radius):
    # Normalized coordinates. Each branch starts at bottom centre.
    side = N * 3
    tile = Image.new('RGBA', (side, side))
    pen = ImageDraw.Draw(tile)
    out = []

    def twig(a, b, w):
        pen.line((a, b), (83, 72, 41), max(1, round(w * side)))

    def cluster(p, angle, size, tone):
        # Five to seven leaflets share a petiole, with raised midribs.
        n = rng.choice([2, 3])
        for k in range(-n, n + 1):
            az = angle + k * (1.65 / n) + uniform(-.11, .11)
            r = side * size * (1 - .4 * abs(k / n)) * uniform(.84, 1.1)
            dx, dy = sin(az) * r, cos(az) * r
            tint = uniform(.61, 1.33)
            def xy(s, t, dx=dx, dy=dy):
                return p[0]+dx*s-dy*t, p[1]+(.79*dy*s+dx*t)
            def green(f, tint=tint):
                v = tone * tint * f
                return tuple(int(min(255, c*v)) for c in [99, 125, 78])
            edge = [(0, 0), (.25, .097), (.6, .17), (.79, .127), (1, 0)]
            pen.polygon([xy(t, w) for t, w in edge], green(1.06))
            pen.polygon([xy(t, -w) for t, w in edge], green(.82))
            pen.line((p, xy(.94, 0)), green(1.25), max(1, int(.014*r)))
            if r > 55:
                for i in range(2, 8):
                    for d in [-1, 1]:
                        pen.line((xy(i*.1, 0), xy(.19+i*.1, .115*d)), green(1.02))

    origin = (.5*side, .97*side)
    # Layer side shoots low to high, densest at the tips.
    for i in range(rows):
        t = (i+1)/rows
        fork = (.5 + .024*sin(7*t), .91 - (.79-radius)*t)
        p = tuple(v*side for v in fork)
        twig(origin, p, .013*(1-t) + .003)
        origin = p
        reach = (.46 - radius)*sin(pi*(t*.84 + .12))**.54
        for sign in [-1, 1]:
            count = max(round(reach*rows*2.45), 1)
            for j in range(count+1):
                u = (j+uniform(.26, .9))/(count+1)
                x = fork[0] + sign*reach*u*uniform(.8, 1.08)
                y = fork[1] - .114*u + uniform(-.078, .075)
                # Crowns have successive fans and breaks at the side
                # shoots. Keep a broad middle and taper the leader.
                phase = t + .057*sign
                vigor = sin(16.1*phase + .4)
                lateral = x - fork[0]
                x = fork[0] + lateral * (1.03 + 0.34 * vigor - 1.65 * max(0,t-.67))
                y += u * (0.088 * cos(16.1*phase + .4) + .028*sign) + .05 * u * t**2
                inset = .025+1.18*radius
                x = max(inset, min(x, 1-inset))
                y = max(.03+radius, min(y, 1-inset))
                end = (x*side, y*side)
                twig(p, end, .004*(1-u)+.0018)
                p = end
                tone = uniform(.75, 1.19) * (.53 + .41*t + .16*u)
                out.append((p, sign*u + uniform(-1.25, 1.25), radius*uniform(.6, 1.25), tone))
            p = origin
    for args in out:
        cluster(*args)
    return cutout(tile, N)


def blades(leaves, *, surface=False):
    # Align the nine petioles with the centreline of the shoot mesh.
    tile = Image.new('RGBA', (3*N, 3*N))
    for i, (leaf, stalk) in enumerate(leaves):
        h = 446
        w = round(leaf.width*h/leaf.height)
        a = np.asarray(leaf.resize((w, h), Image.Resampling.LANCZOS)).copy()
        if not surface:
            a[:, :, :3] = np.clip(a[:, :, :3]*[.87, .85, .98], 0, 255)
        tile.paste(Image.fromarray(a), ((i%3)*N+N//2-round(w*stalk), (i//3)*N+28))
    return cutout(tile, N)


def bark():
    # Elongated plates separated by shallow, broken furrows.
    r = np.random.default_rng(1925)
    y, x = np.indices((N, N))
    def noise(h, w):
        a = gaussian_filter(r.normal(size=x.shape), (h, w), mode='wrap')
        return a/a.std()
    grain = noise(7, 7)*.085 + noise(3, 2)*.088 + noise(.6, .85)*.147
    warp = (x+noise(24, 15)*5+noise(4, 4)*2).astype(int) % N
    phase = noise(9, 4)[y, warp]
    lum = 1 + grain + phase*.093 - np.exp(-9*(phase+1)**2)*.28
    rgb = np.clip(lum[:, :, None]*[92, 84, 71], 0, 255).astype('uint8')
    return Image.fromarray(rgb)


if __name__ == '__main__':
    if len(sys.argv) != 2:
        raise SystemExit(__doc__)
    leaves = samples(sys.argv[1])
    atlas = Image.new('RGBA', (N*2, N*2))
    for i, tile in enumerate([spray(16, .054), branch(leaves, 8, .088, 31), branch(leaves, 4, .125, 8), bark()]):
        atlas.paste(tile, ((i%2)*N, (i//2)*N))
    atlas.quantize(256).save(Path('public/bridge/foliage.png'), optimize=True)
    blades(leaves).quantize(256).save(Path('public/bridge/blades.png'), optimize=True)
    # Use the same coverage for resampling and edge dilation. Only the colour
    # atlas owns the cutout. Store linear XY and roughness in one indexed PNG.
    relief = blades(samples(sys.argv[1], surface=True), surface=True)
    relief.convert('RGB').quantize(256).save(Path('src/leafSurface.png'), optimize=True)
