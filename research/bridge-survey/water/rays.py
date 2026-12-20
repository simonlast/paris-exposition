"""A73764X water diagnostic. Frozen M19 inputs, no renderer or data files required."""
import argparse

import numpy as np
from scipy.spatial.transform import Rotation
from scipy.special import ndtr

EYE = np.array([-225., 1.72, 38.436247])
WATER = -8.
WINDOWS = [(371, 396), (422, 447), (545, 570)]
ROT = Rotation.from_euler('YXZ', [-90.278225, -.041453, .302262], degrees=True)
FOCAL = 349.5 / np.tan(np.deg2rad(22.279545) / 2)
# Sobel component rms with bilinear interpolation of uncorrelated heights.
SOBEL = .25 * np.sqrt((2 / 3) * (2 / 3 + 2 / 9))


def rays(u, v):
    q = np.column_stack((u - 471, 349.5 - v - 699 * .006836, np.full_like(u, -FOCAL)))
    d = ROT.apply(q)
    d /= np.linalg.norm(d, axis=1)[:, None]
    p = EYE + (WATER - EYE[1]) * d / d[:, 1, None]
    assert np.all(d[:, 1] < 0) and np.all(d[:, 0] > 0)
    assert np.all(np.abs(p[:, 2] + .1 * p[:, 0]) < 56)
    d[:, 1] *= -1
    return p, d


def smooth(t):
    t = np.clip(t, 0, 1)
    return t * t * (3 - 2 * t)


def variance(p, d):
    x, _, z = p.T
    bank = 1 - smooth((np.abs(z + .1 * x) - 42) / 14)
    wind = smooth((np.abs(x + 5) - 12) / 27)
    shelter = (.4 + .6 * bank) * (.64 + .36 * wind) * (.55 + .84 * .5)
    axis = d[:, [0, 2]] / np.linalg.norm(d[:, [0, 2]], axis=1)[:, None]

    def band(direction, width, height, amplitude):
        k = (axis @ direction) ** 2
        return (SOBEL * amplitude) ** 2 * (k + (1 - k) * (width / height) ** 2)

    return (band([-.995037, .099504], 69, 103, .082)
            + band([-.932, .3625], 18, 30, .159 * shelter)
            + band([-.56, -.8285], 3.8, 5.9, .148 * shelter))


def fresnel(c):
    t = np.sqrt(1 - .5625 * (1 - c * c))
    return .5 * (((c - .75 * t) / (c + .75 * t)) ** 2 + ((.75 * c - t) / (.75 * c + t)) ** 2)


def smith(c, sigma):
    a = np.maximum(c, 1e-10) / (np.sqrt(1 - c * c) * sigma)
    return np.exp(-.5 * a * a) / (a * np.sqrt(2 * np.pi)) - ndtr(-a)


def integral(mu, sigma):
    mu, sigma = mu[:, None], sigma[:, None]
    # Projected Gaussian slopes. The first visible facet distribution must integrate to 1.
    t = np.linspace(-5, 5, 401)[None, :]
    pdf = .025 * np.exp(-.5 * t * t) / np.sqrt(2 * np.pi)
    tilt = np.arctan(t * sigma)
    c = np.maximum(0, np.sin(np.arcsin(mu) + tilt))
    r = np.sin(np.arcsin(mu) + 2 * tilt)
    area = c / (np.cos(tilt) * mu)
    g = 1 + smith(mu, sigma)
    np.testing.assert_allclose((pdf * area / g).sum(axis=1), 1, atol=1e-4)
    w = pdf * area * fresnel(c) * (r > 0) / (g + smith(r, sigma))
    assert np.all((w >= 0) & (w <= 1)) and np.all(w.sum(axis=1) <= 1)
    return w, r


def obstacles(p, d, r):
    # Rise per metre east, holding azimuth fixed. Two independent envelope tests.
    run = d[:, 0] / np.hypot(d[:, 0], d[:, 2])
    slope = r / (np.sqrt(1 - r * r) * run[:, None])
    x, _, z = p.T
    dz = d[:, 2] / d[:, 0]
    b = (z + .1 * x)[:, None] - WATER * (dz + .1)[:, None] / np.maximum(slope, 1e-8)
    bank = (np.abs(b) > 56) & (r > 0)
    east = (20 - x)[:, None]
    station = (z[:, None] + dz[:, None] * east + .106 * 20) / (1 - .0065 * .106)
    soffit = -.52 - (107 / 17) * (station / 53.5) ** 2
    bridge = ((east > 0) & (np.abs(station) <= 53.5)
              & (WATER + slope * east > soffit) & (WATER + slope * (east - 40) < 1.15))
    return bank, bridge


def report(lo, hi):
    u, v = np.meshgrid(np.arange(80, 260, 3), np.arange(lo, hi))
    p, d = rays(u.ravel() + .5, v.ravel() + .5)
    mu = d[:, 1]
    sigma = np.sqrt(variance(p, d))
    w, r = integral(mu, sigma)
    bank, bridge = obstacles(p, d, mu[:, None])
    bank_r, bridge_r = obstacles(p, d, r)
    values = [mu.mean(), np.sqrt(np.mean(sigma ** 2)), fresnel(mu).mean(), w.sum(axis=1).mean(),
              bank.mean(), bridge.mean(), *(np.sum(a * w) / w.sum() for a in (r, bank_r, bridge_r))]
    print(f'{lo:3}..{hi:3}', ' '.join(f'{a:7.3f}' for a in values))


def controls():
    np.testing.assert_allclose(fresnel(np.array([0., 1.])), [1., 1 / 49])
    p, _ = rays(np.array([170.]), np.array([434.]))
    np.testing.assert_allclose(p[0], [-37.63732866, -8., 7.64598457], atol=1e-7, rtol=0)
    mu = np.array([.02, .05, .12])
    w, _ = integral(mu, np.full_like(mu, 1e-6))
    np.testing.assert_allclose(w.sum(axis=1), fresnel(mu), atol=1e-6)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--pair', help='Optional registered 1896 x 724 A73764X JPEG')
    args = parser.parse_args()
    controls()
    print('rows      mu      rms      F0      F1   bank0  bridge0  meanY   bank1 bridge1')
    for bounds in WINDOWS + [(i, i + 1) for i in (417, 423, 433, 443, 453, 483)]:
        report(*bounds)
    if args.pair:
        from PIL import Image
        with Image.open(args.pair) as pair:
            if pair.size != (1896, 724):
                parser.error(f'Unexpected comparison dimensions {pair.size}')
            g = np.asarray(pair.convert('RGB'))[25:, :, 1]
        print('rows    green medians, plate then simulation')
        for lo, hi in WINDOWS:
            print(f'{lo:3}..{hi:3}', *[np.median(g[lo:hi, x + 80:x + 260]) for x in (0, 954)])
