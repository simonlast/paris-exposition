"""Copy the carvings of the Indochina pavilion from seven plates of the Musée
Albert-Kahn: A45445S, A45446S, A45447S, A45449, A46141S, A48003S and A48004S.

The cameras were solved together on plate XI of the official plans, so every
plate can be laid flat on the same wall and the copies averaged. That takes
out the grain and keeps the drawing. The fret and the key pattern repeat, so
their repeats are averaged too. Where the fret is broken, a figure lies over
it: the beasts cut themselves out that way. No line is drawn by hand.

python3 tools/asie.py PLATES OUT      write OUT/<name>.npz and check sheets
python3 tools/sculpture/panel.py OUT/<name>.npz public/sculpture/asie-<name> ...

PLATES holds the 2000 px copies of tools/kahn.py, and A46141S at 800 px.
Needs opencv.
"""
import sys
from pathlib import Path

import cv2
import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parent / 'sculpture'))
from slope import settle, slopes  # noqa: E402

# x, z, eye, yaw, pitch, roll, focal length and rise, in metres of plate XI and
# pixels of a 2000 x 1484 plate.
east = [27.803, -18.627, 1.563, 159.51, -1.415, -0.956, 2375.2, 2.704]
near = [12.588, -15.875, 1.509, 130.296, 1.3, -0.266, 1852.4, 1.853]
mid = [19.705, -16.945, 1.575, 137.644, 0.485, -0.889, 1867.2, 1.845]
low = [11.423, -18.708, 1.458, 142.56, 1.797, 0.223, 2451.9, 2.787]
same = np.eye(3)
plates = {
    'A45446S': (east, same),
    'A45445S': (east, [[1.0148, 0.0221, -61.2084], [-0.0177, 1.0125, 6.5561], [0, 0, 1]]),
    'A45447S': (east, [[1.0155, 0.0101, -22.739], [-0.0057, 1.0114, -3.1263], [0, 0, 1]]),
    'A45449': (mid, same),
    'A48004S': (near, same),
    'A48003S': (near, [[1.005, -0.0043, -4.3746], [0.0059, 1.0033, -2.4791], [0, 0, 1]]),
    'A46141S': (low, np.diag([0.4, 0.4, 1])),
}
front, wing = -8.4, -12.2  # planes of the middle and of the wings
folder = Path('.')


def see(plate, p):
    (x, z, h, yaw, pitch, roll, f, rise), move, *middle = plates[plate]
    cx, cy = middle[0] if middle else (1000, 742)
    a, b, g = np.radians([yaw, pitch, roll])
    d = np.array([p[0] - x, p[1] - h, p[2] - z])
    ahead = np.array([np.cos(a) * np.cos(b), np.sin(b), np.sin(a) * np.cos(b)])
    right = np.array([-np.sin(a), 0, np.cos(a)])
    up = np.cross(right, ahead)
    up = up if up[1] > 0 else -up
    X, Y, Z = d @ right, d @ up, d @ ahead
    X, Y = X * np.cos(g) - Y * np.sin(g), X * np.sin(g) + Y * np.cos(g)
    q = np.asarray(move) @ [cx + f * X / Z, cy + rise * 100 - f * Y / Z, 1]
    return q[:2] / q[2]


def lay(plate, x, u0, u1, y0, y1, ppm):
    """A plate laid flat on a wall that faces east. u runs to the right, north."""
    w, h = round((u1 - u0) * ppm), round((y1 - y0) * ppm)
    marks = [see(plate, (x, y, -u)) for u, y in ((u0, y1), (u1, y1), (u1, y0), (u0, y0))]
    m = cv2.getPerspectiveTransform(np.float32(marks), np.float32([(0, 0), (w, 0), (w, h), (0, h)]))
    return cv2.warpPerspective(cv2.imread(str(folder / f'{plate}.jpg')), m, (w, h), flags=cv2.INTER_CUBIC)


blur = lambda a, s: cv2.GaussianBlur(np.float32(a), (0, 0), s)


def even(a, s):
    g = blur(a if a.ndim == 2 else a.mean(2), 2.5 * s)
    g = g - blur(g, 25 * s)
    return g / (blur(g * g, 40 * s) ** 0.5 + 3)


def stack(names, *where, lay=lay):
    """Plates of one wall, each fitted to the first."""
    s = where[-1] / 260
    first = lay(names[0], *where)
    out = [np.float32(first)]
    e = round(45 * s)
    for name in names[1:]:
        a = lay(name, *where)
        A, B = even(first, s), even(a, s)
        spot = cv2.minMaxLoc(cv2.matchTemplate(B, A[e:-e, e:-e], cv2.TM_CCOEFF_NORMED))[3]
        best = (0.4, None)
        for t in ((spot[0] - e, spot[1] - e), (0, 0)):
            m = np.float32([[1, 0, t[0]], [0, 1, t[1]]])
            for kind in (cv2.MOTION_TRANSLATION, cv2.MOTION_AFFINE):
                try:
                    fit, m = cv2.findTransformECC(A, B, m, kind, (3, 200, 1e-5), None, 5)
                except cv2.error:
                    break
                best = max(best, (fit, m.copy()), key=lambda q: q[0])
        print(' ', name, round(best[0], 3))
        if best[1] is not None:
            b = cv2.warpAffine(a, best[1], a.shape[1::-1], flags=cv2.INTER_CUBIC | cv2.WARP_INVERSE_MAP, borderMode=cv2.BORDER_REPLICATE)
            out.append(b * (first.mean() / b.mean()))
    return out


def heights(tone, ppm, reach=0.3, side=0.25):
    """0 to 1, from hollows and from edges towards a light above. See africa.py."""
    log = np.log(np.maximum(tone, 0.04))
    log = log - blur(log, reach * ppm)
    lo, hi = np.percentile(log, [4, 96])
    log = np.clip(log / max(hi - lo, 0.05), -1, 0.7)
    pad = int(ppm // 3)
    t = np.pad(log, pad, mode='reflect')
    v, u = (2j * np.pi * np.fft.fftfreq(n) for n in t.shape)
    along = side * u[None] - 0.97 * v[:, None]
    k = abs(u[None]) ** 2 + abs(v[:, None]) ** 2
    slope = np.fft.ifft2(-np.fft.fft2(t) * np.conj(along) / (abs(along) ** 2 + 0.1 * k + 0.0009)).real[pad:-pad, pad:-pad]
    slope = slope - blur(slope, 0.85 * reach * ppm)
    slope /= np.percentile(abs(slope), 95) * 2
    h = 0.62 * np.clip(log, -1, 0.5) + 0.5 * slope
    lo, hi = np.percentile(h, [3, 97])
    h = np.clip((h - lo) / (hi - lo), 0, 1)
    return np.float32(h * h * (3 - 2 * h))


def dome(mask, wide):
    """Rounded shoulders inside a mask, `wide` pixels from its edge."""
    d = np.minimum(cv2.distanceTransform(np.uint8(mask), cv2.DIST_L2, 5) / wide, 1)
    return np.sqrt(np.maximum(0, 1 - (1 - d) ** 2))


def step(a, soft=0.35):
    return np.clip(a / soft * 0.5 + 0.5, 0, 1)


def save(name, h, metres, tone, mask=None, colour=None):
    ppm = h.shape[1] / metres
    gy, gx = np.gradient(h * ppm)
    n = np.dstack([-gx, gy, np.ones_like(h)])
    n /= np.linalg.norm(n, axis=2, keepdims=True)
    local = np.float32(tone / np.maximum(blur(tone, 0.12 * ppm), 0.02))
    extra = {} if mask is None else {'mask': np.uint8(mask)}
    if colour is not None:
        extra['colour'] = colour
    np.savez(out / f'{name}.npz', h=np.float32(h), n=np.float32(n), metres=metres, tone=local, **extra)
    light = np.clip(n @ np.array([0.38, 0.62, 0.68]), 0, 1) ** (1 / 2.2) * 230
    if mask is not None:
        light = np.where(mask > 0, light, 0)
    cv2.imwrite(str(out / f'{name}-check.jpg'), np.vstack([np.clip(tone / np.percentile(tone, 97) * 235, 0, 255), light]).astype(np.uint8))
    print(name, h.shape, f'{metres} x {round(h.shape[0] / ppm, 3)} m')


# The fret: one repeat is 132.4 x 233 pixels at 400 pixels to the metre.
across, down = 132.4, 233


def fret(shape, x0=0, y0=0):
    ys, xs = np.mgrid[0 : shape[0], 0 : shape[1]]
    tile = np.load(out / 'fret-tile.npy')
    h, w = tile.shape
    u, v = ((xs + x0) % across) / across * w, ((ys + y0) % down) / down * h
    return cv2.remap(np.pad(tile, 1, mode='wrap'), np.float32(u + 0.5), np.float32(v + 0.5), cv2.INTER_LINEAR)


def beast():
    """The beast north of the windows, over the fret, 400 pixels to the metre."""
    a = stack(['A48004S', 'A48003S', 'A45449', 'A45446S', 'A45445S', 'A45447S'], front, 4.55, 7.35, 7.4, 10.05, 400)
    plain = lambda g: g - blur(g, 30)
    level = lambda g: g / (blur(g * g, 50) ** 0.5 + 1)
    two, rest = np.mean(a[:2], 0).mean(2), np.mean(a[2:], 0).mean(2)
    c = np.clip(level(plain(two)) + level(plain(rest)), -3, 3)
    H, W = c.shape
    clear = np.zeros((H, W), bool)
    for y, Y, x, X in ((185, 300, 20, 1000), (185, 400, 20, 110), (560, 830, 20, 75), (400, 560, 20, 110), (775, 825, 120, 1000), (185, 800, 1000, 1075), (480, 560, 700, 860)):
        clear[y:Y, x:X] = True
    ys, xs = np.nonzero(clear)
    w, h = 132, 233
    at = ((ys % down) / down * h).astype(int) % h, ((xs % across) / across * w).astype(int) % w
    total, count = np.zeros((h, w)), np.zeros((h, w))
    np.add.at(total, at, c[ys, xs])
    np.add.at(count, at, 1)
    tile = np.float32(np.tile(total / np.maximum(count, 1), (3, 3)))
    tile = (blur(tile, 1.2) - blur(tile, 14))[h : 2 * h, w : 2 * w]
    # The pattern looks the same mirrored and upside down.
    all = [tile]
    for turned in (tile[:, ::-1], tile[::-1, ::-1], tile[::-1]):
        fit = np.fft.ifft2(np.fft.fft2(tile) * np.conj(np.fft.fft2(turned))).real
        all.append(np.roll(turned, np.unravel_index(fit.argmax(), fit.shape), (0, 1)))
    np.save(out / 'fret-tile.npy', np.float32(np.mean(all, 0)))
    lines = fret((H, W))
    b = lambda q: blur(q, 9)
    alike = (b(lines * c) - b(lines) * b(c)) / np.sqrt((b(lines**2) - b(lines) ** 2) * (b(c * c) - b(c) ** 2) + 0.02)
    y0, y1, x0, x1 = 166, 834, 14, 1078
    body = np.uint8(alike < 0.32)[y0:y1, x0:x1]
    round_ = lambda k: cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (k, k))
    body[:, :34] = body[:, -40:] = body[:26] = body[-52:] = 0
    body = cv2.morphologyEx(cv2.morphologyEx(body, cv2.MORPH_CLOSE, round_(17)), cv2.MORPH_OPEN, round_(21))
    n, tag, stats, _ = cv2.connectedComponentsWithStats(body)
    body = np.isin(tag, [i for i in range(1, n) if stats[i, 4] > 1500])
    # Small gaps inside are part of it.
    n, tag, stats, _ = cv2.connectedComponentsWithStats(np.uint8(~body))
    body |= np.isin(tag, [i for i in range(1, n) if stats[i, 4] < 9000])
    # One clean cut edge, without crumbs.
    body = blur(body, 15) > 0.5
    n, tag, stats, _ = cv2.connectedComponentsWithStats(np.uint8(body))
    body = np.isin(tag, [i for i in range(1, n) if stats[i, 4] > 5000])
    lines = 0.014 * step(lines[y0:y1, x0:x1])
    # The beast itself is told by the plates' own tones, in the hue of the wall.
    tone = np.float32(seen(np.mean(a, 0)[y0:y1, x0:x1], 120, 200)).mean(2)
    tone = np.clip(200 + 1.7 * (tone - 200), 40, 255)
    colour = np.uint8(np.clip(tone[..., None] / 200 * np.array([149, 186, 206]), 0, 255))
    figure = 0.007 + 0.006 * dome(body, 14) + calm(np.repeat(tone[..., None], 3, 2) * 0.8, 400, 0.024)
    h = blur(np.where(body, np.maximum(figure, lines), lines), 1.0)
    save('beast', h, (x1 - x0) / 400, np.ones_like(tone), colour=colour)
    # Every plate shows the southern beast as the mirror of this one.
    save('beast-south', h[:, ::-1], (x1 - x0) / 400, np.ones_like(tone), colour=colour[:, ::-1])
    # Lengths of fret alone, for the wings.
    for name, wide in (('fret', 0.88), ('fret-mid', 1.15), ('fret-wide', 3.6)):
        q = 0.014 * step(fret((y1 - y0, round(wide * 400)), 14, 166))
        save(name, blur(q, 0.8), wide, np.ones_like(q))


def seen(a, reach, tone=122):
    """The plates' own colours without their grain and without the broad shade of the eave."""
    q = a / np.maximum(blur(a.mean(2), reach), 8)[..., None] * tone
    return cv2.fastNlMeansDenoisingColored(np.clip(q, 0, 255).astype(np.uint8), None, 4, 14, 5, 17)


def calm(colour, ppm, deep=0.026):
    """Heights for a relief whose finest forms are smaller than a grain of the plate.

    Steep heights guessed from tone turned them into crumpled foil from every
    side, and bodies drawn by hand looked like sausages. So the surface only
    leans with the light, and the plate's own colours tell the rest, as a
    painting does.
    """
    tone = np.float32(colour).mean(2)
    tone *= 110 / tone.mean()
    broad, small = blur(tone, 0.02 * ppm), blur(tone, 0.008 * ppm)
    rise = np.clip((broad - blur(tone, 0.16 * ppm)) / 40, -1, 1)
    return deep / 2 * (1 + rise) + 0.004 * np.clip((small - broad) / 25, -1, 1)


def risen(colour, ppm, gain, angle=90, up=0.034, down=0.02):
    """True heights in metres, from the slopes the light shows. See sculpture/slope.py.

    Under the eave the light falls straight down. The colours keep the plate's own shade."""
    tone = np.float32(colour).mean(2)
    tone = 1 + gain[0] * (tone / np.maximum(cv2.GaussianBlur(tone, (0, 0), 0.09 * ppm, borderType=cv2.BORDER_REFLECT), 5) - 1)
    # Grain that is left would stand up as lumps, so small steps are evened and edges kept.
    tone = cv2.bilateralFilter(blur(tone, 0.004 * ppm), -1, 0.14, 0.014 * ppm)
    h = slopes(tone, angle, 0.16 * ppm) / ppm * gain[1]
    # A plain ground shows hardly any light or shade over a hand's breadth. It stays level.
    busy = blur(abs(tone - blur(tone, 0.05 * ppm)), 0.05 * ppm)
    busy = np.clip(busy / np.percentile(busy, 75) - 0.35, 0, 0.5) * 2
    h = h * blur(busy * busy * (3 - 2 * busy), 0.02 * ppm)
    return settle(h, up, down)


def panels():
    """Three glazed reliefs over the porch."""
    others = ['A45446S', 'A45445S', 'A45447S', 'A46141S']
    for name, u0, u1 in (('porch-south', -3.7, -1.72), ('porch-middle', -0.9, 1.09), ('porch-north', 1.93, 3.9)):
        a = np.mean(stack(['A45449', *others], front, u0 - 0.2, u1 + 0.2, 4.9, 6.1, 300), 0)
        colour = seen(a[36:-30, 60:-60], 70, 84)
        # The north plate is mostly rubble to the eye, and depth only made the rubble stand out.
        h = calm(colour, 300) if name == 'porch-north' else risen(colour, 300, (0.9, 3.7))
        save(name, 0.012 + h, colour.shape[1] / 300, np.ones(colour.shape[:2]), colour=colour)


def dragon():
    """Glazed relief beside the door, with its border of studs."""
    ppm = 260
    whole = np.mean(stack(['A45446S', 'A45445S', 'A45447S', 'A46141S'], wing, 8.9, 11.0, 0.9, 5.6, ppm), 0)
    l, r, t, b = 43, 511, 285, 1198
    a = whole[t:b, l:r]
    x0, x1, y0, y1 = 80, 402, 90, 832  # left, right, top, bottom of the sunk field
    # The flowers on a glazed elephant hide the lower left corner. Leave it smooth.
    gone = np.zeros(a.shape[:2], np.uint8)
    cv2.ellipse(gone, (138, 890), (62, 72), 0, 0, 360, 1, -1)
    a = cv2.inpaint(np.uint8(np.clip(a, 0, 255)), gone, 5, cv2.INPAINT_TELEA)
    colour = seen(np.float32(a), 110, 64)
    # Glazed dark, the dragon is only a little lighter than its ground in the haze of the plate.
    field = np.float32(colour[y0:y1, x0:x1])
    colour[y0:y1, x0:x1] = np.clip(field + 0.6 * (blur(field, 1.5) - blur(field, 60)), 0, 255)
    tone = np.float32(colour).mean(2)
    h = np.full(tone.shape, 0.03, np.float32)
    h[y0:y1, x0:x1] = 0.01 + calm(colour[y0:y1, x0:x1], ppm, 0.032)
    # Two rows of studs all round, 0.16 m apart, broken by six square bosses.
    ys, xs = np.mgrid[0 : b - t, 0 : r - l]
    pitch = 40.6
    bosses = [(237, 38), (35, 192), (433, 192), (35, 708), (433, 708), (237, 872)]
    for i in range(12):
        for j in range(23):
            if 1 < i < 10 and 1 < j < 21:
                continue
            cx, cy = 18 + i * (r - l - 36) / 11, 21 + j * (b - t - 42) / 22
            if any(abs(cx - u) < 44 and abs(cy - v) < 40 for u, v in bosses):
                continue
            d = np.hypot(xs - cx, ys - cy) / 15.5
            h = np.maximum(h, 0.03 + 0.05 * np.sqrt(np.maximum(0, 1 - d**2)))
    for u, v in bosses:
        square = np.maximum(abs(xs - u), abs(ys - v))
        h = np.maximum(h, 0.03 + 0.03 * step(31 - square, 2))
    save('dragon', blur(h, 0.8), (r - l) / ppm, np.ones_like(tone), colour=colour)
    print('foot', 5.6 - b / ppm, 'middle', 8.9 + (l + r) / 2 / ppm)
    band = whole[38:212, 44:510]
    cv2.imwrite(str(out / 'asie-band.png'), np.clip(band * 0.92, 0, 255).astype(np.uint8))


def porch():
    """Pictures: the carved stone front of the porch, the two gilt boards behind
    it, and the glazed vase of A46202, unrolled over a third of its girth."""
    a = np.mean(stack(['A45449', 'A45446S', 'A45445S', 'A45447S'], front - 0.05, -4.6, 4.8, 0.95, 5.1, 260), 0)
    cut = a[26:, round(0.33 * 260) : round(9.1 * 260)]
    # A jar stands before the foot of the north post in every plate. The clean
    # foot of its neighbour, one bay away, takes its place.
    bay, y0 = 739, 770
    clean, foot = cut[y0:, -100 - bay : -bay].copy(), cut[y0:, -100:]
    clean *= cut[y0 - 120 : y0 - 20, -100:].mean((0, 1)) / cut[y0 - 120 : y0 - 20, -100 - bay : -bay].mean((0, 1))
    w = np.clip(np.arange(len(foot)) / 30, 0, 1)[:, None, None]
    foot[:] = foot * (1 - w) + clean * w
    cv2.imwrite(str(out / 'asie-porch.png'), np.clip(cut, 0, 255).astype(np.uint8))
    for name, u in (('south', -1.34), ('north', 1.47)):
        b = np.mean(stack(['A45449', 'A45446S', 'A45445S', 'A45447S'], -11.2, u - 0.4, u + 0.4, 1.7, 4.4, 300), 0)
        cv2.imwrite(str(out / f'asie-board-{name}.png'), np.clip(b[:742, 71:179], 0, 255).astype(np.uint8))
    vase = cv2.imread(str(folder / 'A46202.jpg'))
    k = vase.shape[1] / 1483
    rows = [(595, 165), (612, 150), (650, 124), (700, 115), (745, 120), (770, 165), (800, 205), (850, 262), (895, 292), (960, 304), (1060, 307), (1150, 298), (1250, 272), (1340, 243), (1410, 218), (1500, 185), (1600, 152), (1612, 150)]
    y, r = np.array(rows).T
    H, W = 1020, 720
    rows_y = np.linspace(y[0], y[-1], H)
    turn = np.radians(np.linspace(-60, 60, W))
    girth = np.interp(rows_y, y, r)[:, None]
    middle = np.interp(rows_y, [595, 1060, 1612], [727, 730, 727])[:, None]
    grid_x = np.float32((middle + girth * np.sin(turn)[None]) * k)
    # The rim is seen from above, so rows sag towards the viewer.
    sag = np.interp(rows_y, [595, 745, 900, 1360, 1612], [6, 14, 22, 34, 30])[:, None]
    grid_y = np.float32((rows_y[:, None] - sag * (1 - np.cos(turn)[None])) * k)
    flat = cv2.fastNlMeansDenoisingColored(cv2.remap(vase, grid_x, grid_y, cv2.INTER_CUBIC), None, 5, 9, 5, 15)
    # Even out the light round the body.
    light = blur(np.float32(flat).mean(0).mean(1)[None], 60)
    cv2.imwrite(str(out / 'asie-vase.png'), np.clip(flat * (light.mean() / light)[..., None], 0, 255).astype(np.uint8))


def pictures(to):
    for name in ('asie-porch', 'asie-band', 'asie-board-south', 'asie-board-north', 'asie-vase'):
        if not (out / f'{name}.png').exists():
            continue
        image = cv2.imread(str(out / f'{name}.png'))
        if name == 'asie-porch':
            # Grey stone: the coloured grain of the plate goes, its light and shade stay.
            lab = cv2.cvtColor(image, cv2.COLOR_BGR2LAB)
            for c in (1, 2):
                lab[..., c] = cv2.GaussianBlur(lab[..., c], (0, 0), 24)
            image = cv2.cvtColor(lab, cv2.COLOR_LAB2BGR)
        cv2.imwrite(str(Path(to) / f'{name}.webp'), image, [cv2.IMWRITE_WEBP_QUALITY, 88])


if __name__ == '__main__':
    folder, out = Path(sys.argv[1]), Path(sys.argv[2])
    out.mkdir(exist_ok=True, parents=True)
    for piece in sys.argv[3:] or ['beast', 'panels', 'dragon', 'porch']:
        globals()[piece]()
    pictures(Path(__file__).parents[1] / 'public/paintings')
