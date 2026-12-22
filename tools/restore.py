"""Bring "Le Poète" back to a clean, fresh wall.

Starts from the plates that tools/paintings.py lays flat and averages. The
grain of that average is measured where the paint is flat, and only marks that
grain can explain are taken out (BM3D, which compares each patch with others
like it). So the contours, profiles and folds stay as the painter drew them.
One curve for the whole wall takes the haze off the lightness. Areas of paint
decide only the hue and the broad stains, never a line. Nothing is added.

python3 tools/restore.py    write public/paintings/adler.webp

Needs scipy and bm3d. Takes about six minutes on four cores.
"""
import json
import os
from concurrent.futures import ProcessPoolExecutor

os.environ.setdefault('OMP_NUM_THREADS', '1')

import cv2
import numpy as np
import scipy.sparse as sparse
from scipy.sparse.linalg import splu

import paintings
from paintings import guided, peak, half, root, scale, screen, trim, work
from sgraffiti import along_the_pen

size = 4096, 1629
# A46154 is oblique and its grain is drawn out, and A45415 stands closest.
plates = {'A46154': 0.45, 'A45415': 1.3}
# Linear colour of each paint against the brightest cloud. Blue is read from
# A45415, made in June, and the rest is as in tools/paintings.py.
colours = {
    'sky': (0.43, 0.515, 0.83), 'white': (1, 0.952, 0.885), 'ground': (0.8, 0.735, 0.645),
    'flesh': (0.94, 0.795, 0.68), 'tan': (0.69, 0.54, 0.41), 'madder': (0.44, 0.25, 0.19),
    'dress': (0.42, 0.47, 0.63), 'green': (0.3, 0.32, 0.29), 'hair': (0.3, 0.22, 0.15),
}
# Lines drawn by hand through each area, in pixels of the trimmed wall at 160
# to the metre. They say which paint is where, not where it ends.
lines = json.loads((root / 'tools/adlerRegions.json').read_text())
# How far each paint moves to its hue: green to red, blue to yellow.
warm = {'flesh': (1, 1.5), 'tan': (1, 0), 'white': (0.3, 1.5), 'ground': (0, 0.5)}
share = {'sky': 0.85, 'white': 1, 'ground': 0.8, 'flesh': 1, 'tan': 0.85, 'madder': 0.95,
         'dress': 0.8, 'green': 0.8, 'hair': 0.5}
# How far stains are evened out, broad (45 px) and then smaller (14 px).
broad = {'sky': 0.85, 'white': 0.6, 'ground': 0.95}
small = {'sky': 0.6, 'ground': 0.85, 'white': 0.3, 'tan': 0.45, 'flesh': 0.4}
# Lightness of the plate and of the fresh wall.
plate = 40, 58, 63, 67, 70, 74, 78, 82, 85.5, 89, 95, 100
fresh = 22, 38, 47, 56, 62, 70.5, 78.5, 85.5, 90.3, 93.7, 96.5, 97.5
# Two holes in the wall, in pixels of the finished picture.
holes = (2637, 942), (3912, 1507)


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


def agreed(light, own, seen):
    """How far separate plates share the soft shading, 0 to 1, for two broad scales.
    Mottling left from the grain belongs to one plate and scores near 0."""
    out = []
    names = list(own)
    for a, b in (3, 8), (8, 22):
        band = {n: (soft(own[n], a) - soft(own[n], b)) for n in names}
        both = power = 0
        for i, n in enumerate(names):
            for m in names[:i]:
                w = seen[n] * seen[m]
                both = both + soft(band[n] * band[m] * w, b)
                power = power + soft((band[n] ** 2 + band[m] ** 2) / 2 * w, b)
        g = np.clip(both / (power + 0.02), 0, 1)
        out.append(np.clip((g - 0.12) / 0.4, 0, 1))
    return out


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


def settle(part, light, hue, core):
    """Hold each area to what the picture shows there, so hues end at the drawn edge."""
    f = np.dstack([light * 0.6, *(guided(light / 100, hue[..., i], 4, 4e-5) * 1.6 for i in (0, 1))])
    out = []
    for k in range(part.shape[2]):
        w = part[..., k]
        sure = np.float32(w * (w > 0.8) * core)
        near = np.maximum(soft(sure, 70), 1e-3)
        mean = (f * sure[..., None]).sum((0, 1)) / sure.sum()
        here = np.dstack([soft(f[..., j] * sure, 70) / near for j in range(3)])
        t = np.clip(near / 0.03, 0, 1)[..., None]
        far = ((f - here * t - mean * (1 - t)) ** 2 / np.float32([12, 6, 6])).sum(-1)
        out.append((w ** 0.35 + 1e-4) * np.exp(-np.minimum(far / 2, 20)) * np.clip(soft(w, 5) * 8, 1e-6, 1))
    out = np.stack(out, 2)
    out = np.where(out.max(2, keepdims=True) > 1e-5, out, part)
    out /= out.sum(2, keepdims=True)
    out = np.stack([guided(light / 100, cv2.medianBlur(np.float32(out[..., k]), 5), 3, 5e-5)
                    for k in range(out.shape[2])], 2)
    out = np.clip(out, 0, 1) ** 2
    out /= out.sum(2, keepdims=True) + 1e-6
    return np.stack([soft(np.float32(out[..., k]), 0.8) for k in range(out.shape[2])], 2)


def stains(a, part, core, reach, much):
    """How far each paint strays from its own average over a given reach."""
    out = 0
    for k, name in enumerate(lines):
        if name in much:
            w = part[..., k]
            sure = np.float32(w * (w > 0.6) * core)
            near = soft(sure, reach)
            stray = soft(a * sure, reach) / np.maximum(near, 1e-3) - (a * sure).sum() / sure.sum()
            out = out + w * stray * np.clip(near / 0.01, 0, 1) * much[name]
    return out


def freshen(light, hue, part, core):
    """Lift the haze with one curve, and give each paint its own hue."""
    clean = light - stains(light, part, core, 45, broad)
    clean = clean - stains(clean, part, core, 14, small)
    new = np.interp(clean, plate, fresh).astype(np.float32)
    names = list(lines)
    sky, tan, flesh = (part[..., names.index(n)] for n in ('sky', 'tan', 'flesh'))
    new = new + 0.3 * (new - soft(new, 2.2)) + 0.05 * (soft(new, 2.2) - soft(new, 8)) * (1 - sky)
    new = new + 5 * sky + 3.5 * tan + 1.5 * flesh
    out = [new]
    for i in (0, 1):
        c = hue[..., i]
        move = 0
        for k, name in enumerate(names):
            want = cv2.cvtColor(screen(np.float32([[colours[name]]]) * paintings.albedo), cv2.COLOR_RGB2LAB)[0, 0]
            w = part[..., k]
            sure = np.float32(w * (w > 0.6) * core)
            mean = (c * sure).sum() / sure.sum()
            move = move + w * (want[i + 1] + warm.get(name, (0, 0))[i] - mean) * share[name]
        move = move - stains(c, part, core, 45, dict.fromkeys(names, 0.75))
        near = guided(light / 100, c, 5, 4e-5)
        # Smooth the hue inside each paint and never across its edge.
        inner = 0
        for k in range(len(names)):
            w = part[..., k] ** 2
            inner = inner + part[..., k] * (soft(near * w, 11) + near * 1e-3) / (soft(w, 11) + 1e-3)
        move = np.float32(move)
        out.append(0.7 * inner + 0.3 * near + 0.6 * move + 0.4 * guided(light / 100, move, 3, 3e-5))
    return np.float32(np.dstack(out))


def frame(a):
    """The plain grey border, one even colour with its own marks kept."""
    inside = np.zeros(a.shape[:2], np.uint8)
    corners = (-7.5, 8.55), (0, 10.66), (7.5, 8.55), (7.5, 5.1), (-7.5, 5.1)
    cv2.fillPoly(inside, [np.array([(int((x + half) * scale), int((peak - y) * scale)) for x, y in corners])], 1)
    f = soft(1 - np.float32(inside), 1.2)
    broad = soft(a[..., 0] * f, 30) / np.maximum(soft(f, 30), 1e-3)
    grey = np.dstack([76 + 0.35 * (a[..., 0] - broad), np.full_like(f, 0.8), np.full_like(f, 3)])
    return a * (1 - f[..., None]) + grey * f[..., None]


def brush(a):
    """Draw the wall larger with crisp lines and a faint tooth of lime and brush."""
    for wide in 2048, 3072, 4096:
        a = cv2.resize(a, (wide, round(wide * size[1] / size[0])), interpolation=cv2.INTER_LANCZOS4)
        light = a[..., 0]
        a[..., 0] = light + 0.8 * (along_the_pen(light / 100, 3, 0.8, 2.2, 0.09) * 100 - light)
    light = a[..., 0] + 0.9 * (a[..., 0] - soft(a[..., 0], 1.5)) + 0.15 * (a[..., 0] - soft(a[..., 0], 5))
    random = np.random.default_rng(1925)

    def noise(across, up):
        n = cv2.GaussianBlur(np.float32(random.standard_normal(light.shape)), (0, 0), across, sigmaY=up)
        return n / n.std()

    tooth = 0.5 * noise(0.9, 0.9) + 0.4 * noise(1.8, 1.4) * (1 + 0.4 * noise(24, 24))
    a[..., 0] = np.clip(light + tooth, 0, 96.5)
    a = np.uint8(np.clip(cv2.cvtColor(np.float32(a), cv2.COLOR_LAB2RGB), 0, 1) * 255 + 0.5)
    spots = np.zeros(a.shape[:2], np.uint8)
    for x, y in holes:
        cv2.circle(spots, (x, y), 11, 1, -1)
    return cv2.inpaint(a, spots, 5, cv2.INPAINT_TELEA)


if __name__ == '__main__':
    paintings.plates.update(plates)
    laid = paintings.unfold()
    mean = lab(trim(np.float32(paintings.combine(laid))))
    own = {n: trim(lab(paintings.develop(p, c))[..., 0]) for n, (p, c, _, _) in laid.items()}
    seen = {n: trim(cv2.erode(np.float32(c), np.ones((9, 9)))) for n, (_, c, _, _) in laid.items()}
    own = {n: np.where(seen[n] > 0, own[n], mean[..., 0]) for n in own}
    core = cv2.erode(trim(np.float32(work)), np.ones((7, 7)))
    # Three strengths: the lightest on heads and hands, the strongest on open paint.
    least, fine, calm = (quiet(mean[..., 0] / 100, k, mean[..., 0]) * 100 for k in (0.5, 1, 2))
    drawn = np.clip((soft(np.abs(calm - soft(calm, 4)), 4) - 0.5) / 1.2, 0, 1)
    light = calm + (fine - calm) * (0.35 + 0.65 * drawn)
    busy = soft(np.float32(np.abs(calm - soft(calm, 3)) > 1.4), 7)
    light = light + np.clip((busy - 0.12) / 0.2, 0, 1) * (least - light)
    noise = mean[..., 0] - least
    # Grain is coarser in the hues, so they are cleaned at half size.
    less = cv2.resize(mean, None, fx=0.5, fy=0.5, interpolation=cv2.INTER_AREA)
    hue = [cv2.resize(quiet(less[..., i] / 100, 1.3, less[..., 0], 4, 48) * 100, light.shape[::-1], interpolation=cv2.INTER_CUBIC)
           for i in (1, 2)]
    hue = [guided(light / 100, h, 7, 2e-4) for h in hue]
    wall = np.float32(beyond(np.dstack([light, *hue]), core))
    light, hue = wall[..., 0], wall[..., 1:]
    part = areas(light, hue)
    still = np.clip(1.5 - soft(np.abs(soft(calm, 1.5) - soft(calm, 7)), 5), 0, 1)
    light = light + 0.6 * still * (guided(light / 100, light, 8, 4e-4) - light) * core
    # Keep soft shading where plates share it, and let the drawn contours be.
    a, b = agreed(light, own, seen)
    line = np.clip((np.abs(soft(light, 1.2) - soft(light, 4)) - 0.7) / 1, 0, 1)
    open_paint = (1 - cv2.dilate(np.float32(line), np.ones((5, 5)))) * core
    flat = light - (1 - a) * (soft(light, 3) - soft(light, 8)) - (1 - b) * (soft(light, 8) - soft(light, 22))
    light = np.float32(light + soft(np.float32(open_paint), 2) * (flat - light))
    part = settle(part, light, hue, core)
    # What was taken out still holds the finest touches of the brush. A little of
    # it goes back, so the paint keeps its own surface.
    light = light + 0.22 * np.clip(soft(noise, 0.7), -6, 6) * core
    # The signature is too small to clean, so it stays as the plates show it.
    x0, x1, y0, y1 = 2350, 2446, 916, 946
    as_shot = (soft(mean[..., 0], 0.9) - soft(mean[..., 0], 14) + soft(light, 14))[y0:y1, x0:x1]
    fade = np.zeros((y1 - y0, x1 - x0), np.float32)
    fade[6:-6, 6:-6] = 1
    fade = cv2.GaussianBlur(fade, (0, 0), 2.5)
    light[y0:y1, x0:x1] += fade * (as_shot - light[y0:y1, x0:x1])
    out = brush(frame(freshen(light, hue, part, core)))
    path = root / 'public/paintings/adler.webp'
    cv2.imwrite(str(path), out[..., ::-1], [cv2.IMWRITE_WEBP_QUALITY, 90])
    print(path.relative_to(root), path.stat().st_size // 1000, 'KB')
