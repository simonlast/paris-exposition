"""Lift real carving, ironwork and brick from the plates of plots 14 and 16.

The cameras come from two joint fits (tools/plate_fit.py): A46200, A46211S and
plate LII of the official report for Roubaix-Tourcoing; A46213S, A46211S, A47973
and plate LVII for Nancy. Each piece is squared up in metres, its uneven light is
divided out, and white stone is set to the plaster's own tone. Bricks are finer
than the plates resolve, so they are drawn at the measured course height in the
tones the plates give. Writes public/south/lifts.webp and src/south/liftAtlas.json.

    python tools/esplanade_lifts.py
"""
import json
import sys
from pathlib import Path
import cv2
import numpy as np

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / 'tools'))
from plate_fit import project  # noqa: E402
from brick_facade import Wall  # noqa: E402

CAMS = {
    'A46200': (2.4101, 377.6166, 1.3306, 39.2618, -3.0794, -0.0899, 36.8598, 0.2313),
    'A46211S': (40.886, 338.1151, 1.7421, 215.4636, 0.3426, 0.2769, 36.0714, 0.2246),
    'A46213S': (0.9039, 409.7844, 1.7558, 38.2798, -0.0059, -0.1174, 35.9519, 0.1241),
    'A47058S': (-25.3043, 337.5419, 1.2644, 3.8412, 1.4163, -0.5053, 45.0088, -0.046),
    'A47973': (-0.4351, 392.8669, 1.613, 87.7755, -0.1508, 0.4451, 28.7845, 0.2043),
}
STONE = np.array((226, 220, 208), np.float32)[::-1]


def square(plate, corners, w, h, ppm):
    """The piece whose corners, clockwise from top left, are world points."""
    im = cv2.imread(str(ROOT / f'public/photos/full/{plate}.jpg'))
    q = project(CAMS[plate], (im.shape[1], im.shape[0]), corners).astype(np.float32)
    W, H = round(w * ppm), round(h * ppm)
    M = cv2.getPerspectiveTransform(q, np.float32([[0, 0], [W, 0], [W, H], [0, H]]))
    # Average at twice the size, which tames the starch grain of the autochrome.
    big = cv2.warpPerspective(im, np.diag([2, 2, 1]) @ M, (2 * W, 2 * H), flags=cv2.INTER_CUBIC)
    return cv2.resize(big, (W, H), interpolation=cv2.INTER_AREA).astype(np.float32)


def calm(im, chroma=2.5, luma=6):
    """Grain is mostly colour, so blur colour freely and brightness hardly at all."""
    lab = cv2.cvtColor(np.clip(im, 0, 255).astype(np.uint8), cv2.COLOR_BGR2LAB)
    lab[..., 0] = cv2.bilateralFilter(lab[..., 0], 5, luma * 3, 1.4)
    for i in (1, 2): lab[..., i] = cv2.GaussianBlur(lab[..., i], (0, 0), chroma)
    return cv2.cvtColor(lab, cv2.COLOR_LAB2BGR).astype(np.float32)


def over_door():
    """The relief and the small sign over the Collectionneur's garden door. White on
    white in soft light, so the plate's faint shading is made four times stronger."""
    x, z, ppm = -24.717, 322.337, 300

    def cut(x0, x1, y0, y1):
        c = [(x + x0, y1, z), (x + x1, y1, z), (x + x1, y0, z), (x + x0, y0, z)]
        return cv2.cvtColor(square('A47058S', c, x1 - x0, y1 - y0, ppm).astype(np.uint8), cv2.COLOR_BGR2GRAY).astype(np.float32)

    whole = cut(-.75, .75, 2.4, 4.75)
    H, W = whole.shape
    # The fountain child hides the right edge, which was plain wall, and the door
    # begins just under the sign. Leave both out of the mean.
    across = np.arange(W) / ppm - .75
    seen = np.ones_like(whole) * (1 - np.clip((across - .40) / .07, 0, 1))
    seen[round((4.75 - 2.455) * ppm):] = 0
    mean = cv2.GaussianBlur(whole * seen, (0, 0), 60) / (cv2.GaussianBlur(seen, (0, 0), 60) + 1e-3)
    v = np.clip((whole / np.maximum(mean, 1) - 1) * 700 + 128, 0, 255).astype(np.uint8)
    v = cv2.fastNlMeansDenoising(v, None, 22, 9, 31).astype(np.float32)
    v = (cv2.GaussianBlur(v, (0, 0), 1.2) - 128) / 700 * seen
    v = np.clip(v * 4, -.5, .16)
    stone = (1 + v)[..., None] * STONE
    row = lambda y: round((4.75 - y) * ppm)
    col = lambda u: round((u + .75) * ppm)
    return {
        'embrace': np.clip(stone[row(4.56):row(2.66), col(-.62):col(.62)], 0, 255),
        'entree': np.clip(stone[row(2.585):row(2.46), col(-.27):col(.29)], 0, 255),
    }


def white(im, level, tone=STONE):
    """Set the plate's lit plaster to the plaster of the scene."""
    return np.clip(im / np.float32(level) * tone, 0, 255)


def level(im, r=60):
    """Divide out broad light, keeping carving."""
    g = cv2.cvtColor(im.astype(np.uint8), cv2.COLOR_BGR2GRAY).astype(np.float32)
    return im / (cv2.GaussianBlur(g, (0, 0), r)[..., None] + 1)


# Roubaix: metres along the east front from its middle, seen from outside.
XE, XW, CX, CZ = 31.816, 15.387, 23.6, 352.71


def gable(u0, u1, y0, y1, ppm, out=0.04):
    c = [(XE + out, y, CZ - u) for u, y in ((u0, y1), (u1, y1), (u1, y0), (u0, y0))]
    return square('A46211S', c, u1 - u0, y1 - y0, ppm)


def lift(px0, px1, py0, py1, ppm=220, carved=True):
    """Same, given in the pixels of the working sheet: 150 a metre from u -5.3, y 9.1."""
    im = calm(gable(px0 / 150 - 5.3, px1 / 150 - 5.3, 9.1 - py1 / 150, 9.1 - py0 / 150, ppm, 0), 4)
    return white(im, np.percentile(im.reshape(-1, 3), 93, axis=0) if carved else (232, 222, 226), STONE * 1.05)


COURSE = 0.0667  # 16 courses between the stone block and the ledge at the corner in A46211S


def mix(rng, tone, spread):
    """One brick: rose, ochre or grey-brown, as they lie side by side in A46211S and A46200."""
    k = rng.normal(1, spread)
    warm = rng.normal(0, spread * 0.35)
    kind = rng.random()
    lean = (1.012, 0.994, 0.99) if kind < 0.35 else (1.01, 1.004, 0.98) if kind < 0.6 else (0.985, 0.99, 1.0)
    return tuple(float(np.clip(v * k * (1 + warm * s) * q, 0, 255)) for v, s, q in zip(tone, (1, 0, -1), lean))


def bricks(w, h, tone, spread):
    """Stretchers and headers by turns in every course, with flush joints little lighter than the brick
    and a thin shade under each course."""
    b = Wall(w, 0, h)
    b.rect(0, w, 0, h, tuple(min(255, v * 1.1) for v in tone))
    rng, y, row = np.random.default_rng(16), 0.0, 0
    while y < h - 0.01:
        u, k = -0.167 * (row % 2) - 0.02 * (row % 3), 0
        while u < w:
            long = 0.225 if k % 2 == 0 else 0.11
            if rng.random() < 0.08:
                long = 0.335 - long
            l, r, top = max(u, 0) + rng.uniform(0.002, 0.006), min(u + long, w) - rng.uniform(0.002, 0.006), min(y + COURSE, h)
            c = mix(rng, tone, spread)
            cv2.rectangle(b.im, b.at(l, top - 0.004), b.at(r, y + 0.006), c, -1)
            cv2.rectangle(b.im, b.at(l, y + 0.006), b.at(r, y + 0.002), tuple(v * rng.uniform(0.7, 0.86) for v in c), -1)
            u, k = u + long, k + 1
        y, row = y + COURSE, row + 1
    return b.done()[..., ::-1]


def soldiers(w, h, tone, spread):
    """Standing bricks under a ledge."""
    b = Wall(w, 0, h)
    b.rect(0, w, 0, h, tuple(v * 1.06 for v in tone))
    rng = np.random.default_rng(3)
    n = round(w / COURSE)
    for i in range(n):
        cv2.rectangle(b.im, b.at((i + 0.06) * w / n, h - 0.006), b.at((i + 0.94) * w / n, 0.006), mix(rng, tone, spread), -1)
    return b.done()[..., ::-1]


# Nancy: metres south of the middle, on a plane at x.
MID, FRONT, FRIEZE = 391.996, 14.774, 18.072


def nancy(plate, x, u0, u1, y0, y1, ppm):
    return square(plate, [(x, y, MID + u) for u, y in ((u0, y1), (u1, y1), (u1, y0), (u0, y0))], u1 - u0, y1 - y0, ppm)


def hammered():
    """The glass of the tall window at Nancy's corner in A46200: lens-shaped dents that catch the sky, as
    bright and as dark over the pane as the plate has them. The dents themselves are made up of noise."""
    w, h, ppm = 1.13, 2.2, 190
    seen = cv2.cvtColor(np.uint8(np.clip(nancy('A46200', 15.2, -23.08, -21.95, 0.88, 3.06, 100), 0, 255)), cv2.COLOR_BGR2GRAY)
    # The bars and the bill are not glass.
    glass = np.ones(seen.shape, np.float32)
    H, W = seen.shape
    for a, b in ((0.12, 0.2), (0.76, 0.84)):
        glass[:, int(a * W) : int(b * W)] = 0
    for y in (2.39, 1.65):
        glass[int((3.06 - y - 0.06) * 100) : int((3.06 - y + 0.06) * 100)] = 0
    glass[int(0.74 * 100) : int(1.42 * 100), int(0.26 * W) : int(0.74 * W)] = 0
    far = lambda q: cv2.GaussianBlur(np.float32(q), (0, 0), 13)  # noqa: E731
    broad = cv2.resize(far(seen * glass) / np.maximum(far(glass), 0.02), (round(w * ppm), round(h * ppm)), interpolation=cv2.INTER_CUBIC)
    rng = np.random.default_rng(46200)
    n = rng.standard_normal(broad.shape).astype(np.float32)
    n = cv2.GaussianBlur(n, (0, 0), 1.5, sigmaY=2.1)
    n = n / n.std()
    lens = np.clip(n, -0.6, 2.2)
    im = broad * (0.82 + 0.22 * lens)
    return np.clip(im[..., None] * np.float32((1.0, 0.985, 0.95)), 14, 225)


pieces = {
    'hammered': hammered(),
    'bill': calm(nancy('A46200', 15.2, -22.74, -22.28, 1.7, 2.27, 260), 5, 7),
    'field': bricks(4, 4, (162, 157, 149), .032),
    'dark': bricks(1, 3, (124, 109, 90), .07),
    'soldier': soldiers(4, .3, (152, 146, 136), .035),
}
images = {n: im.astype(np.float32) for n, im in pieces.items()}
images['stems'] = white(calm(nancy('A46213S', FRONT + .15, -11.8, -11.27, 0.86, 3.08, 170), 3), (255, 250, 250))


def workshop(side):
    """A window of the Diamantaires from A47092S, on the face left or right of the near corner."""
    from pavilion_panels import cameras, square as plane
    w, h = cameras['A47092S'][:2]
    im = cv2.resize(cv2.imread(str(ROOT / 'public/photos/full/A47092S.jpg')), (w, h), interpolation=cv2.INTER_AREA)
    q, a = np.radians(22.5 * side), 3.34
    p = plane(im, 'A47092S', np.sin(q) * a, np.cos(q) * a, np.cos(q), -np.sin(q), -1.14, 1.14, 1.05, 2.8, 240)
    return calm(p.astype(np.float32), 2)


def unlettered(im):
    """The window without its painted words, which src/signs/taillerie.ts draws on the glass."""
    k = 240 / 800
    box = lambda x0, y0, x1, y1: (slice(round((y0 - 7) * k), round((y1 + 7) * k)), slice(round((x0 - 8) * k), round((x1 + 8) * k)))
    grey = cv2.cvtColor(np.clip(im, 0, 255).astype(np.uint8), cv2.COLOR_BGR2GRAY).astype(np.float32)
    mask = np.zeros(grey.shape, np.uint8)
    for b in ((655, 428, 1172, 492), (574, 622, 1228, 678), (570, 982, 766, 1026),
              (1018, 975, 1272, 1026), (1484, 982, 1700, 1022), (88, 358, 408, 408), (88, 434, 340, 476),
              (100, 484, 356, 524), (100, 532, 270, 572), (100, 580, 402, 620), (90, 984, 350, 1024)):
        s = box(*b); part = grey[s]
        mask[s] |= ((part > np.percentile(part, 35) + 9) * 255).astype(np.uint8)
    # The tops of three heads, which would stay above the bench.
    for b in ((212, 975, 350, 1090), (775, 1040, 890, 1090), (1024, 1034, 1140, 1090)):
        mask[box(*b)] = 255
    mask = cv2.dilate(mask, np.ones((3, 3), np.uint8))
    clean = cv2.inpaint(np.clip(im, 0, 255).astype(np.uint8), mask, 4, cv2.INPAINT_TELEA).astype(np.float32)
    # The filled places take the grain of the rest.
    rough = np.random.default_rng(7).normal(0, 2.4, grey.shape)[..., None]
    out = np.where(mask[..., None] > 0, clean + rough, im).astype(np.float32)
    # Behind the upper lines hangs the blind, whose foot runs level across the window. Every row
    # goes on evenly from the bare cloth on the left to that on the right.
    s = box(622, 118, 1184, 446)
    part = out[s]
    left, right = out[s[0], s[1].start - 9:s[1].start], out[s[0], s[1].stop:s[1].stop + 40]
    t = np.linspace(0, 1, part.shape[1])[None, :, None]
    even = left.mean(1, keepdims=True) * (1 - t) + right.mean(1, keepdims=True) * t
    grain = right - right.mean(1, keepdims=True)
    grain = np.concatenate([grain, grain[:, ::-1]] * 4, 1)[:, :part.shape[1]]
    out[s] = even + grain
    return out


def lettered():
    """The workshop without its cutters: below the lettering the right light, which
    nobody sits behind, carries on across the others."""
    im = unlettered(workshop(-1))
    H, W = im.shape[:2]
    low, third = round((2.8 - 1.46) * 240), round((1.14 - .6) * 240)
    clean = im[low:, W - third + 8: W - 12]
    row = np.concatenate([clean[:, ::-1], clean, clean[:, ::-1], clean, clean[:, ::-1]], 1)[:, :W - third + 8]
    im[low:, :W - third + 8] = row
    return im



def jars():
    """The four enamelled jars of the Cour des Metiers, half way round each.

    Redrawn line for line: 'jarNE' from A46168S, 'jarNW' from A46172S, 'jarSW' and
    'jarSE' from A47172. They are too small in the plates to lift. Height runs from
    foot to lip, as measured on each plate; the half turned away is inferred."""
    S, W, H = 4, 300, 380
    ground, gilt, dull, copper = (30, 33, 42), (104, 168, 194), (84, 128, 142), (56, 66, 104)

    def blank():
        im = np.zeros((H * S, W * S, 3), np.uint8)
        im[:] = ground
        return im

    P = lambda a, v: (round(a * W * S), round((1 - v) * H * S))
    path = lambda im, pts, tone, w: cv2.polylines(im, [np.int32([P(*p) for p in pts])], False, tone, round(w * S), cv2.LINE_AA)
    fill = lambda im, pts, tone: cv2.fillPoly(im, [np.int32([P(*p) for p in pts])], tone, cv2.LINE_AA)

    def zigzag(im, v, rise, n, tone, w, phase=0):
        path(im, [((i + phase) / 2 / n, v + (rise if i % 2 else 0)) for i in range(-2, 2 * n + 3)], tone, w)

    def wave(im, v, rise, n, tone, w):
        path(im, [(t / 200, v + rise * np.sin(t / 200 * n * 2 * np.pi)) for t in range(201)], tone, w)

    ne = blank()
    for i in range(22): path(ne, [((i + .5) / 22, .855), ((i + .5) / 22, .905)], gilt, 3)
    for k in range(5): zigzag(ne, .8 - .034 * k, -.05, 6, gilt if k % 2 else dull, 2.4)
    n = 12
    for i in range(n + 1):
        for v, r, tone in ((.575, .03, gilt), (.545, .03, copper), (.605, .03, copper)):
            c = (i + (0 if v == .575 else .5)) / n
            fill(ne, [(c - .4 / n, v), (c, v + r), (c + .4 / n, v), (c, v - r)], tone)
    zigzag(ne, .64, -.035, 12, gilt, 2)
    for k in range(3): zigzag(ne, .5 - .03 * k, -.04, 6, dull, 2)
    for i in range(7):
        c = i / 6
        path(ne, [(c, .4), (c, .08)], gilt, 2.2)
        for v in np.arange(.12, .39, .025):
            for q in (-1, 1): path(ne, [(c, v), (c + q * .025, v + .02)], dull, 1.6)

    nw = blank()
    for v in (.86, .885, .91): wave(nw, v, .006, 11, gilt, 3)
    for k, v in enumerate((.815, .77, .725, .675, .62)): wave(nw, v, .009 + .002 * k, 8, gilt, 4)
    wave(nw, .545, .016, 4, gilt, 5)
    for c in (0, 1):
        for i in range(-6, 7):
            path(nw, [(c + i * .017, .56), (c + i * .017, .47)], gilt, 3.4)
            path(nw, [(c + i * .017, .44), (c + i * .014, .3)], copper, 3)
    for q in (0, 1):
        g = lambda a: abs(q - a)
        path(nw, [(g(.12), .55), (g(.24), .44), (g(.76), .44)], gilt, 3)
    zigzag(nw, .41, .03, 8, gilt, 4)
    fill(nw, [(0, .46), (.11, .46), (.11, .3), (0, .3)], ground)
    fill(nw, [(1, .46), (.89, .46), (.89, .3), (1, .3)], ground)
    for i in range(-6, 7):
        for c in (0, 1): path(nw, [(c + i * .017, .44), (c + i * .014, .3)], copper, 2.6)
    for i in range(6): path(nw, [(.25 + i * .1, .4), (.25 + i * .1, .07)], gilt, 3)

    sw = blank()
    zigzag(sw, .85, .04, 11, gilt, 2.6)
    n = 8
    for i in range(n + 1):
        c = i / n
        fill(sw, [(c - .014, .84), (c + .014, .84), (c + .02, .69), (c - .02, .69)], gilt)
        fill(sw, [(c + .5 / n - .018, .7), (c + .5 / n + .018, .7), (c + .5 / n + .018, .47), (c + .5 / n - .018, .47)], dull)
        fill(sw, [(c - .03, .66), (c + .03, .66), (c + .03, .6), (c - .03, .6)], copper)
        fill(sw, [(c - .044, .595), (c + .044, .595), (c + .044, .515), (c - .044, .515)], gilt if i % 2 else dull)
        fill(sw, [(c + .5 / n - .044, .505), (c + .5 / n + .044, .505), (c + .5 / n + .044, .42), (c + .5 / n - .044, .42)], dull if i % 2 else gilt)
        fill(sw, [(c - .012, .505), (c + .012, .505), (c + .02, .42), (c - .02, .42)], copper)
        fill(sw, [(c - .017, .41), (c + .017, .41), (c + .008, .08), (c - .008, .08)], gilt)

    se = blank()
    fill(se, [(0, .84), (1, .84), (1, .76), (0, .76)], dull)
    for v in (.775, .795, .815): zigzag(se, v, .015, 22, ground, 2.4)
    for k, v in enumerate((.745, .725, .705, .688)): path(se, [(0, v), (1, v)], copper if k % 2 else gilt, 3)
    for i in range(9):
        for v, o in ((.65, 0), (.575, .5)):
            c = (i + o) / 8
            fill(se, [(c - .038, v), (c, v + .036), (c + .038, v), (c, v - .036)], gilt if (i + (o > 0)) % 3 else copper)
    for i in range(25): path(se, [(i / 24, .52), (i / 24, .4 - .16 * (i % 3 == 0))], copper if i % 3 else dull, 2.2)

    roll = np.random.default_rng(5)
    out = {}
    for k, im in dict(NE=ne, NW=nw, SW=sw, SE=se).items():
        im = cv2.resize(im, (W, H), interpolation=cv2.INTER_AREA).astype(np.float32)
        # Hand-laid enamel: the tone drifts and each line is a little uneven.
        g = cv2.resize(roll.normal(0, 1, (H // 5, W // 5)).astype(np.float32), (W, H), interpolation=cv2.INTER_CUBIC)
        out['jar' + k] = np.clip(im * (1 + .1 * g[..., None]), 0, 255)
    return out


images |= jars()
images |= over_door()
images['letters'], images['shown'] = lettered(), workshop(1)

if __name__ == '__main__':
    W, gap = 1624, 8
    x = y = row = 0
    where, spots = {}, []
    for n, im in sorted(images.items(), key=lambda t: -t[1].shape[0]):
        h, w = im.shape[:2]
        if x + w > W: x, y, row = 0, y + row + gap, 0
        spots.append((n, im, x, y))
        x, row = x + w + gap, max(row, h)
    H = y + row
    out = np.zeros((H, W, 3), np.uint8)
    out[:] = STONE
    for n, im, x, y in spots:
        h, w = im.shape[:2]
        # A border of repeated edge keeps the smaller mipmaps clean.
        pad = cv2.copyMakeBorder(im.astype(np.uint8), 4, 4, 4, 4, cv2.BORDER_REPLICATE)
        a, b = max(0, y - 4), max(0, x - 4)
        cut = pad[a - y + 4:, b - x + 4:][: H - a, : W - b]
        out[a:a + cut.shape[0], b:b + cut.shape[1]] = cut
        where[n] = [round(v, 5) for v in (x / W, 1 - (y + h) / H, w / W, h / H)]
    cv2.imwrite(str(ROOT / 'public/south/lifts.webp'), out, [cv2.IMWRITE_WEBP_QUALITY, 88])
    (ROOT / 'src/south/liftAtlas.json').write_text(json.dumps(where, indent=1) + '\n')
    print(out.shape, sorted(where))
