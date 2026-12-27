"""Read the carved ground on the piers of the Cour des Métiers through the grain.

The motif is some 15 plate pixels wide and drowns in the autochrome's grain. It repeats
on a lattice, so every plate is laid flat on the pier, all repeats are averaged, and the
three averages, which agree to 0.95, are averaged again. The odd half of the shading
about the motif's own axis is slope across, lit from the side; the even half is slope
up and depth. Together they give one height.

python3 tools/sculpture/court_lace.py PLATES    writes src/places/south/courtLace.json
"""
import json
import sys
from pathlib import Path

import cv2
import numpy as np

unit = 300  # pixels to one solved unit of the court
cell = (0.3033, 0.5)
# Corners of pier and niche in the plate, and on the pier: across from its middle, and height.
niche = [(-0.43, 4.2), (-0.205, 4.5), (-0.3, 4.13), (-0.135, 4.42), (0.135, 4.42), (0.3, 4.13)]
plates = {
    'A46175S': {
        'at': [(816, 688), (837, 628), (830, 693), (845, 648), (863, 652), (879, 708), (776, 480), (925, 547), (778, 900)],
        'on': niche + [(-0.93, 5.05), (0.93, 5.05), (-0.93, 3.02)],
        'lace': [(70, 75), (505, 75), (540, 330), (420, 280), (352, 170), (225, 170), (148, 275), (150, 800), (85, 800)],
        # The two steps of the lattice, then what the corners leave of the plate's bend.
        'lattice': [94.3, 0.81, 49.47, 80.13, -37.29, 7.02, -2.4, -5.05, 0.84, -3.94],
    },
    'A46176S': {
        'at': [(821, 672), (843, 607), (837, 675), (851, 627), (874, 634), (887, 690), (932, 527), (822, 930), (935, 930)],
        'on': niche + [(0.93, 5.05), (-0.43, 2.75), (0.93, 2.86)],
        'lace': [(75, 50), (495, 75), (500, 650), (470, 640), (440, 340), (400, 290), (355, 170), (230, 170), (158, 275), (158, 900), (75, 900)],
        'lattice': [88.61, 0.94, 45.03, 78.43, -11.39, 19.65, 20.75, -2.73, 0.21, -0.51],
    },
    'A47171': {
        'at': [(1179, 787), (1194, 741), (1187, 790), (1203, 757), (1217, 760), (1227, 800), (1143, 628), (1264, 676), (1145, 1246), (1267, 1223)],
        'on': niche + [(-0.93, 5.05), (0.93, 5.05), (-0.93, 1.38), (0.93, 1.38)],
        'lace': [(68, 75), (500, 75), (505, 560), (430, 330), (395, 280), (340, 170), (215, 170), (145, 275), (152, 860), (68, 860)],
        'lattice': [89.6, 0.44, 45.9, 70.24, 2.88, 0.93, 1.19, -1.46, 0.01, -0.34],
    },
}
bins = (46, 38)


def flat(folder, name):
    p = plates[name]
    on = np.float32([[(x + 1) * unit, (5.1 - y) * unit] for x, y in p['on']])
    h, _ = cv2.findHomography(on, np.float32(p['at']), 0)
    a = cv2.imread(str(folder / f'{name}.jpg'), 0)
    a = cv2.warpPerspective(a, h, (2 * unit, int(3.7 * unit)), flags=cv2.WARP_INVERSE_MAP | cv2.INTER_CUBIC)
    a = cv2.GaussianBlur(a.astype(np.float32), (0, 0), 3)
    seen = np.zeros(a.shape, np.uint8)
    cv2.fillPoly(seen, [np.int32(p['lace'])], 1)
    return np.clip(a - cv2.GaussianBlur(a, (0, 0), 25), -9, 9), seen > 0


def mean(a, seen, lattice):
    """The average repeat, on the two steps of the lattice."""
    y, x = np.nonzero(seen)
    a0, b, c, d, _, f, g, h, q, r = lattice
    u, v = x / unit - 1, y / unit - 1.5
    x, y = x + g * u * u + h * u * v + 6 * q * v * v, y + f * u * v + 6 * r * v * v
    det = a0 * d - b * c
    s, t = (d * x - c * y) / det, (a0 * y - b * x) / det
    w = ((s % 1) * bins[0]).astype(int) * bins[1] + ((t % 1) * bins[1]).astype(int)
    n = bins[0] * bins[1]
    m = np.bincount(w, a[seen], n) / np.maximum(np.bincount(w, minlength=n), 1)
    m = cv2.GaussianBlur(np.tile(m.reshape(bins), (3, 3)).astype(np.float32), (0, 0), 0.8)
    m = np.pad(m[bins[0]:2 * bins[0], bins[1]:2 * bins[1]], 2, mode='wrap')
    # Back to upright axes, two motifs to a cell.
    yy, xx = np.mgrid[0:300, 0:182] / 2.0
    t = yy / 75
    s = (xx - 45.5 * t) / 91
    out = cv2.remap(m, np.float32((t % 1) * bins[1] + 1.5), np.float32((s % 1) * bins[0] + 1.5), cv2.INTER_LINEAR)
    return (out - out.mean()) / out.std()


def height(a, axis=15, side=1.0, up=0.5, depth=40.0):
    across = np.fft.fftfreq(a.shape[1])
    a = np.fft.ifft(np.fft.fft(a, axis=1) * np.exp(2j * np.pi * across * axis)[None], axis=1).real
    turned = np.roll(a[:, ::-1], 1, 1)
    kx, ky = np.meshgrid(2j * np.pi * across * 600, 2j * np.pi * np.fft.fftfreq(a.shape[0]) * 600)
    p, q = -side * kx, up * ky + depth
    top = np.conj(p) * np.fft.fft2((a - turned) / 2) + np.conj(q) * np.fft.fft2((a + turned) / 2)
    h = top / (abs(p) ** 2 + abs(q) ** 2 + 1e-3 * (abs(kx) ** 2 + abs(ky) ** 2) + 1e-3)
    h[0, 0] = 0
    h = np.fft.ifft2(h).real
    return h / h.std()


if __name__ == '__main__':
    folder = Path(sys.argv[1])
    cells = [mean(*flat(folder, name), p['lattice']) for name, p in plates.items()]
    first = cells[-1]
    for i, c in enumerate(cells[:-1]):
        fit = np.fft.ifft2(np.fft.fft2(first) * np.conj(np.fft.fft2(c))).real
        cells[i] = np.roll(c, np.unravel_index(fit.argmax(), fit.shape), (0, 1))
        print(list(plates)[i], 'agrees with A47171 to', round(float(fit.max() / fit.size), 3))
    h = height(np.mean(cells, axis=0))
    # The photograph's blur rounds every edge. Pull the slopes together again.
    h = np.tanh(1.7 * h)
    h = (h - h.min()) / (h.max() - h.min())
    small = cv2.resize(np.float32(h), (24, 40), interpolation=cv2.INTER_AREA)
    out = Path(__file__).parents[2] / 'src/places/south/courtLace.json'
    rows = [[int(round(99 * v)) for v in r] for r in small]
    out.write_text(json.dumps({'cell': cell, 'rows': rows}, separators=(',', ':')) + '\n')
    cv2.imwrite('/tmp/court-lace.png', np.uint8(np.tile(h, (2, 3)) * 255))
