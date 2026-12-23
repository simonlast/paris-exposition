"""Bare ground at the open ends, the ledge under the feet and the evened tone of one panel."""

import cv2
import numpy as np

S = 1.62


def ground(shape, patch, rng):
    p = patch - cv2.GaussianBlur(patch, (0, 0), 14)
    w = np.outer(np.hanning(p.shape[0]), np.hanning(p.shape[1]))
    p = p * w
    F = abs(np.fft.rfft2(p, s=shape))
    q = np.fft.irfft2(F * np.fft.rfft2(rng.standard_normal(shape)), s=shape)
    return (q / q.std()).astype('f4')


def finish(h, n, flat, blank, patch, level, W, H, out, metres, soft=1, rough=0.0002):
    """blank: 1 where only bare ground belongs; rough: how far its tool marks may rise, in metres"""
    rng = np.random.default_rng(5)
    H_ = (H, W)
    g = cv2.cvtColor(flat, cv2.COLOR_BGR2GRAY).astype('f4') / 255
    g = g**2.2
    b = lambda a, s: cv2.resize(
        cv2.GaussianBlur(cv2.resize(a, (W // 4, H // 4), interpolation=cv2.INTER_AREA), (0, 0), s / 4), (W, H)
    )
    t = g / b(g, 70)
    t = np.where(t > 1.03, 1.03 + (t - 1.03) * 0.15, t)
    t = 1 - (1 - np.clip(t, 0.3, 1.15) ** 0.6) * soft
    y0, y1, x0, x1 = patch
    q = ground(H_, h[y0:y1, x0:x1], rng)
    T = ground(H_, t[y0:y1, x0:x1], np.random.default_rng(5))
    amp = np.std(h[y0:y1, x0:x1] - cv2.GaussianBlur(h[y0:y1, x0:x1], (0, 0), 14))
    q *= min(amp, rough)
    k = cv2.GaussianBlur(blank.astype('f4'), (0, 0), 5)
    h = h * (1 - k) + (level + q) * k
    t = t * (1 - k) + (1 + T * 0.004) * k
    gy, gx = np.gradient(q, metres / W)
    G = np.dstack([-gx, gy, np.ones_like(gx)])
    G /= np.linalg.norm(G, axis=2, keepdims=True)
    n = n / np.linalg.norm(n, axis=2, keepdims=True)
    n = n * (1 - k[..., None]) + G * k[..., None]
    Y = np.mgrid[0:H, 0:W][0] / S
    led = 1 / (1 + np.exp((552.5 - Y) / 0.8))
    top = float(np.percentile(h, 97))
    h = np.maximum(h, level - 0.045)
    h = h * (1 - led) + top * led
    t = t * (1 - led) + 1.0 * led
    n = n * (1 - led[..., None]) + np.float32([0, 0, 1]) * led[..., None]
    n /= np.linalg.norm(n, axis=2, keepdims=True)
    np.savez(out + '-panel.npz', h=h.astype('f4'), n=n.astype('f4'), metres=metres)
    cv2.imwrite(out + '-tone.png', np.clip(t * 200, 0, 255).astype('u1'))
