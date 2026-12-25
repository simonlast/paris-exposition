"""Copy the painted walls over the two doors of the Polish hall.

A45684S shows the strip beside the front door in colour: ochre ground, a leaf
garland hanging down, a yellow stripe and a garland growing up, with red and
blue blocks. One whole repeat stands clear of the door leaf and runs on over the
height of the wall. The black and white plate of the garden side shows flowers
round the gable and the leaf band above. The band is taken from the wall of May,
where the same one is in colour. The colours of the flowers are inferred from
the light and dark of the plate and from her flower tiles. No plate shows the
wall over the front door, so it has the band and garlands but no flowers.

python3 tools/polish_doors.py <folder of full scans>   write public/paintings/polish-door*.webp
"""
import sys
from pathlib import Path

import cv2
import numpy as np

root = Path(__file__).resolve().parent.parent
scale = 400  # pixels per unit of the Polish model, as in polish_hall.py
half, foot, head = 1.95, 1.18, 4.84  # above the floor of the hall
wide, high = round(2 * half * scale), round((head - foot) * scale)
# Corners of flat pieces of wall in the full scans, from the cameras of
# src/archive/surveys/coursSurvey.ts: top left, top right, bottom right, bottom left.
strip = dict(plate='A45684S', x=(1.5, 2.0), y=(2.9, 3.7), corners=[[70.2, 522.5], [174.0, 554.9], [172.1, 782.6], [68.1, 762.5]])
gable = dict(plate='zpe', x=(-1.4, 1.25), y=(2.7, 4.1), corners=[[745.4, 218.7], [1242.8, 206.5], [1241.7, 474.9], [744.5, 477.8]])
ochre = np.float32([184, 155, 76])
red = np.float32([134, 80, 60])
blue = np.float32([92, 120, 176])
leaf = np.float32([78, 96, 58])
bare = np.float32([69, 55, 42])


def flat(piece, folder):
    w, h = (round((b - a) * scale) for a, b in (piece['x'], piece['y']))
    turn = cv2.getPerspectiveTransform(np.float32(piece['corners']), np.float32([(0, 0), (w, 0), (w, h), (0, h)]))
    plate = cv2.imread(str(Path(folder) / f"{piece['plate']}.jpg"))[..., ::-1]
    return cv2.warpPerspective(plate, turn, (w, h), flags=cv2.INTER_CUBIC).astype(np.float32)


def ease(x, a, b):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def repeat(folder):
    """One repeat of the two garlands, evened from top to bottom and set to the
    colours that the same paints have on the other walls."""
    a = flat(strip, folder)
    at = lambda x, y: (round((strip['y'][1] - y) * scale), round((x - strip['x'][0]) * scale))
    # The light on the wall fades upward: read it off the yellow stripe.
    r0, c0 = at(1.725, 3.7)
    stripe = a[:, c0 : c0 + 18].mean(2)
    keep = [i for i in range(len(stripe)) if a[i, c0 : c0 + 18, 0].mean() > a[i, c0 : c0 + 18, 2].mean() + 8]
    fall = np.polyval(np.polyfit(keep, np.log(stripe.mean(1)[keep]), 1), np.arange(len(a)))
    a *= np.exp(fall.mean() - fall)[:, None, None]
    spot = lambda x, y: np.median(a[at(x, y)[0] - 5 : at(x, y)[0] + 5, at(x, y)[1] - 6 : at(x, y)[1] + 6].reshape(-1, 3), 0)
    seen = np.array([spot(1.745, 3.15), spot(1.61, 3.275), spot(1.745, 3.265), spot(1.97, 3.3)])
    want = np.array([ochre, red, blue, bare])
    mix, *_ = np.linalg.lstsq(np.c_[seen, np.ones(4)] , want, rcond=None)
    # Four paints fix the change of colour only loosely. Lean on a plain stretch.
    low, top = np.percentile(a, 2, (0, 1)), np.percentile(a, 99, (0, 1))
    plain = 18 + (a - low) / (top - low) * (214, 206, 176)
    a = 0.45 * np.clip(np.c_[a.reshape(-1, 3), np.ones(a[..., 0].size)] @ mix, 0, 255).reshape(a.shape) + 0.55 * plain
    return np.float32(np.clip(a, 0, 255))


def main(folder):
    pair = repeat(folder)
    rise = round(0.652 * scale)  # from one red block to the next
    seam = 14
    tile = pair[-rise - seam :].copy()
    rng = np.random.default_rng(1925)
    tooth = cv2.GaussianBlur(rng.normal(0, 1, (high, wide)).astype(np.float32), (0, 0), 1.6) * 2.2
    tooth += cv2.GaussianBlur(rng.normal(0, 1, (high, wide)).astype(np.float32), (0, 0), 14) * 26
    row = lambda y: round((head - y) * scale)
    col = lambda x: round((x + half) * scale)
    out = np.empty((high, wide, 3), np.float32)
    out[:] = ochre
    # Garlands up both sides, from the red foot to the band.
    band = 4.2
    n = row(1.3) - row(band)
    tall = np.zeros((n + 2 * rise, tile.shape[1], 3), np.float32)
    mass = np.zeros((len(tall), 1, 1), np.float32)
    ramp = np.minimum(1, np.minimum(np.arange(len(tile)) + 1, len(tile) - np.arange(len(tile))) / seam)[:, None, None]
    # The block at 2.97 of the outer garland keeps its height.
    start = (row(strip['y'][0]) - row(band) - len(tile)) % rise - rise
    for y in range(start, len(tall), rise):
        a, b = max(y, 0), min(y + len(tile), len(tall))
        if b > a:
            tall[a:b] += (tile * ramp)[a - y : b - y]
            mass[a:b] += ramp[a - y : b - y]
    tall = (tall / np.maximum(mass, 1e-3))[:n]
    x0 = round(0.025 * scale)
    side = tall[:, x0 : x0 + col(half) - col(1.525)]
    out[row(band) : row(1.3), wide - side.shape[1] :] = side
    out[row(band) : row(1.3), : side.shape[1]] = side[:, ::-1]
    out[row(1.3) :] = red
    out *= 1 + (tooth / 255)[..., None] * 1.6
    # The band under the ceiling, from the wall of May.
    may = cv2.imread(str(root / 'public/paintings/polish-may.webp'))[..., ::-1].astype(np.float32)
    # From one red block of the lower garland to the next but one.
    leaves = may[204:362, 246:1157]
    leaves = cv2.resize(leaves, (leaves.shape[1], row(band) - row(4.64)), interpolation=cv2.INTER_AREA)
    leaves = np.tile(leaves, (1, 3, 1))[:, 330 : 330 + wide]
    out[row(4.64) : row(band)] = leaves
    out[: row(4.64)] = bare
    plain = out.copy()
    # Flowers round the garden gable.
    a = flat(gable, folder).mean(2)
    a = cv2.GaussianBlur(a, (0, 0), 1.1)
    h, w = a.shape
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32) / scale
    x, y = xx + gable['x'][0], gable['y'][1] - yy
    wall = y > 3.76 - np.abs(x - 0.015) * 0.985
    # Ground beside the flowers, without them and without the glass.
    base = np.where(wall, a, np.nan)
    small = base[::8, ::8]
    ground = np.empty_like(small)
    for i in range(small.shape[0]):
        for j in range(small.shape[1]):
            near = small[max(0, i - 9) : i + 10, max(0, j - 9) : j + 10]
            ground[i, j] = np.nanmedian(near) if np.isfinite(near).any() else np.nanmedian(small)
    ground = cv2.GaussianBlur(cv2.resize(ground.astype(np.float32), (w, h), interpolation=cv2.INTER_CUBIC), (0, 0), 14)
    tone = a / ground
    # The grain of the print is not paint. Small steps from the ground go.
    calm = cv2.GaussianBlur(tone, (0, 0), 2.2)
    tone = 1 + (tone - 1) * ease(np.abs(calm - 1), 0.05, 0.12)
    white, dark = ease(tone, 1.1, 1.5)[..., None], ease(1 / tone, 1.09, 1.3)[..., None]
    paint = ochre * np.clip(tone, 0.5, 1.5)[..., None]
    paint = paint * (1 - 0.8 * dark) + leaf * np.clip(tone + 0.25, 0.6, 1.2)[..., None] * 0.8 * dark
    paint = paint * (1 - 0.85 * white) + np.float32([226, 216, 190]) * 0.85 * white
    # Only the wreath itself: the plate is even ground elsewhere.
    d = np.abs((x - 0.015) / 1.17) ** 3 + np.abs((y - 2.72) / 1.27) ** 3
    near = ease(np.where(wall, 1.0, 0.0), 0, 1) * ease(-d, -1.05, -0.92) * ease(y, 2.86, 2.94)
    near = cv2.GaussianBlur(near.astype(np.float32), (0, 0), 6)[..., None]
    r, c = row(gable['y'][1]), col(gable['x'][0])
    out[r : r + h, c : c + w] = out[r : r + h, c : c + w] * (1 - near) + paint * near
    for name, picture in (('polish-door-garden', out), ('polish-door-front', plain)):
        path = root / f'public/paintings/{name}.webp'
        cv2.imwrite(str(path), np.uint8(np.clip(picture, 0, 255))[..., ::-1], [cv2.IMWRITE_WEBP_QUALITY, 86])
        print(name, wide, high, path.stat().st_size)


main(sys.argv[1])
