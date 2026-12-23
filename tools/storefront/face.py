"""The paint of a shop figure, for the heads in heads/. Seen from the front, 240 by
330 points of 0.75 mm. One even matt tone, a small dark eye under the lid, a thin
brow and a tiny dark mouth: no blush, no lashes, no pores. So are the figures by
Siegel that Therese Bonney photographed about 1925 to 1927 (see heads/README.md)."""

from pathlib import Path

import cv2
import numpy as np
from face_shape import marks


def face(
    skin=(236, 206, 180),
    lips=(148, 66, 48),
    brow=(104, 72, 56),
    iris=(44, 33, 28),
    strength=1.0,
):
    k = 8 / 0.75
    im = np.full((2640, 1920, 3), skin, np.float32)
    at = lambda x, y: np.int32(np.round(np.stack([960 + np.asarray(x) * k, 1320 - np.asarray(y) * k], -1)))

    def blank():
        return np.zeros(im.shape[:2], np.uint8)

    def lay(a, colour, much, soften):
        nonlocal im
        a = cv2.GaussianBlur(a, (0, 0), soften * k)[..., None].astype(np.float32) / 255 * much * strength
        im = im * (1 - a) + np.float32(colour) * a

    def shape(x, top, foot):
        return cv2.fillPoly(blank(), [np.vstack([at(x, top), at(x, foot)[::-1]])], 255, cv2.LINE_AA)

    def line(x, y, width):
        a = blank()
        for q, r in zip(at(x, y), width):
            cv2.circle(a, q.tolist(), max(1, round(r * k / 2)), 255, -1, cv2.LINE_AA)
        return a

    where = marks()
    for s in (-1, 1):
        x, low, foot = where['eye']
        eye = shape(s * x, low, foot)
        lay(eye, [0.94 * c + 8 for c in skin], 0.8, 0.2)
        disc = cv2.circle(blank(), at(s * 29.8, -6.4).tolist(), round(4.3 * k), 255, -1, cv2.LINE_AA)
        lay(cv2.min(disc, eye), iris, 0.95, 0.15)
        # The edge of the lid is drawn with one brush line, widest over the iris.
        fine = np.linspace(x[0] + 0.6, x[-1] + 1.5, 400)
        u = (fine - 30.5) / 15
        lay(line(s * fine, -3.5 - 1.0 * u - 1.4 * u**2 + 1.6 * np.clip(u - 0.3, 0, 1) ** 1.5, 1.25 * np.clip(1 - u**2, 0.05, 1) ** 0.5), iris, 0.85, 0.12)
        # The brow is a single thin stroke. It is highest over the pupil: an arch that
        # peaks near the nose and falls outwards looks like grief.
        fine = np.linspace(11, 47, 400)
        arch = 19.4 - 7.5 * np.clip((fine - 30) / 24, -1.3, 1.3) ** 2
        lay(line(s * fine, arch, 1.0 * np.sin(np.pi * (fine - 9) / 40) ** 0.7), brow, 0.42, 0.25)
    x, top, seam, foot = where['mouth']
    lay(shape(x, top, foot), lips, 0.94, 0.2)
    lay(line(*(np.interp(np.linspace(0, 40, 400), range(41), q) for q in (x * 0.96, seam)), [0.5] * 400), [0.45 * c for c in lips], 0.7, 0.2)  # fmt: skip
    return cv2.resize(im, (240, 330), interpolation=cv2.INTER_AREA)


if __name__ == '__main__':  # heads/face.png, for displays coloured point by point (gant.mjs)
    im = cv2.cvtColor(np.clip(face(), 0, 255).astype(np.uint8), cv2.COLOR_RGB2BGR)
    cv2.imwrite(str(Path(__file__).with_name('heads') / 'face.png'), im)


def strands(size=240, seed=4):
    """Tone of combed hair, 1 on average. Each column is one strand from the parting down."""
    rng = np.random.default_rng(seed)

    def soft(noise, across, down=0):
        out = cv2.GaussianBlur(noise.astype(np.float32), (0, 0), across, sigmaY=down or across)
        return out / out.std()

    whole = soft(np.repeat(rng.normal(size=(1, size)), 5, 0), 0.6, 0.6)[:1]
    broken = soft(rng.normal(size=(size, size)), 0.6, 16)
    return 1 + 0.1 * whole + 0.08 * broken
