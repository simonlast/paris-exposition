"""Traced light as the walk shows it, in the bytes of a tile."""
import json, os, numpy as np
grid = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../src/bounceGrid.json')))
SUN, SKY = np.array(grid['sun'], 'f4'), np.array(grid['sky'], 'f4')
top = 4.
L = np.array([.2126, .7152, .0722], 'f4')
def mix(a, b, t): return a * (1 - t) + b * t
def plain_sky(c): return mix(c, (c @ L)[..., None], .15)
def plain_bounce(c):
    g = np.clip((c[..., 1] / np.maximum(1e-5, .5 * (c[..., 0] + c[..., 2])) - 1) / .3, 0, 1); g = g * g * (3 - 2 * g)
    return mix(c, (c @ L)[..., None] * np.array([1.07, .99, .89], 'f4'), np.maximum(.75 * g, .75)[..., None])
def looks(T):
    """Share of the sun, light of the sky and of the bounces (7 numbers): root of the light, and the sun."""
    E = np.maximum(0, plain_sky(T[..., 1:4] * SKY) + plain_bounce(T[..., 4:7] * SUN))
    A = np.concatenate([np.sqrt(np.clip(E / top, 0, 1)), np.clip(T[..., :1], 0, 1)], -1)
    return (A * 255 + .5).astype('u1')
