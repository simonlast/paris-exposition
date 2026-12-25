"""Raise the gilded relief of Pomone's gate from A47152S and A47153S.

python3 tools/pomone_gate.py PLATES [--look OUT]    needs numpy and opencv

The west leaf stands open and its beaten figure shows on both 2560 px scans. Both
are laid flat, 4 px to a centimetre, and added. Grain is smoothed along the folds
only. Daylight falls from the left, so a bright stroke is a slope that turns left
and a dark one a slope that turns right. Summing the slopes across the sheet gives
its height, up to a scale that is a guess. Writes src/places/pomone/pomoneGate.json, one byte a
centimetre, from the free edge inwards and from the top down.
"""
import base64
import json
import sys
from pathlib import Path

import cv2
import numpy as np

k = 4
wide, high = 200, 235
W, H = wide * k, high * k
blur = lambda a, s: cv2.GaussianBlur(a, (0, 0), s)


def flat(plate, corners):
    M = cv2.getPerspectiveTransform(np.float32(corners), np.float32([[0, 0], [W, 0], [W, H], [0, H]]))
    return cv2.warpPerspective(plate.astype('f4'), M, (W, H), flags=cv2.INTER_CUBIC)


def even(sheet, sigma):
    g = blur(sheet.mean(2), sigma)
    g = g - blur(g, 60)
    return g / g.std()


def combed(s, turns, length):
    """Average along the strokes, and all round where there are none."""
    yy, xx = np.mgrid[0:H, 0:W].astype('f4')
    for _ in range(turns):
        b = blur(s, 2.5)
        gx, gy = cv2.Sobel(b, cv2.CV_32F, 1, 0), cv2.Sobel(b, cv2.CV_32F, 0, 1)
        a, c, d = (blur(q, 6) for q in (gx * gx, gx * gy, gy * gy))
        way = .5 * np.arctan2(2 * c, a - d) + np.pi / 2
        clear = np.sqrt((a - d) ** 2 + 4 * c * c) / (a + d + 1e-3 * np.mean(a + d) + .02)
        tx, ty = np.cos(way), np.sin(way)
        total = s.copy()
        for sign in (1, -1):
            x, y, px, py = xx, yy, sign * tx, sign * ty
            for _ in range(length):
                x, y = x + px, y + py
                nx = cv2.remap(tx, x, y, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
                ny = cv2.remap(ty, x, y, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
                keep = np.where(nx * px + ny * py < 0, np.float32(-1), np.float32(1))
                px, py = nx * keep, ny * keep
                total += cv2.remap(s, x, y, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
        w = blur(np.clip((clear - .25) / .35, 0, 1), 3)
        s = total / (2 * length + 1) * w + blur(s, 5) * (1 - w)
    return s


def main():
    plates = Path(sys.argv[1])
    a = flat(cv2.imread(str(plates / 'A47152S.jpg')), [[842.7, 1192], [937.3, 1207.5], [937.3, 1471.8], [844.9, 1471.8]])
    b = flat(cv2.imread(str(plates / 'A47153S.jpg')), [[832.7, 1198], [928.1, 1216.7], [928.1, 1476.8], [832.7, 1479.4]])
    half = lambda g: cv2.resize(even(g, 8), None, fx=.5, fy=.5)
    _, warp = cv2.findTransformECC(half(a), half(b), np.eye(2, 3, dtype='f4'), cv2.MOTION_AFFINE, (3, 80, 1e-5), None, 5)
    warp[:, 2] *= 2
    b = cv2.warpAffine(b, warp, (W, H), flags=cv2.INTER_LINEAR | cv2.WARP_INVERSE_MAP, borderMode=cv2.BORDER_REPLICATE)
    light = even(a, 1.5) + even(b, 1.5)
    light = blur(combed(np.clip(light - np.median(light), -4, 9).astype('f4'), 2, 14), 1)

    # Slopes to height, with the faintest and the broadest changes held back.
    pad = 80
    f = np.fft.fft2(np.pad(light.astype('f8'), pad, mode='reflect'))
    wx, wy = (np.fft.fftfreq(n) * 2 * np.pi for n in (W + 2 * pad, H + 2 * pad))
    d = 1j * (wx[None] * .93 + wy[:, None] * .36)
    h = np.real(np.fft.ifft2(f * np.conj(d) / (np.abs(d) ** 2 + .0022)))[pad:-pad, pad:-pad]
    h = combed((h / h.std()).astype('f4'), 1, 10)
    # The beaten folds have firm crests. Give back what the smoothing took.
    h = np.clip(h / h.std() + .5 * (h - blur(h, 2.5 * k)) / h.std(), -2.5, 3.5)
    # The sheet lies flat where the frame holds it.
    x, y = np.meshgrid(np.arange(W), np.arange(H))
    rim = np.minimum(np.minimum(x, W - 1 - x), np.minimum(y, H - 1 - y)) / k
    h *= np.clip((rim - 1) / 4, 0, 1)
    small = cv2.resize(h.astype('f4'), (wide, high), interpolation=cv2.INTER_AREA)
    data = np.round((small + 2.5) / 6 * 255).astype('u1')
    out = {'wide': wide, 'high': high, 'zero': 106, 'height': base64.b64encode(data.tobytes()).decode()}
    (Path(__file__).resolve().parent.parent / 'src/places/pomone/pomoneGate.json').write_text(json.dumps(out) + '\n')
    if '--look' in sys.argv:
        cv2.imwrite(str(Path(sys.argv[sys.argv.index('--look') + 1]) / 'gate.png'), cv2.resize(data, None, fx=k, fy=k))
        mean = (a.mean((0, 1)) + b.mean((0, 1))) / 2
        print('mean colour', [round(float(v)) for v in mean[::-1]])


main()
