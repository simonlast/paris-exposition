"""Copy the glazed carvings of the Colonial Art pavilion from five plates of the
Musée Albert-Kahn: A46139S, A46140S, A48001S, A45449 and A48004S.

The last two carry the cameras of tools/asie.py. The other three were solved
with them, on thirty points of the front, to about 2 cm. As there, plates are
laid flat on the wall and averaged, and heights come from their light and shade.

python3 tools/colonial.py PLATES OUT [piece ...]
python3 tools/sculpture/panel.py OUT/<name>.npz public/sculpture/colonial-<name> ...
"""
import sys
from pathlib import Path

import cv2
import numpy as np

import asie
from asie import blur, calm, dome, heights, same, save, see, seen, stack

asie.plates |= {
    'A46140S': ([6.429, -17.989, 1.453, 92.189, 1.698, -0.774, 2491.3, 3.006], same),
    'A46139S': ([6.38, -17.536, 1.345, 92.327, 1.439, -0.046, 2451.3, 3.353], same),
    'A48001S': ([10.706, -13.14, 1.186, 108.527, 3.022, 0.157, 2583.7, 2.14], same, (760, 1024)),
}
front = 8.97
middle = 5.82
pair = ['A46139S', 'A46140S']


def lay(plate, z, x1, x0, y0, y1, ppm):
    """A plate laid flat on a wall that faces north; x1 is on the left."""
    w, h = round((x1 - x0) * ppm), round((y1 - y0) * ppm)
    marks = [see(plate, (x, y, z)) for x, y in ((x1, y1), (x0, y1), (x0, y0), (x1, y0))]
    m = cv2.getPerspectiveTransform(np.float32(marks), np.float32([(0, 0), (w, 0), (w, h), (0, h)]))
    return cv2.warpPerspective(cv2.imread(str(asie.folder / f'{plate}.jpg')), m, (w, h), flags=cv2.INTER_CUBIC)


def flat(names, x1, x0, y0, y1, ppm, z=front, pad=0.15):
    a = np.mean(stack(names, z, x1 + pad, x0 - pad, y0 - pad, y1 + pad, ppm, lay=lay), 0)
    e = round(pad * ppm)
    return a[e:-e, e:-e]


def paint(name, a, bright, bold=1.1, rich=1.6, green=False):
    if green:
        # The shade of the porch browns A46139S and A46140S. A46203S shows this glaze green.
        a = a.mean(2, keepdims=True) * np.float32([0.93, 1.05, 0.97])
    asie.colour(name, np.float32(np.clip(a, 1, 255) / 255) ** 2.2, bright, bold, rich, 'colonial')


def carve(name, a, ppm, low, high, reach, soft=1.3, mask=None, grain=1.2):
    t = a.mean(2) / 255
    h = low + (high - low) * blur(heights(blur(t, grain), ppm, reach), soft)
    save(name, np.where(mask, h, low) if mask is not None else h, a.shape[1] / ppm, t, mask, 'colonial')


def gable():
    """Two dragons and a pearl among clouds, in a triangle."""
    ppm = 240
    a = flat([*pair, 'A48001S'], 7.86, 3.84, 9.61, 10.96, ppm)
    h, w = a.shape[:2]
    mask = np.zeros((h, w), np.uint8)
    cv2.fillPoly(mask, [np.int32([(0, h), (w, h), (w * 0.4965, 0)])], 1)
    # The frame is pale: keep its light out of the relief.
    inside = cv2.erode(mask, np.ones((9, 9), np.uint8))
    a = cv2.inpaint(np.uint8(a), 1 - inside, 7, cv2.INPAINT_TELEA)
    paint('gable', a, 0.17, 1.3)
    big = lambda q, k=cv2.INTER_CUBIC: cv2.resize(q, None, fx=2, fy=2, interpolation=k)
    carve('gable', np.float32(big(a)), 2 * ppm, 0.015, 0.034, 0.24, 6, big(mask, cv2.INTER_NEAREST), 4.2)


def band():
    """The green belt between the storeys, whole, and a length of it for the wings."""
    ppm = 240
    a = flat([*pair, 'A48001S'], 8.87, 2.73, 5.52, 5.98, ppm)
    a = cv2.resize(np.float32(a), None, fx=1.6, fy=1.6, interpolation=cv2.INTER_CUBIC)
    paint('band', a, 0.15)
    carve('band', a, 1.6 * ppm, 0.008, 0.032, 0.1, 1.5, grain=2.2)
    x = round(1.9 * 1.6 * ppm)
    paint('band-short', a[:, x : x + round(2.3 * 1.6 * ppm)], 0.15)
    carve('band-short', a[:, x : x + round(2.3 * 1.6 * ppm)], 1.6 * ppm, 0.008, 0.032, 0.1, 1.5, grain=2.2)


def lattice():
    """Interlaced lattice round the window: a repeat of 0.147 x 0.150 m."""
    ppm = 300
    total, count = np.zeros((45, 44)), 0
    for x1, x0 in ((7.45, 7.05), (4.57, 4.2)):
        g = flat(pair, x1, x0, 6.09, 7.09, ppm).mean(2)
        g = blur(g, 1) - blur(g, 26)
        g /= g.std()
        h, w = g.shape
        tile = np.zeros((45, 44))
        for y in range(0, h - 45, 45):
            for x in range(0, w - 44, 44):
                part = g[y : y + 45, x : x + 44]
                # The strands shift by half a repeat each way.
                tile += part + np.roll(part, (22, 22), (0, 1))
        if count:
            fit = np.fft.ifft2(np.fft.fft2(total) * np.conj(np.fft.fft2(tile))).real
            tile = np.roll(tile, np.unravel_index(fit.argmax(), fit.shape), (0, 1))
        total += tile
        count += 1
    big = np.tile(np.float32(total / total.std()), (3, 3))
    big = cv2.resize(big, None, fx=2, fy=2, interpolation=cv2.INTER_CUBIC)
    form = heights(np.exp(0.25 * big), 2 * ppm, 0.12)[90:180, 88:176]
    for name, wide, high in (('lattice-low', 0.42, 1.03), ('lattice-side', 0.45, 1.1), ('lattice-top', 2.34, 0.56)):
        w, h = round(wide * 600), round(high * 600)
        q = np.tile(form, (h // 90 + 1, w // 88 + 1))[:h, :w]
        save(name, 0.006 + 0.034 * blur(q, 1.6), wide, 0.75 + 0.35 * q)


def door():
    """The tablet over the door, the fret below it and the two upright strips."""
    ppm = 240
    more = lambda a, k: cv2.resize(np.float32(a), None, fx=k, fy=k, interpolation=cv2.INTER_CUBIC)
    a = flat(pair, 6.98, 4.66, 3.46, 4.42, ppm)
    # The canopy shades the upper half.
    a = a / np.maximum(blur(a.mean(2), 70), 5)[..., None] * 110
    paint('tablet', a, 0.075, 1.35, 1.1)
    carve('tablet', more(a, 2), 480, 0.012, 0.03, 0.25, 4, grain=4)
    a = flat(pair, 6.62, 4.97, 3.07, 3.35, ppm)
    paint('fret', a, 0.085, 1.2, green=True)
    carve('fret', more(a, 2), 480, 0.004, 0.04, 0.09, 1.8, grain=2.6)
    a = flat(pair, 4.45, 4.18, 0.88, 2.97, ppm)
    paint('strip', a, 0.085, 1.2, green=True)
    carve('strip', more(a, 2), 480, 0.004, 0.04, 0.09, 1.8, grain=2.6)
    a = flat(pair, 7.38, 7.1, 3.06, 3.34, ppm)
    paint('square', a, 0.085, 1.2, green=True)
    carve('square', more(a, 2), 480, 0.004, 0.04, 0.09, 1.8, grain=2.6)


def free(name, a, ppm, roof=None, deep=0.1, wide=0.05, plain=False):
    """An ornament that stands against the sky, cut out by its own darkness."""
    b = a.mean(2)
    sky = np.percentile(b, 92)
    solid = np.uint8(blur(b / sky, 1.2) < 0.86)
    if roof is not None:
        cv2.fillPoly(solid, [np.int32(roof)], 0)
    n, tag, stats, _ = cv2.connectedComponentsWithStats(solid)
    solid = np.uint8(np.isin(tag, [i for i in range(1, n) if stats[i, 4] > 0.02 * solid.size]))
    y, x = np.nonzero(solid)
    y0, y1, x0, x1 = max(y.min() - 3, 0), y.max() + 1, max(x.min() - 3, 0), x.max() + 4
    solid, b, c = solid[y0:y1, x0:x1], b[y0:y1, x0:x1], np.float32(a)[y0:y1, x0:x1]
    t = np.where(solid > 0, b, np.median(b[solid > 0])) / 255
    k = 1000 / solid.shape[1]
    up = lambda q: cv2.resize(np.float32(q), None, fx=k, fy=k, interpolation=cv2.INTER_CUBIC)
    mask = blur(up(solid), 0.9 * k) > 0.5
    # Too small to carve: one rounded body in the plate's own colours.
    colour = seen(up(np.where(solid[..., None] > 0, c, np.median(c[solid > 0], 0))), 200, 135) if plain else None
    form = 0.5 if plain else blur(up(heights(blur(t, 1), ppm, 0.15)), 0.6 * k)
    h = 0.02 + deep * 0.6 * dome(mask, wide * ppm * k) + deep * 0.4 * form
    if plain:
        h = blur(h, 0.02 * ppm * k)
    for side, turn in ((name, 1), (name + '-right', -1)):
        save(side, np.where(mask, h, 0.02)[:, ::turn], solid.shape[1] / ppm, (np.ones(mask.shape) if plain else up(t))[:, ::turn], mask[:, ::turn], 'colonial', colour[:, ::turn] if plain else None)
    print('  offset right', x0 / ppm, 'from the top', y0 / ppm, 'to', y1 / ppm)


def crests():
    """Scrolls on the gable, on the long ridge, and the small lions of the canopy."""
    ppm = 240
    a = flat(pair, 7.35, 6.08, 10.4, 11.95, ppm)
    h, w = a.shape[:2]
    top = lambda x: (11.95 - (11.27 - (abs(x - middle - 0.03)) * 0.616)) * ppm
    free('scroll', a, ppm, [(0, top(7.35)), (w, top(6.08)), (w, h), (0, h)], 0.13, 0.07)
    a = flat(pair, 17.28, 14.55, 13.6, 14.7, 200, z=22.8, pad=0.4)
    free('ridge', a, 200, None, 0.14, 0.07)
    a = flat(['A46140S', 'A46139S'], 3.52, 3.15, 4.55, 5.05, ppm, z=8.17)[:, ::-1]
    # Mirrored, so that it sits on the left like the others.
    free('lion', a, ppm, None, 0.13, 0.09, plain=True)


def glass():
    """The stained glass seen at the head of the stairs, as far as the door shows it."""
    a = flat(pair, 6.6, 5.68, 1.48, 2.89, 300)
    cv2.imwrite(str(asie.out / 'colonial-glass.png'), np.clip(a * 1.05, 0, 255).astype(np.uint8))


if __name__ == '__main__':
    asie.folder, asie.out = Path(sys.argv[1]), Path(sys.argv[2])
    asie.out.mkdir(exist_ok=True, parents=True)
    for piece in sys.argv[3:] or ['gable', 'band', 'lattice', 'door', 'crests', 'glass']:
        globals()[piece]()
    glazed = cv2.imread(str(asie.out / 'colonial-glass.png'))
    if glazed is not None:
        to = Path(__file__).parents[1] / 'public/paintings/colonial-glass.webp'
        cv2.imwrite(str(to), glazed, [cv2.IMWRITE_WEBP_QUALITY, 88])
