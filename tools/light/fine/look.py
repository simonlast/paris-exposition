"""Traced light as the walk shows it, in the bytes of a tile."""
import json, os, numpy as np
grid = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../src/baked/bounceGrid.json')))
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
def light(E):
    """The light of a white sky and of a white sun's bounces (6 numbers) in the unit of the one look: 1 is the
    open sky on level ground. Colours of sky and sun as `dayLight` in src/light/look.ts gives them for the walk."""
    back = E[..., 3:6] * WALK_SUN
    # On the plates the shade of a road has as much red as blue. As traced it came out a quarter too red, so
    # what the ground and the walls throw back keeps half of its colour.
    back = mix(back, (back @ L)[..., None], .5)
    return np.maximum(0, E[..., :3] * WALK_SKY / OPEN + back)
WALK_SUN, WALK_SKY = np.array([5.312, 4.639, 3.679], 'f4'), np.array([.909, 1., 1.172], 'f4')
# The traced sky is brighter around the sun, and gives this much on level ground: 1 + .51 * 2/3 of the sun's height.
OPEN = 1.231
