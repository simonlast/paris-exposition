"""Copy "Le Poète" from the photographs as a soft, matt wall.

Four plates are averaged, and only film grain is taken out. Nothing is
sharpened and no line is redrawn. Simon found a sharpened version wrong, so
where the plates are soft the wall stays soft.

python3 tools/restore.py    write public/paintings/adler.webp (some minutes)

Needs scipy and bm3d.
"""
import json
from concurrent.futures import ProcessPoolExecutor

import cv2
import numpy as np
import scipy.sparse as sparse
from scipy.sparse.linalg import splu

import paintings
from paintings import door, guided, half, peak, root, scale, trim, work

size = 4096, 1629
# The June plate holds the hues best. A46154 is the softest.
plates = {'A46154': 0.45, 'A45415': 1.3}
# Lines drawn by hand through each area, in pixels of the trimmed wall at 160
# to the metre. They say which paint is where, not where it ends.
lines = json.loads((root / 'tools/adlerRegions.json').read_text())
names = list(lines)
# Lightness on the hazy plates, and on the wall when the haze is off.
plate = 40, 58, 63, 67, 70, 74, 78, 82, 86, 90, 100
fresh = 22, 38, 47, 55, 62, 69.5, 76.5, 83, 89, 93.5, 99
haze = 0.68  # share of that haze to take off
colour = 1.85  # the plates have faded: this much more colour than they show
specks = (1602, 572), (2378, 914)  # two spots on the emulsion


def soft(a, s):
    """Gaussian blur, worked at a smaller size when it is broad."""
    if s < 8:
        return paintings.soft(a, s)
    k = 4 if s < 30 else 8
    small = cv2.resize(np.float32(a), None, fx=1 / k, fy=1 / k, interpolation=cv2.INTER_AREA)
    return cv2.resize(paintings.soft(small, s / k), a.shape[1::-1], interpolation=cv2.INTER_LINEAR)


def lab(a):
    return cv2.cvtColor(np.clip(np.float32(a), 0, 1), cv2.COLOR_RGB2LAB)


def beyond(a, seen):
    """Continue the paint past what is seen, so no filter drags the door in."""
    out = 0
    for s in (250, 60, 7):
        m = soft(seen, s)[..., None]
        near = soft(a * seen[..., None], s) / np.maximum(m, 1e-6)
        out = np.where(m > 0.02, near, out) if s < 250 else near
    return np.where(seen[..., None] > 0, a, out)


def grain_like(a, spots, n, shape):
    """Power spectrum of the grain, from flat patches, for a picture of this shape."""
    window = np.outer(np.hanning(n), np.hanning(n))
    window /= np.sqrt((window ** 2).mean())
    power = 0
    for y, x in spots:
        q = a[y - n // 2:y + n // 2, x - n // 2:x + n // 2]
        q = q - cv2.GaussianBlur(q, (0, 0), 10)
        power = power + np.abs(np.fft.fft2(q * window)) ** 2
    power = np.float32(np.fft.fftshift(power / len(spots)))
    high, wide = shape
    return np.fft.ifftshift(cv2.resize(power, (wide, high))) * (high * wide) / (n * n)


def flattest(a, n, box, count, light):
    """Middles of the patches with the least drawing in them, off the black edges."""
    s = cv2.GaussianBlur(a, (0, 0), 5)
    drawn = cv2.boxFilter((s - cv2.GaussianBlur(a, (0, 0), 20)) ** 2, -1, (n, n))
    x0, x1, y0, y1 = box
    h = n // 2
    spots = [(drawn[y, x], y, x) for y in range(y0, y1, 24) for x in range(x0, x1, 24)
             if light[y - h:y + h, x - h:x + h].min() > 25]
    return [(y, x) for _, y, x in sorted(spots)[:count]]


def strip(job):
    # NumPy 2 dropped a name that bm3d still calls.
    if not hasattr(np, 'trapz'):
        np.trapz = np.trapezoid
    import bm3d
    a, power, amount = job
    return np.float32(bm3d.bm3d(np.float64(a), np.float64(power * amount)))


def quiet(a, amount, light, strips=12, n=64):
    """Take the grain out in upright strips, each with the grain found near it."""
    high, wide = a.shape
    edges = np.linspace(0, wide, strips + 1).astype(int)
    jobs = []
    for x0, x1 in zip(edges, edges[1:]):
        box = max(40, x0 - 150), min(wide - 40, x1 + 150), min(200, high // 4), high - 60
        spots = flattest(a, n, box, 25, light)
        part = a[:, max(0, x0 - 24):x1 + 24]
        jobs.append((part, grain_like(a, spots, n, part.shape), amount))
    with ProcessPoolExecutor() as pool:
        out = list(pool.map(strip, jobs))
    return np.hstack([o[:, min(x0, 24):min(x0, 24) + x1 - x0] for o, x0, x1 in zip(out, edges, edges[1:])])


def areas(light, hue):
    """Grow the hand-drawn lines to the edges of the paint (random walker)."""
    q = np.dstack([soft(light, 1), *(soft(hue[..., i], 4) for i in (0, 1))]).astype(np.float32)
    q = cv2.resize(q, None, fx=0.5, fy=0.5, interpolation=cv2.INTER_AREA)
    high, wide = q.shape[:2]
    mark = np.zeros((high, wide), np.uint8)
    for k, strokes in enumerate(lines.values()):
        for stroke in strokes:
            cv2.polylines(mark, [np.int32(np.array(stroke) / 2)], False, k + 1, 2)
    z = q * np.float32([1, 0.5, 0.5])
    index = np.arange(high * wide).reshape(high, wide)
    a = np.concatenate([index[:, 1:].ravel(), index[1:].ravel()])
    b = np.concatenate([index[:, :-1].ravel(), index[:-1].ravel()])
    step = np.concatenate([((z[:, 1:] - z[:, :-1]) ** 2).sum(-1).ravel(), ((z[1:] - z[:-1]) ** 2).sum(-1).ravel()])
    link = sparse.coo_matrix((np.exp(-step / 2.42).astype(float) + 2e-4, (a, b)), (index.size, index.size))
    link = (link + link.T).tocsr()
    laplace = (sparse.diags(np.asarray(link.sum(1)).ravel()) - link).tocsr()
    known = mark.ravel() > 0
    solve = splu(laplace[~known][:, ~known].tocsc(), permc_spec='MMD_AT_PLUS_A', diag_pivot_thresh=0.0,
                 options={'SymmetricMode': True}).solve
    out = np.zeros((index.size, len(lines)), np.float32)
    for k in range(len(lines)):
        here = (mark.ravel()[known] == k + 1).astype(float)
        out[known, k] = here
        out[~known, k] = solve(-(laplace[~known][:, known] @ here))
    out = out.reshape(high, wide, -1)
    full = light.shape[::-1]
    guide = light / 100
    out = np.stack([guided(guide, cv2.resize(out[..., k], full), 3, 6e-5) for k in range(len(lines))], 2)
    out = np.clip(out, 0, 1) ** 6
    return out / out.sum(2, keepdims=True)


def inside(a, m, s):
    """Average over a wide spot that stays within one paint."""
    m = np.float32(m)
    return soft(np.float32(a * m), s) / np.maximum(soft(m, s), 1e-3)


def drift(a, m, s, least):
    """Slow change of a paint across the wall, against its own average."""
    away = inside(a, m, s) - (a * m).sum() / m.sum()
    return away * np.clip(soft(np.float32(m), s) / least, 0, 1)


def settle(hue, light, seen):
    """Give each patch of paint one calm hue. Film grain speckles the hues far
    more coarsely than the drawing, and a patch is found by both together."""
    k = 3
    small = lambda a: cv2.resize(np.float32(a), None, fx=1 / k, fy=1 / k, interpolation=cv2.INTER_AREA)
    value, weight = small(hue), small(seen) + 1e-4
    guide = np.dstack([small(light) * 0.55, value * 2.2])
    high, wide = weight.shape
    steps = [(x, y) for y in range(-22, 23, 2) for x in range(-22, 23, 2) if x * x + y * y <= 484]
    for turn in range(3):
        g = cv2.GaussianBlur(guide, (0, 0), 1 if turn else 2)
        total = count = 0
        for x, y in steps:
            move = np.float32([[1, 0, x], [0, 1, y]])
            there = lambda a: cv2.warpAffine(a, move, (wide, high), borderMode=cv2.BORDER_REFLECT)
            w = np.exp(-((there(g) - g) ** 2).sum(-1) / 98 - (x * x + y * y) / 242) * there(weight)
            total = total + there(value) * w[..., None]
            count = count + w
        value_now = total / (count[..., None] + 1e-6)
        guide[..., 1:] = value_now * 2.2
    out = cv2.resize(value_now, light.shape[::-1], interpolation=cv2.INTER_CUBIC)
    return np.dstack([guided(light / 100, out[..., i], 4, 6e-5) for i in (0, 1)])


def even(light, hue, calm, part, seen, white):
    """Take out what came from the plates and the weather, area by area."""
    only = lambda *n: np.clip(soft(np.float32(sum(part[..., names.index(i)] for i in n)), 1), 0, 1)
    # Uneven light on the plates, read from bare plaster and white cloud alone.
    pale = (hue[..., 1] < 9) & (hue[..., 1] > -5) & (calm > 74)
    pale = only('white', 'ground') * pale * seen
    hue = hue - 0.9 * np.dstack([np.clip(drift(hue[..., i], pale, 70, 0.02), -9, 9) for i in (0, 1)])
    light = light - 0.75 * np.clip(drift(light, pale, 150, 0.02), -5, 5)
    # The blue: one slate sky with small variations, as in the photographs.
    sky = np.clip(soft(guided(calm / 100, part[..., names.index('sky')], 6, 1e-4), 1), 0, 1)
    sure = (sky > 0.8) * seen
    light = light - 0.7 * sky * drift(light, sure, 34, 0.03)
    hue = hue - 0.85 * sky[..., None] * np.dstack([drift(hue[..., i], sure, 34, 0.03) for i in (0, 1)])
    hue = white + (hue - white) * (1 - 0.3 * sky[..., None]) - sky[..., None] * np.float32([0.6, 0])
    light = light + 0.55 * sky * (inside(light, sky**2 * seen, 9) - soft(light, 2.2))
    # Skin: no patches, but every contour and fold is left alone.
    skin = only('flesh', 'tan')
    hue = hue + 0.75 * skin[..., None] * np.dstack([inside(hue[..., i], skin**2 * seen, 13) - hue[..., i] for i in (0, 1)])
    hue = hue + 0.22 * only('tan')[..., None] * (white - hue)
    flat = sum(guided(light / 100, np.float32(light), r, 2.5e-4) for r in (7, 13)) / 2
    drawn = soft(np.float32(np.clip((np.abs(soft(light, 1.2) - soft(light, 5)) - 1) / 2, 0, 1)), 1.5)
    light = light + 0.75 * skin * (1 - drawn) * (flat - light)
    # Broad faint blotches in all open paint.
    flat = guided(light / 100, np.float32(light), 14, 2.2e-4)
    drawn = soft(np.float32(np.clip(np.abs(soft(light, 1.5) - soft(light, 6)) / 2.2, 0, 1)), 2)
    return light + 0.45 * (1 - drawn) * (flat - light), hue


def blues(hue, part):
    """Set the three blues by the June plate, the only one that kept them,
    compared with the bare plaster on it. The sky leans to violet, the bodice
    at the far left is blue, and the dress of the woman at the peak is a pale
    grey on every plate. Light and dark stay as they were."""
    sky, cloth = (np.clip(soft(np.float32(part[..., names.index(n)]), 4), 0, 1) for n in ('sky', 'dress'))
    hue = hue + sky[..., None] * np.float32([2.2, -3.5])
    x = np.arange(hue.shape[1])[None] / hue.shape[1]
    for where, move in (((x > 0.43) & (x < 0.5), (1.1, 5.5)), (x < 0.095, (0.5, -9.5))):
        hue = hue + (cloth * where)[..., None] * np.float32(move)
    return hue


def lime(a):
    """Draw the wall larger, with the faint dry tooth of lime plaster."""
    a = cv2.resize(np.float32(a), size, interpolation=cv2.INTER_CUBIC)
    random = np.random.default_rng(1925)

    def noise(s):
        n = soft(np.float32(random.standard_normal(size[::-1])), s)
        return n / n.std()

    tooth = noise(1.1) * 0.6 + noise(2.6) * 0.5 + noise(7) * 0.35
    a[..., 0] += 0.7 * tooth * np.clip(0.6 + 0.4 * noise(40), 0.1, 1.4)
    corners = (-7.5, 8.55), (0, 10.66), (7.5, 8.55), (7.5, 5.1), (-7.5, 5.1)
    k = size[0] / (2 * half)
    field = np.zeros(size[::-1], np.uint8)
    cv2.fillPoly(field, [np.array([(int((x + half) * k), int((peak - y) * k)) for x, y in corners])], 1)
    field = soft(np.float32(field), 1.6)[..., None]
    border = np.dstack([76 + 1.2 * tooth + 0.8 * noise(40), np.full(size[::-1], 0.8), np.full(size[::-1], 3)])
    return np.clip(cv2.cvtColor(np.float32(a * field + border * (1 - field)), cv2.COLOR_LAB2RGB), 0, 1)


if __name__ == '__main__':
    paintings.plates.update(plates)
    mean = lab(trim(np.float32(paintings.combine(paintings.unfold()))))
    seen = cv2.erode(trim(np.float32(work)), np.ones((9, 9)))
    # The canopy throws a shadow and a soft edge on the wall around the door.
    seen = seen * (1 - cv2.dilate(trim(np.float32(door)), np.ones((21, 21))))
    least, fine, calm = (quiet(mean[..., 0] / 100, k, mean[..., 0]) * 100 for k in (0.5, 1, 2))
    # Grain is coarser in the hues, so they are cleaned at half size.
    less = cv2.resize(mean, None, fx=0.5, fy=0.5, interpolation=cv2.INTER_AREA)
    hue = [quiet(less[..., i] / 100, 1.3, less[..., 0], 4, 48) * 100 for i in (1, 2)]
    hue = [soft(cv2.resize(h, calm.shape[::-1], interpolation=cv2.INTER_CUBIC), 1.5) for h in hue]
    wall = np.float32(beyond(np.dstack([mean[..., 0], least, fine, calm, *hue]), seen))
    first, least, fine, calm, hue = wall[..., 0], wall[..., 1], wall[..., 2], wall[..., 3], wall[..., 4:]
    part = areas(calm, hue)
    near = np.dstack([guided(fine / 100, hue[..., i], 9, 4e-4) for i in (0, 1)])
    hue = settle(hue, fine, seen)
    bare = (calm > 84) & (calm < 90) & (seen > 0)
    white = np.float32([np.median(hue[bare][:, i]) for i in (0, 1)])
    hue = 0.82 * hue + 0.18 * near
    # A little of what was taken out goes back, so the paint keeps its surface.
    light = 0.5 * least + 0.5 * fine + 0.18 * soft(first - least, 0.8)
    for x, y in specks:
        spot = np.zeros(light.shape, np.uint8)
        cv2.circle(spot, (x, y), 7, 1, -1)
        light = cv2.inpaint(np.float32(light), spot, 5, cv2.INPAINT_TELEA)
    light, hue = even(np.float32(light), hue, calm, part, seen, white)
    light = light + haze * (np.interp(light, plate, fresh) - light)
    hue = blues((hue - white) * colour + np.float32([0.4, 3.6]), part)
    out = lime(np.dstack([light, hue]))
    path = root / 'public/paintings/adler.webp'
    cv2.imwrite(str(path), np.uint8(out * 255 + 0.5)[..., ::-1], [cv2.IMWRITE_WEBP_QUALITY, 90])
    print(path.relative_to(root), path.stat().st_size // 1000, 'KB')
