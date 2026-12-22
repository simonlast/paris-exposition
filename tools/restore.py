"""Bring "Le Poète" back to a clean, fresh wall.

Starts from the plates that tools/paintings.py lays flat. Marks that separate
photographs share are the painter's. Marks that only one shows are grain,
stains or damage, and go. Each area of paint then takes the colour it had in
the June plate, held to the drawn edges. No figure or line is added.

python3 tools/restore.py    write public/paintings/adler.webp

Needs scipy.
"""
import json
from itertools import combinations

import cv2
import numpy as np
import scipy.sparse as sparse
from scipy.sparse.linalg import splu

import paintings
from paintings import guided, peak, half, root, scale, screen, trim, work
from sgraffiti import along_the_pen

size = 4096, 1629
# The two October plates share a day, so they say less about what is paint.
trust = {('A47175S', 'A47176S'): 1.0}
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
# How far broad stains are evened out, and how far light moves to the new paint.
even = {'sky': 0.85, 'white': 0.5, 'ground': 0.6}
reach = {'ground': 0.7, 'flesh': 0.7, 'tan': 0.7, 'madder': 0.8, 'green': 0.8, 'hair': 0.8}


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


def shared(mean, plates, faint=(0, 0, 0.35, 0.7, 1, 1)):
    """The lightness on which separate plates agree, scale by scale.

    Marks weaker than faint are weather and emulsion at the broad scales."""
    scales = 1.2, 2.4, 5, 10, 20, 40

    def split(a):
        out = []
        for s in scales:
            b = soft(a, s)
            out.append(a - b)
            a = b
        return out, a

    bands, light = split(mean)
    plates = {n: (split(np.where(m > 0, a, mean))[0], m) for n, (a, m) in plates.items()}
    pairs = [(plates[a], plates[b], trust.get((a, b), 1.5)) for a, b in combinations(plates, 2)]
    boost = 1.35, 1.3, 1.15, 1, 1, 1
    for i, s in enumerate(scales):
        r = max(4, s * 2.2)
        both = power = count = 0
        for (x, mx), (y, my), k in pairs:
            m = mx * my * k
            both = both + soft(x[i] * y[i] * m, r)
            power = power + soft((x[i] ** 2 + y[i] ** 2) / 2 * m, r)
            count = count + soft(m, r)
        g = np.clip(both / (power + 1e-3), 0, 1)
        g = 3 * g / (1 + 2 * g)  # an average of plates holds more than a pair
        if faint[i]:
            strength = np.sqrt(np.maximum(both / np.maximum(count, 1e-3), 0))
            g = g * np.clip((strength - 0.6 * faint[i]) / (0.8 * faint[i]), 0, 1)
        light = light + bands[i] * soft(np.float32(g), max(1, s * 0.7)) * boost[i]
    return light


def areas(light, hue):
    """Grow the hand-drawn lines to the edges of the paint (random walker)."""
    q = np.dstack([trim(soft(light, 1)), *(trim(soft(hue[..., i], 4)) for i in (0, 1))]).astype(np.float32)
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
    full = trim(light).shape[::-1]
    guide = trim(light) / 100
    out = np.stack([guided(guide, cv2.resize(out[..., k], full), 3, 6e-5) for k in range(len(lines))], 2)
    out = np.clip(out, 0, 1) ** 6
    return out / out.sum(2, keepdims=True), cv2.resize(q, full)


def repaint(light, part, seen):
    """Give each area its own colour and take broad stains out of it."""
    new = [0, 0, 0]
    channels = light, seen[..., 1], seen[..., 2]
    for k, name in enumerate(lines):
        m = part[..., k]
        sure = m * (m > 0.6)
        near = soft(sure, 48)
        here = np.clip(near / 0.01, 0, 1)
        want = cv2.cvtColor(screen(np.float32([[colours[name]]]) * paintings.albedo), cv2.COLOR_RGB2LAB)[0, 0]
        mean = [float((c * sure).sum() / sure.sum()) for c in channels]
        drift = [(soft(c * sure, 48) / np.maximum(near, 1e-3) - v) * here for c, v in zip(channels, mean)]
        new[0] = new[0] + m * (reach.get(name, 1) * (want[0] - mean[0]) - even.get(name, 0.25) * drift[0])
        keep = 0.25 if name in ('sky', 'white') else 0.4
        for i, limit in ((1, 2), (2, 3)):
            new[i] = new[i] + m * (want[i] + np.clip(drift[i] * keep, -limit, limit))
    figures = 1 - sum(part[..., k] for k, n in enumerate(lines) if n in ('sky', 'white', 'ground'))
    light = light + figures * (0.4 * (light - soft(light, 5)) + 0.15 * (soft(light, 5) - soft(light, 14)))
    painted = 1 - part[..., list(lines).index('sky')]
    return np.dstack([light + new[0] + 0.25 * (light - soft(light, 30)) * painted, new[1], new[2]])


def frame(a):
    """The plain grey border, one even colour with its own marks kept."""
    inside = np.zeros(a.shape[:2], np.uint8)
    corners = (-7.5, 8.55), (0, 10.66), (7.5, 8.55), (7.5, 5.1), (-7.5, 5.1)
    cv2.fillPoly(inside, [np.array([(int((x + half) * scale), int((peak - y) * scale)) for x, y in corners])], 1)
    f = soft(1 - np.float32(inside), 1.2)
    broad = soft(a[..., 0] * f, 30) / np.maximum(soft(f, 30), 1e-3)
    grey = np.dstack([76 + 0.35 * (a[..., 0] - broad), np.full_like(f, 0.8), np.full_like(f, 3)])
    return a * (1 - f[..., None]) + grey * f[..., None]


def brush(a, size=size, tooth=1):
    """Draw the wall larger with crisp lines and a faint tooth of lime and brush."""
    a = cv2.resize(np.float32(a), size, interpolation=cv2.INTER_CUBIC)
    light = a[..., 0]
    pen = light + 0.8 * (along_the_pen(light / 100, 5, 1.2, 3.2, 0.16) * 100 - light)
    pen = pen + 0.6 * (pen - soft(pen, 2.2))
    wide, high = size
    random = np.random.default_rng(1925)

    def noise(s):
        n = soft(np.float32(random.standard_normal((high, wide))), s)
        return n / n.std()

    # Fine noise drawn out along the forms, and slanted where the paint is flat.
    base = soft(light, 5)
    gx, gy = cv2.Sobel(base, cv2.CV_32F, 1, 0), cv2.Sobel(base, cv2.CV_32F, 0, 1)
    turn = 0.5 * np.arctan2(2 * (soft(gx * gy, 14) + 0.2), soft(gx * gx, 14) - soft(gy * gy, 14))
    yy, xx = np.mgrid[0:high, 0:wide].astype(np.float32)
    grain, stroke = noise(1), 0
    for d in range(-10, 11, 2):
        moved = cv2.remap(grain, np.float32(xx - np.sin(turn) * d), np.float32(yy + np.cos(turn) * d),
                          cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT)
        stroke = stroke + (1 - abs(d) / 12) * moved
    stroke /= stroke.std()
    wash = cv2.resize(noise(3)[: high // 4, : wide // 4], size, interpolation=cv2.INTER_CUBIC)
    a[..., 0] = pen + tooth * ((1 + 0.35 * noise(20)) * stroke * 0.5 + noise(1.1) * 0.45 + wash * 0.5)
    a[..., 2] += 0.3 * wash
    return np.clip(cv2.cvtColor(np.float32(a), cv2.COLOR_LAB2RGB), 0, 1)


if __name__ == '__main__':
    seen = paintings.unfold()
    core = cv2.erode(np.float32(work), np.ones((9, 9)))
    colour = {n: lab(paintings.develop(p, c)) for n, (p, c, _, _) in seen.items()}
    clear = {n: cv2.erode(np.float32(c) * core, np.ones((7, 7))) for n, (_, c, _, _) in seen.items()}
    mean = beyond(lab(paintings.combine(seen)), core)
    light = shared(mean[..., 0], {n: (colour[n][..., 0], clear[n]) for n in seen})
    # The June plate holds the hues best, wherever nothing stands before it.
    june = cv2.erode(clear['A45415'], np.ones((25, 25)))
    june = (soft(june, 8) * june * 0.6)[..., None]
    part, hue = areas(light, mean[..., 1:] * (1 - june) + colour['A45415'][..., 1:] * june)
    out = brush(frame(repaint(trim(light), part, hue)))
    path = root / 'public/paintings/adler.webp'
    cv2.imwrite(str(path), np.uint8(out * 255 + 0.5)[..., ::-1], [cv2.IMWRITE_WEBP_QUALITY, 90])
    print(path.relative_to(root), path.stat().st_size // 1000, 'KB')
