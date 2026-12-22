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
    'A46200': (0.6869, 381.8906, 1.6964, 37.7201, -1.0307, -0.3889, 32.0907, 0.1617),
    'A46211S': (40.886, 338.1151, 1.7421, 215.4636, 0.3426, 0.2769, 36.0714, 0.2246),
    'A46213S': (0.9039, 409.7844, 1.7558, 38.2798, -0.0059, -0.1174, 35.9519, 0.1241),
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


def bricks(w, h, tone, spread):
    b = Wall(w, 0, h)
    b.rect(0, w, 0, h, tuple(min(255, v * 1.2) for v in tone))
    rng, y, row = np.random.default_rng(16), 0.0, 0
    # Eleven courses to 0.8 m on A46211S; headers and stretchers mixed.
    while y < h - 0.01:
        u = -0.12 * (row % 2) - 0.03 * (row % 3)
        while u < w:
            long = 0.225 if rng.random() < 0.8 else 0.11
            k = rng.normal(1, spread)
            warm = rng.normal(0, spread * 0.35)
            c = tuple(float(np.clip(v * k * (1 + warm * s), 0, 255)) for v, s in zip(tone, (1, 0, -1)))
            cv2.rectangle(b.im, b.at(max(u, 0) + 0.005, min(y + 0.073, h) - 0.005), b.at(min(u + long, w) - 0.005, y + 0.005), c, -1)
            u += long
        y, row = y + 0.0727, row + 1
    return b.done()[..., ::-1]


def soldiers(w, h, tone, spread):
    """Standing bricks under a ledge."""
    b = Wall(w, 0, h)
    b.rect(0, w, 0, h, tuple(v * 1.1 for v in tone))
    rng = np.random.default_rng(3)
    n = round(w / 0.0727)
    for i in range(n):
        k = rng.normal(1, spread)
        cv2.rectangle(b.im, b.at((i + 0.08) * w / n, h - 0.006), b.at((i + 0.92) * w / n, 0.006), tuple(float(np.clip(v * k, 0, 255)) for v in tone), -1)
    return b.done()[..., ::-1]


# Nancy: metres south of the middle, on a plane at x.
MID, FRONT, FRIEZE = 391.996, 14.774, 18.072


def nancy(plate, x, u0, u1, y0, y1, ppm):
    return square(plate, [(x, y, MID + u) for u, y in ((u0, y1), (u1, y1), (u1, y0), (u0, y0))], u1 - u0, y1 - y0, ppm)


def pylon():
    """The carved field of the south pylon. A young tree hides its lower left,
    which repeats the right half turned over."""
    im = nancy('A46213S', FRONT, 5.65, 7.97, 1.45, 6.1, 130)
    im = level(calm(im, 4), 50)
    h, w = im.shape[:2]
    hide = round(h * 0.62)
    im[hide:, : w // 2] = im[hide:, w - w // 2:][:, ::-1]
    g = im.mean(2)
    return np.clip((1 + 1.7 * (g - np.median(g)) / np.median(g))[..., None] * STONE * 0.97, 0, 255)


def workers():
    im = calm(square('A47973', [(FRIEZE, 6.155, MID - 4.72), (FRIEZE, 6.155, MID + 4.72), (FRIEZE, 4.459, MID + 4.72), (FRIEZE, 4.459, MID - 4.72)], 9.44, 1.696, 170), 5, 4)
    g = level(im, 200).mean(2)
    g = g / np.percentile(g, 92)
    return np.clip(np.power(g, 1.25)[..., None] * STONE, 0, 255)


pieces = {
    'field': bricks(4, 4, (170, 161, 147), .075),
    'dark': bricks(1, 3, (116, 101, 87), .08),
    'soldier': soldiers(4, .3, (158, 148, 135), .08),
}
sheet = {
    'medallion': (690, 869, 462, 656), 'grille': (334, 494, 1028, 1226), 'tulips': (1032, 1122, 331, 401),
    'tulip': (948, 1040, 234, 304), 'crown': (704, 880, 20, 108), 'corbelL': (612, 690, 540, 576),
    'corbelR': (876, 954, 540, 576), 'capital': (493, 561, 992, 1056), 'clampL': (462, 556, 700, 732), 'clampR': (988, 1090, 700, 732),
}
images = {n: im.astype(np.float32) for n, im in pieces.items()}
glazed = ('medallion', 'grille')
images |= {n: lift(*q, carved=n not in glazed) for n, q in sheet.items()}
# A bush covers the lower left of the window, which repeats the right.
g = images['grille']
h, w = g.shape[:2]
m = round(w * 0.535)
g[h // 2:, 2 * m - w: m] = g[h // 2:, m:][:, ::-1]
g[h // 2:, :2 * m - w] = g[h // 2:, 2 * m - w: 2 * m - w + 1]
images['stems'] = white(calm(nancy('A46213S', FRONT + .15, -11.8, -11.27, 0.86, 3.08, 170), 3), (255, 250, 250))
images['workers'] = workers()


def workshop(side):
    """A window of the Diamantaires from A47092S, on the face left or right of the near corner."""
    from pavilion_panels import cameras, square as plane
    w, h = cameras['A47092S'][:2]
    im = cv2.resize(cv2.imread(str(ROOT / 'public/photos/full/A47092S.jpg')), (w, h), interpolation=cv2.INTER_AREA)
    q, a = np.radians(22.5 * side), 3.34
    p = plane(im, 'A47092S', np.sin(q) * a, np.cos(q) * a, np.cos(q), -np.sin(q), -1.14, 1.14, 1.05, 2.8, 240)
    return calm(p.astype(np.float32), 2)


def lettered():
    """The workshop without its cutters: below the lettering the right light, which
    nobody sits behind, carries on across the others."""
    im = workshop(-1)
    H, W = im.shape[:2]
    low, third = round((2.8 - 1.46) * 240), round((1.14 - .6) * 240)
    clean = im[low:, W - third + 8: W - 12]
    row = np.concatenate([clean[:, ::-1], clean, clean[:, ::-1], clean, clean[:, ::-1]], 1)[:, :W - third + 8]
    im[low:, :W - third + 8] = row
    return im


images['letters'], images['shown'] = lettered(), workshop(1)
images['pylon'] = pylon()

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
