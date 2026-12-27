"""Give a marble lifted from a photograph back the threads that are too fine for it.

A plate holds a post in 50 to 100 pixels: its grey drifts are there, but the fine dark
threads that run through them are blurred into spots. `threads` keeps the drifts, softer,
and lays a net of thin, broken threads where the plate is dark. They run steeply, as in
A45489 and A46163S. Their exact course is inferred.
"""
import cv2
import numpy as np


def _dice(x, y):
    x, y = np.modf(x * .1031)[0], np.modf(y * .1030)[0]
    d = x * (y + 33.33) + y * (x + 33.33)
    x, y = x + d, y + d
    return np.modf((x + y) * x)[0]


def noise(x, y):
    i, j = np.floor(x), np.floor(y)
    f, g = x - i, y - j
    f, g = f * f * (3 - 2 * f), g * g * (3 - 2 * g)
    top = _dice(i, j) * (1 - f) + _dice(i + 1, j) * f
    foot = _dice(i, j + 1) * (1 - f) + _dice(i + 1, j + 1) * f
    return top * (1 - g) + foot * g


def step(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def threads(stone, metre, spans, scale=3, soft=.8, seed=1, lean=17, deep=.9):
    """`stone` is linear, `metre` its pixels to a metre. `spans` are the blocks as
    (x0, x1, y0, y1), each sawn from another place. `soft` is what is left of the drifts."""
    h, w = stone.shape[:2]
    grey = stone.mean(2)
    # Lift the drifts toward the pale stone round them, and smooth what the plate's grain left.
    calm = cv2.GaussianBlur(stone.astype('f4'), (0, 0), 2.2, borderType=cv2.BORDER_REFLECT)
    pale = np.percentile(calm.reshape(-1, 3), 80, 0)
    calm = pale + (calm - pale) * soft
    dark = cv2.GaussianBlur(grey, (0, 0), 5, borderType=cv2.BORDER_REFLECT)
    dark = 1 - step(*np.percentile(dark, (8, 75)), dark)
    big = lambda a: cv2.resize(a.astype('f4'), (w * scale, h * scale), interpolation=cv2.INTER_CUBIC)
    calm, dark = big(calm), np.clip(big(dark), 0, 1)
    px = 1 / (metre * scale)
    v, u = np.mgrid[0:h * scale, 0:w * scale] * px
    own = np.zeros((h * scale, w * scale))
    for k, (x0, x1, y0, y1) in enumerate(spans):
        own[y0 * scale:y1 * scale, x0 * scale:x1 * scale] = k + 1
    a = np.radians(lean)
    x, y = np.cos(a) * u - np.sin(a) * v, np.sin(a) * u + np.cos(a) * v
    x, y = x + 40 + 7.3 * (own + 13 * seed), y + 40 + 3.1 * own
    x = x + .10 * (noise(x * 3.5, y * 1.6) - .5) + .022 * (noise(x * 15, y * 7) - .5) + .006 * (noise(x * 50 + 3, y * 28) - .5)

    def seam(shift, each, wide, flat, part, at):
        value = noise((x + shift) * each, y * each * flat) - .5
        gy, gx = np.gradient(value, px)
        # A block's edge is no thread.
        d = np.abs(value) / np.clip(np.hypot(gx, gy), each * .3, each * 3)
        line = (1 - step(.3 * wide, wide + .6 * px, d)) * wide / (wide + .3 * px)
        return line * step(.36, .58, noise((x + at) * part, y * part * .3))

    near = .18 + .82 * dark
    net = np.maximum.reduce([
        seam(0, 5, .0030, .16, 8, 20) * step(.35, .6, noise(x * 3 + 70, y * 1.6)),
        .9 * seam(5, 13, .0022, .18, 17, 4),
        .75 * seam(11, 28, .0015, .24, 30, 9),
        .55 * seam(23, 55, .0010, .40, 50, 1)]) * near
    # Beside a thread the stone is stained a little.
    halo = cv2.GaussianBlur(net.astype('f4'), (0, 0), .006 / px)
    cloud = noise(x * 22, y * 9) * .5 + noise(x * 60, y * 28) * .3 + noise(x * 150, y * 90) * .2 - .5
    out = calm * (1 + .16 * cloud * (.4 + .6 * dark))[..., None]
    ink = np.float32([.165, .150, .145])
    out = out + (.75 * out + .25 * ink - out) * np.clip(3 * halo, 0, 1)[..., None]
    out = out + (ink - out) * np.clip(deep * net, 0, 1)[..., None]
    return out.astype('f4')
