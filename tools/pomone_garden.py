"""The walls of Pomone towards the garden, lifted from A45588S and A45587S.

The staff was cast from one mould, 2.49 m wide and 3.17 m high, set with a half drop. So one
wall shows the same mould five times. The copies are laid flat, brought over each other
and averaged: what belongs to the mould stays, grain, shadows and flaws of the plate go.
pomoneGold.py calls lay() and gives it the drawing read by eye, which fixes the place of
the mould on the wall and lends its finest strokes a little strength.
"""

import warnings

import cv2
import numpy as np

CELL = 221.5, 601  # half the mould, in dots of 5.3 mm
STEP = 303  # what the next half hangs higher
SCANS = {
    "88": "research/photographs/full/A45588S.jpg",
    "87": "public/photos/full/A45587S.jpg",
}
# Corners of a wall on A45588S, 2560 dots wide: top left, top right, bottom right, bottom left.
# Then its size in dots of the mould, and the rows at the top that hold the cornice.
TOWER = [(645, 491), (931, 451), (931, 1409), (645, 1405)], (520, 1500), 135
WING = [(177, 888), (406, 851), (406, 1406), (177, 1408)], (330, 900), 40


def light(path):
    v = cv2.imread(path).astype(np.float64) / 255
    v = np.where(v <= 0.04045, v / 12.92, ((v + 0.055) / 1.055) ** 2.4)
    return v.mean(2).astype(np.float32)


def flat(image, corners, size):
    w, h = size
    to = np.float32([(0, 0), (w, 0), (w, h), (0, h)])
    turn = cv2.getPerspectiveTransform(np.float32(corners), to)
    wall = cv2.warpPerspective(image, turn, size, flags=cv2.INTER_CUBIC)
    wall = np.minimum(wall, np.percentile(wall, 99.4))
    # Only what strays from the light on the wall round it.
    return wall / cv2.GaussianBlur(wall, (0, 0), 80) - 1


def endless(half, x, y):
    """The wall at any point, from one half of the mould."""
    column = np.floor(x / CELL[0])
    rows = np.arange(-3, CELL[1] + 4)
    side = lambda drop, c: half[(rows + drop) % CELL[1]][:, c]
    sheet = np.hstack([side(-STEP, slice(218, 221)), side(0, slice(None)), side(STEP, slice(0, 3))])
    return cv2.remap(
        sheet,
        (x - column * CELL[0] + 3).astype(np.float32),
        (np.mod(y + column * STEP, CELL[1]) + 3).astype(np.float32),
        cv2.INTER_LINEAR,
    )


def copies(wall, top, at=(0, 0)):
    h, w = wall.shape
    y, x = np.mgrid[0 : CELL[1], 0:221].astype(np.float32)
    for i in range(-8, 9):
        for k in range(-6, 7):
            u = x + i * CELL[0] - at[0]
            v = y - i * STEP + k * CELL[1] - at[1]
            inside = (u > 10) & (u < w - 14) & (v > top) & (v < h - 30)
            if inside.sum() > 900:
                one = cv2.remap(wall, u.astype(np.float32), v.astype(np.float32), cv2.INTER_CUBIC)
                yield np.where(inside, one, np.nan)


def register(wall, half):
    """Where the mould lies on another wall, and that wall bent to fit it."""
    h, w = wall.shape
    y, x = np.mgrid[0:h, 0:w].astype(np.float32)
    soft = np.clip(cv2.GaussianBlur(wall, (0, 0), 3), -0.25, 0.25)
    ref = cv2.GaussianBlur(half, (0, 0), 2.5)
    part = np.s_[48:-24:6, 24:-24:6]
    few = cv2.GaussianBlur(soft, (0, 0), 3)[part].ravel()
    _, dx, dy = max(
        (np.corrcoef(endless(ref, x[part] + dx, y[part] + dy).ravel(), few)[0, 1], dx, dy)
        for dx in range(0, 222, 8)
        for dy in range(0, CELL[1], 8)
    )
    stop = (cv2.TERM_CRITERIA_COUNT | cv2.TERM_CRITERIA_EPS, 120, 1e-6)
    match, bend = cv2.findTransformECC(
        endless(ref, x + dx, y + dy), soft, np.eye(3, dtype=np.float32), cv2.MOTION_HOMOGRAPHY, stop, None, 5
    )
    assert match > 0.3, match
    how = cv2.INTER_CUBIC + cv2.WARP_INVERSE_MAP
    return cv2.warpPerspective(wall, bend, (w, h), flags=how), (dx, dy)


def mould():
    scans = {k: light(p) for k, p in SCANS.items()}
    tower = flat(scans["88"], *TOWER[:2])
    first = np.nanmedian(list(copies(tower, TOWER[2])), 0).astype(np.float32)
    # A45587S was taken from the same spot a moment apart. The offset is measured in research/pomone-garden-paint.py.
    c = np.array(TOWER[0], float)
    c += np.stack(
        [
            10.79 + 0.0004684 * c[:, 0] + 0.0021078 * c[:, 1],
            -4.717 - 0.0026891 * c[:, 0] - 0.0001429 * c[:, 1],
        ],
        1,
    )
    every = []
    soft = cv2.GaussianBlur(first, (0, 0), 2)
    for wall, top in [
        (tower, TOWER[2]),
        (flat(scans["88"], *WING[:2]), WING[2]),
        (flat(scans["87"], c, TOWER[1]), TOWER[2]),
    ]:
        bent, at = register(wall, first)
        for one in copies(bent, top, at):
            # The paler plate and the nearer wall are brought to the contrast of the first.
            seen = np.isfinite(one)
            mine = cv2.GaussianBlur(np.where(seen, one, soft).astype(np.float32), (0, 0), 2)
            gain = (mine * soft)[seen].sum() / (mine**2)[seen].sum()
            every.append(one * np.clip(gain, 0.5, 2))
    every = np.array(every)
    middle = np.nanmedian(every, 0)
    every[abs(every - middle) > 0.16] = np.nan
    mean = np.nanmean(every, 0)
    return np.where(np.isfinite(mean), mean, middle).astype(np.float32)


def lay(drawn):
    """The strip for the garden, 256 x 768 of tone about 0, from the one drawn by hand about 128."""
    warnings.filterwarnings("ignore", category=RuntimeWarning)
    half = mould()
    y, x = np.mgrid[0 : CELL[1], 0:443].astype(np.float32)
    wide = np.tile(endless(half, x, y), (3, 3))
    # Two copies lie under some columns and five under others.
    wide = np.clip(128 + wide * 420, 0, 255).astype(np.uint8)
    wide = cv2.fastNlMeansDenoising(wide, None, 13, 5, 15)
    clean = (wide.astype(np.float32) - 128)[CELL[1] : 2 * CELL[1], 443:886] / 420
    one = cv2.resize(clean, (256, 384), interpolation=cv2.INTER_AREA)
    new = np.vstack([one, one])
    new -= new.mean()
    old = (128 - drawn.astype(np.float32)) / 128

    def smooth(a):
        return cv2.GaussianBlur(np.tile(a - a.mean(), (3, 3)), (0, 0), 2.5)[768:1536, 256:512]

    f = np.fft.fft2
    fit = np.fft.ifft2(f(smooth(old)) * np.conj(f(smooth(new)))).real
    at = np.unravel_index(fit.argmax(), fit.shape)
    print("mould on the drawing", at, "copies fit", fit.max() / (768 * 256 * smooth(old).std() * smooth(new).std()))
    new = np.roll(new, at, (0, 1))
    strokes = np.where(abs(old) > 0.2, old, 0)
    return new + 0.08 * strokes


def field(tone):
    """Signed pigment as the wall reads it: up to 43.5 % darker, or 45 % paler."""
    return np.clip(np.round(128 - 127 * np.where(tone < 0, tone / 0.435, tone / 0.45)), 1, 255).astype(np.uint8)
