"""Copy the carvings of the Indochina pavilion from seven plates of the Musée
Albert-Kahn: A45445S, A45446S, A45447S, A45449, A46141S, A48003S and A48004S.

The cameras were solved together on plate XI of the official plans, so every
plate can be laid flat on the same wall and the copies averaged. That takes
out the grain and keeps the drawing. The fret and the key pattern repeat, so
their repeats are averaged too. Where the fret is broken, a figure lies over
it: the clouds cut themselves out that way. The outline of the beast and of the
ground it stands on is traced from A48004S.

python3 tools/asie.py PLATES OUT      write OUT/<name>.npz and check sheets
python3 tools/sculpture/panel.py OUT/<name>.npz public/sculpture/asie-<name> ...

PLATES holds the 2000 px copies of tools/kahn.py, and A46141S at 800 px.
Needs opencv.
"""
import sys
from pathlib import Path

import cv2
import numpy as np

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
shapes = Path(__file__).parents[1] / 'public/sculpture'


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


def crisp(a, soft, rounds=14):
    """Undoes the blur of the lens on averaged plates (Richardson and Lucy). `soft` is
    the blur in pixels. It adds no line that the plates do not hold."""
    a = cv2.fastNlMeansDenoisingColored(np.uint8(np.clip(a, 0, 255)), None, 6, 14, 5, 15)
    a = np.float32(a) + 1
    seen = a.mean(2)
    g = seen.copy()
    for _ in range(rounds):
        g *= blur(seen / np.maximum(blur(g, soft), 1), soft)
    return np.clip(a * (g / seen)[..., None], 0, 255)


def save(name, h, metres, tone, mask=None, house='asie', colour=None):
    ppm = h.shape[1] / metres
    gy, gx = np.gradient(h * ppm)
    n = np.dstack([-gx, gy, np.ones_like(h)])
    n /= np.linalg.norm(n, axis=2, keepdims=True)
    local = np.float32(tone / np.maximum(blur(tone, 0.12 * ppm), 0.02))
    extra = {} if mask is None else {'mask': np.uint8(mask)}
    if colour is not None:
        extra['colour'] = colour
    # A cast with the plate's colour has its shade in there already.
    if (shapes / f'{house}-{name}-colour.webp').exists():
        local = np.ones_like(local)
    np.savez(out / f'{name}.npz', h=np.float32(h), n=np.float32(n), metres=metres, tone=local, **extra)
    light = np.clip(n @ np.array([0.38, 0.62, 0.68]), 0, 1) ** (1 / 2.2) * 230
    if mask is not None:
        light = np.where(mask > 0, light, 0)
    cv2.imwrite(str(out / f'{name}-check.jpg'), np.vstack([np.clip(tone / np.percentile(tone, 97) * 235, 0, 255), light]).astype(np.uint8))
    print(name, h.shape, f'{metres} x {round(h.shape[0] / ppm, 3)} m')


def colour(name, light, bright, bold=1.15, rich=1.0, house='asie'):
    """The plate's own colour beside the carving, as <name>-colour.webp. `light` is
    linear, with the shadow of the eave taken out; `bright` is its mean as an albedo.
    The grain has colour, so the hue is taken from a wide neighbourhood."""
    g = light.mean(2)
    wide = blur(light, 14)
    tone = np.clip(g / g.mean(), 0.02, 6) ** bold
    c = tone[..., None] * np.maximum(1 + rich * (wide / wide.mean(2, keepdims=True) - 1), 0)
    image = np.clip(c * bright / tone.mean(), 0, 1) ** (1 / 2.2) * 255
    cv2.imwrite(str(shapes / f'{house}-{name}-colour.webp'), image.astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 92])


def contrast(name, more=0.9, house='asie'):
    """Gives the hollows back the depth that the plate's film took from them."""
    file = str(shapes / f'{house}-{name}-colour.webp')
    image = np.float32(cv2.imread(file))
    grey = image.mean(2, keepdims=True)
    image *= np.clip((grey / np.median(grey)) ** more, 0.3, 1.12)
    cv2.imwrite(file, np.uint8(np.clip(image, 0, 255)), [cv2.IMWRITE_WEBP_QUALITY, 92])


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


def sunlit(a):
    """Takes the eave's shadow out of a relief of the porch. The plain stone on
    both sides shows how dark, and how blue, each row is."""
    light = np.float32(a / 255) ** 2.2
    H = len(light)
    row = np.median(np.concatenate([light[:, 8:44], light[:, -48:-12]], 1), 1)
    row = np.minimum(cv2.GaussianBlur(row, (1, 19), 3) / np.percentile(row, 90, axis=0), 1)
    light = light / np.maximum(row, 0.1)[:, None]
    # The scalloped edge of the shadow is evened out where it falls.
    g = light.mean(2)
    near = cv2.GaussianBlur(g, (0, 0), sigmaX=16, sigmaY=12)
    far = cv2.GaussianBlur(g, (0, 0), sigmaX=90, sigmaY=40)
    # So is the haze above it, which the division makes pale.
    edge = np.argmax(row.mean(1) > 0.55)
    k = np.exp(-((np.maximum(np.arange(H) - edge, 0) / 22) ** 2))[:, None]
    return light * (1 - k + k * np.minimum(far, np.median(g[edge:])) / near)[..., None]


# The fret: one repeat is 132.4 x 233 pixels at 400 pixels to the metre.
across, down = 132.4, 233


def fret(shape, x0=0, y0=0):
    ys, xs = np.mgrid[0 : shape[0], 0 : shape[1]]
    tile = np.load(out / 'fret-tile.npy')
    h, w = tile.shape
    u, v = ((xs + x0) % across) / across * w, ((ys + y0) % down) / down * h
    return cv2.remap(np.pad(tile, 1, mode='wrap'), np.float32(u + 0.5), np.float32(v + 0.5), cv2.INTER_LINEAR)


land = [(80, 600), (92, 510), (112, 445), (165, 398), (230, 402), (300, 450), (350, 500), (420, 488), (560, 486), (680, 480), (725, 408), (790, 392), (900, 408), (940, 460), (968, 600), (700, 608), (400, 608)]
animal = [
    (298, 234), (318, 172), (400, 142), (436, 100), (470, 84), (468, 132), (505, 158), (590, 156), (630, 205), (634, 262),
    # The tail, then the hind leg stretched back to the edge of the ground.
    (658, 268), (682, 215), (692, 150), (715, 112), (770, 104), (797, 116), (755, 145), (738, 195), (706, 240), (694, 296),
    (702, 345), (760, 380), (850, 398), (902, 440), (940, 545), (948, 592), (908, 592), (893, 522), (829, 466), (790, 500),
    (782, 590), (722, 590), (748, 505), (722, 458), (692, 412), (630, 406), (580, 388), (520, 420), (420, 450), (362, 490), (346, 596), (318, 598),
    (320, 500), (322, 400), (350, 335), (400, 280), (384, 262), (330, 250),
]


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
    body |= np.isin(tag, [i for i in range(1, n) if stats[i, 4] < 1500])
    body = blur(body, 9) > 0.5
    # The beast and the ground under it, traced from A48004S.
    ground, figure = (cv2.fillPoly(np.zeros(body.shape, np.uint8), [np.int32(p)], 1) for p in (land, animal))
    ground, figure = (blur(q, 7) > 0.5 for q in (ground, figure))
    ys, xs = np.mgrid[0 : y1 - y0, 0 : x1 - x0]
    clouds = body & (((xs < 235) & (ys < 430)) | ((xs > 790) & (ys < 290))) & ~figure
    body = clouds | ground | figure
    tone = (two / np.maximum(blur(two, 90), 1) + rest / np.maximum(blur(rest, 90), 1))[y0:y1, x0:x1] / 2
    lines = 0.014 * step(lines[y0:y1, x0:x1])
    solved = blur(heights(blur(tone, 2.6), 400, 0.3), 1.6)
    # The figure stands little prouder than the fret. The plates' own shade draws it.
    figure = 0.014 + 0.005 * dome(body, 40) + 0.005 * dome(figure, 9) + 0.008 * dome(figure, 60) + 0.007 * solved
    cream = np.float32([0.386, 0.533, 0.597])  # blue, green, red of the wall
    # The two nearest plates are stained on the right, where the third takes over.
    one = lambda q: np.float32(q).mean(2) / np.maximum(blur(np.float32(q).mean(2), 60), 1)
    right = np.clip((np.arange(W) - 790) / 60, 0, 1)
    ink = (1 - right) * (one(a[0]) * 0.4 + one(a[1]) * 0.4 + one(a[2]) * 0.2) + right * one(a[2])
    drawn = np.clip(ink[y0:y1, x0:x1], 0.4, 1.3)[..., None] ** 2.4
    for side in ('beast', 'beast-south'):
        colour(side, (drawn if side == 'beast' else drawn[:, ::-1]) * cream, 0.78 * float(cream.mean()), 1)
        contrast(side)
    h = blur(np.where(body, np.maximum(figure, lines), lines), 1.0)
    save('beast', h, (x1 - x0) / 400, tone)
    # Every plate shows the southern beast as the mirror of this one.
    save('beast-south', h[:, ::-1], (x1 - x0) / 400, tone[:, ::-1])
    image = np.float32(cv2.imread(str(shapes / 'asie-beast-colour.webp')))
    clear = blur(np.float32(body), 6) < 0.02
    clear[:8] = clear[-8:] = False  # the shade of the panel's own edge
    ys, xs = np.nonzero(clear)
    wave = lambda ys, xs: (((ys + 166) % down).astype(int), (xs % across / across * 132).astype(int))
    total, count = np.zeros((233, 132, 3)), np.zeros((233, 132, 1))
    np.add.at(total, wave(ys, xs + 14), image[ys, xs])
    np.add.at(count, wave(ys, xs + 14), 1)
    mean = total / np.maximum(count, 1)
    repeat = lambda shape, start: np.uint8(mean[wave(*(q + d for q, d in zip(np.mgrid[: shape[0], : shape[1]], (0, start))))])
    # Lengths of fret alone, for the wings, and for both sides of the beast on the returns, where the
    # fret runs on from the beast's own panel: two repeats before it, the rest of the 3.6 m behind.
    for name, wide, start in (
        ('fret', 0.88, 14),
        ('fret-mid', 1.15, 14),
        ('fret-left', 0.662, 14),
        ('fret-right', 0.278, 14 + x1 - x0),
    ):
        shape = (y1 - y0, round(wide * 400))
        # Painted like the fret round the beast: the mean of all its repeats there.
        cv2.imwrite(str(shapes / f'asie-{name}-colour.webp'), repeat(shape, start), [cv2.IMWRITE_WEBP_QUALITY, 92])
        q = 0.014 * step(fret(shape, start, 166))
        save(name, blur(q, 0.8), wide, np.ones_like(q))


def panels():
    """Three glazed reliefs over the porch."""
    others = ['A45446S', 'A45445S', 'A45447S', 'A46141S']
    for name, u0, u1 in (('porch-south', -3.7, -1.72), ('porch-middle', -0.9, 1.09), ('porch-north', 1.93, 3.9)):
        a = stack(['A45449', *others], front, u0 - 0.2, u1 + 0.2, 4.9, 6.1, 300)
        # A45449 stands nearest and is the sharpest. The small copy adds little.
        weight = np.float32([3, 1.3, 1.3, 1.3, 0.6][: len(a)])
        a = crisp(np.average(a, axis=0, weights=weight), 4)
        colour(name, sunlit(a)[36:-30, 60:-60], 0.1, 1.1, 0.8)
        t = a.mean(2) / 255
        e = 60
        t = t[36:-30, e:-e]
        # The eave shades the upper half; the light within it still tells the form.
        t = t / np.maximum(blur(t, 60), 0.03)
        save(name, 0.012 + 0.013 * blur(heights(blur(t, 2), 300, 0.3), 2.5), t.shape[1] / 300, t)


def dragon():
    """Glazed relief beside the door, with its border of studs."""
    ppm = 260
    plates = stack(['A45446S', 'A45445S', 'A45447S', 'A46141S'], wing, 8.9, 11.0, 0.9, 5.6, ppm)
    whole = np.mean(plates, 0)
    l, r, t, b = 43, 511, 285, 1198
    a = whole[t:b, l:r].mean(2) / 255
    inner = (80, 402, 90, 832)  # left, right, top, bottom of the sunk field
    x0, x1, y0, y1 = inner
    # The flowers on a glazed elephant hide the lower left corner. Leave it smooth.
    gone = np.zeros(a.shape, np.uint8)
    cv2.ellipse(gone, (138, 890), (62, 72), 0, 0, 360, 1, -1)
    a = np.float32(cv2.inpaint(np.uint8(a * 255), gone, 5, cv2.INPAINT_TELEA)) / 255
    clear = crisp(np.average(plates, axis=0, weights=[1.2, 1, 1, 0.6]), 2.6)[t:b, l:r]
    # Its mirror image, the other lower corner, covers the flowers.
    w = blur(gone, 5)[..., None]
    clear = clear * (1 - w) + clear[:, ::-1] * w
    light = np.float32(clear / 255) ** 2.2
    # The plates show it a third as bright as the sunlit wall and far bluer. Under our sun that
    # takes this dark paint (blue, green, red), with its hues kept to a hand's breadth.
    tone = np.clip(light.mean(2) / light.mean(), 0.02, 6) ** 1.45
    wide = blur(light, 7)
    hue = wide / wide.mean(2, keepdims=True)
    hue = hue / hue.mean((0, 1)) - 1
    paint = tone[..., None] / tone.mean() * np.maximum(1 + 2.2 * hue, 0.2) * np.float32([0.98, 1.06, 0.84]) * 0.034
    cv2.imwrite(
        str(shapes / 'asie-dragon-colour.webp'),
        np.uint8(np.clip(paint, 0, 1) ** (1 / 2.2) * 255),
        [cv2.IMWRITE_WEBP_QUALITY, 93],
    )
    h = np.full_like(a, 0.03)
    low = calm(clear, ppm, 0.02)
    # The two bends of the body that every plate shows whole: down from the tail, and the loop.
    for body, thick in (
        ([(262, 215), (263, 258), (226, 300), (192, 348), (184, 404), (198, 446)], 13),
        ([(240, 552), (220, 604), (240, 636), (284, 624), (334, 604), (384, 594)], 13),
    ):
        k = np.zeros(a.shape, np.uint8)
        t0 = np.linspace(0, 1, len(body))
        t1 = np.linspace(0, 1, 60)
        curve = np.polyfit(t0, np.array(body), min(4, len(body) - 1))
        line = np.stack([sum(c[i] * t1 ** (len(curve) - 1 - j) for j, c in enumerate(curve)) for i in (0, 1)], 1)
        cv2.polylines(k, [np.int32(np.round(line))], False, 1, 2 * thick)
        low = low + 0.013 * blur(dome(k, thick), 2)
    h[y0:y1, x0:x1] = low[y0:y1, x0:x1]
    # Two rows of studs all round, 0.16 m apart, broken by six bosses, each a low pyramid whose
    # upper face catches the sky.
    ys, xs = np.mgrid[0 : b - t, 0 : r - l]
    bosses = [(237, 38), (35, 192), (433, 192), (35, 708), (433, 708), (237, 872)]
    for i in range(12):
        for j in range(23):
            if 1 < i < 10 and 1 < j < 21:
                continue
            cx, cy = 18 + i * (r - l - 36) / 11 + 5 * (i == 10), 21 + j * (b - t - 42) / 22
            if any(abs(cx - u) < 44 and abs(cy - v) < 40 for u, v in bosses):
                continue
            d = np.hypot(xs - cx, ys - cy) / 13.5
            h = np.where(d < 1, 0.03 + 0.015 * np.sqrt(np.maximum(0, 1 - d**2)), h)
    for u, v in bosses:
        square = np.maximum(abs(xs - u), abs(ys - v))
        h = np.where(square < 34, 0.03 + 0.022 * (1 - square / 34), h)
    # The studs shine pale on a dark ground in every plate. Their own shadows,
    # which differ from plate to plate, are left out.
    rim = np.ones(a.shape, bool)
    rim[y0:y1, x0:x1] = False
    stud = blur(np.float32(h > 0.034), 1.2)
    a = np.where(rim, np.median(a[~rim]) * (0.5 + 0.62 * stud) * (a / np.maximum(blur(a, 2), 0.02)) ** 0.5, a)
    save('dragon', blur(h, 0.8), (r - l) / ppm, a)
    print('foot', 5.6 - b / ppm, 'middle', 8.9 + (l + r) / 2 / ppm)
    band = whole[38:212, 44:510]
    cv2.imwrite(str(out / 'asie-band.png'), np.clip(band * 0.92, 0, 255).astype(np.uint8))


def porch():
    """The carved stone front of the porch, laid flat to be drawn over in
    src/places/albert/asiePorch.ts, and as pictures the two gilt boards behind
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
    for name in ('asie-band', 'asie-board-south', 'asie-board-north', 'asie-vase'):
        if not (out / f'{name}.png').exists():
            continue
        image = cv2.imread(str(out / f'{name}.png'))
        if name == 'asie-band':
            # The mean of three plates is half as contrasted as any one of them (A46141S).
            grey = np.float32(blur(np.float32(image).mean(2), 1.2))[..., None]
            image = np.clip(image * np.clip((grey / np.median(grey)) ** 1.8, 0.2, 1.6), 0, 255)
        if 'board' in name:
            # Gilt letters on dark lacquer.
            light = np.float32(image / 255) ** 2.2
            g = light.mean(2)
            ink = np.clip((g / np.maximum(cv2.GaussianBlur(g, (0, 0), sigmaX=60, sigmaY=30), 0.004) - 1) * 0.55, 0, 1)
            ink[-20:] = 0
            ink = ink * (abs(np.arange(ink.shape[1]) - ink.shape[1] / 2 + 2) < 0.3 * ink.shape[1])
            image = np.clip(np.float32([0.012, 0.014, 0.022]) * (1 - ink[..., None]) + np.float32([0.07, 0.24, 0.38]) * ink[..., None], 0, 1) ** (1 / 2.2) * 255
        cv2.imwrite(str(Path(to) / f'{name}.webp'), np.uint8(image), [cv2.IMWRITE_WEBP_QUALITY, 88])


if __name__ == '__main__':
    folder, out = Path(sys.argv[1]), Path(sys.argv[2])
    out.mkdir(exist_ok=True, parents=True)
    for piece in sys.argv[3:] or ['beast', 'panels', 'dragon', 'porch']:
        globals()[piece]()
    pictures(Path(__file__).parents[1] / 'public/paintings')
