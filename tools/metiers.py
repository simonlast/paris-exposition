"""Copy the nine paintings of the Cour des Métiers from their photographs.

Nothing is drawn or generated. Léon made up to three plates of a panel from
straight in front, and many of the whole court. Each plate is laid flat on the
canvas, evened out against the patterned border that runs round every panel,
and averaged with the others. research/paintings.md has the tests.

python3 tools/metiers.py PLATES [name ...]    PLATES holds the 2000 px scans
"""
import json
import sys
from pathlib import Path

import cv2
import numpy as np

from marks import shared
from paintings import contrast, guided, linear, screen, soft
from restore import lab as to_lab
from sgraffiti import along_the_pen

wide, high = 2048, 1060
edge = 58  # width of the patterned border
# The outer corners of the border, clockwise from the upper left, in the plate
# that all others are matched to.
panels = json.loads((Path(__file__).parent / 'metiers.json').read_text())
# Side by side the later cleaning gained nothing on these, so they stay as this
# tool drew them in commit 348c5632. Theatre lost texture in its dark parts.
settled = 'transports', 'enseignement', 'mobilier', 'rue', 'theatre'
flat = np.float32([[0, 0], [wide, 0], [wide, high], [0, high]])
sift = cv2.SIFT_create(14000, contrastThreshold=0.012)
yy, xx = np.mgrid[:high, :wide].astype(np.float32)


def features(a, mask=None):
    g = cv2.cvtColor(a, cv2.COLOR_BGR2GRAY)
    g = cv2.createCLAHE(3, (12, 12)).apply(cv2.GaussianBlur(g, (0, 0), 1.5))
    return sift.detectAndCompute(g, mask)


def sources(h, dx=0, dy=0):
    x, y = xx + dx, yy + dy
    d = h[2, 0] * x + h[2, 1] * y + h[2, 2]
    return [((r[0] * x + r[1] * y + r[2]) / d).astype(np.float32) for r in h[:2]]


def lay(folder, spec):
    """Every plate on the canvas, with its cover and its resolution there."""
    def covers(name, seen):
        for shape in spec.get('hidden', {}).get(name, []):
            cv2.fillPoly(seen, [np.int32(np.array(shape) * [wide, high])], 0)
        return seen

    out = {}
    corners = spec['corners']
    base = next(iter(corners))
    first, finest = None, 0
    for name in [base, *[n for n in spec['plates'] if n != base]]:
        a = cv2.imread(str(folder / (name + '.jpg')))
        for x0, y0, x1, y1, thick in spec.get('scratch', {}).get(name, []):
            # Follow the scratch, a bright line that wanders by a few pixels.
            g = cv2.cvtColor(a, cv2.COLOR_BGR2GRAY).astype(np.float32)[y0 - 14:y0 + 15]
            g = cv2.blur(g - cv2.blur(g, (1, 29)), (61, 1))
            row = cv2.GaussianBlur(np.float32(np.argmax(g, axis=0))[None], (0, 0), 25)[0] + y0 - 14
            hole = np.zeros(a.shape[:2], np.uint8)
            for x in range(x0, min(x1, a.shape[1])):
                hole[int(round(row[x])) - thick // 2:int(round(row[x])) + thick // 2 + 1, x] = 1
            a = cv2.inpaint(a, hole, 3, cv2.INPAINT_TELEA)
        if name in corners:
            h = cv2.getPerspectiveTransform(flat, np.float32(corners[name]))
        else:
            # A steep view is first turned to face us, from rough corners.
            rough = spec.get('rough', {}).get(name)
            turn = cv2.getPerspectiveTransform(flat, np.float32(rough)) if rough else np.eye(3)
            key, found = features(cv2.remap(a, *sources(turn), cv2.INTER_AREA) if rough else a)
            pairs = cv2.BFMatcher().knnMatch(known[1], found, k=2)
            pairs = [m for m, n in pairs if m.distance < 0.82 * n.distance]
            p = np.float32([known[0][m.queryIdx].pt for m in pairs])
            q = np.float32([key[m.trainIdx].pt for m in pairs])
            h, good = cv2.findHomography(p, q, cv2.USAC_MAGSAC, 2.5, maxIters=20000, confidence=0.9999)
            h = turn @ h
            count = int(good.sum())
            print('  ', name, len(pairs), count)
            if count < 25:
                continue
        u, v = sources(h)
        fine = np.sqrt(np.abs(np.gradient(u, axis=1) * np.gradient(v, axis=0)
                              - np.gradient(u, axis=0) * np.gradient(v, axis=1)))
        guide = contrast(cv2.remap(a, u, v, cv2.INTER_LINEAR))
        x0, y0, x1, y1 = spec.get('glass', {}).get(name, [68, 58, 1930, 1424])
        on = lambda u, v: ((u > x0) & (v > y0) & (u < x1) & (v < y1)).astype(np.float32)
        if first is None:
            first = guide.astype(np.float32)
            # Match the other plates to the flattened painting.
            known = features(cv2.remap(a, u, v, cv2.INTER_LANCZOS4))
            finest = fine
            clear = covers(name, on(u, v))
        else:
            # Glass, lens and canvas bend a little. Follow only the slow part.
            solver = cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM)
            solver.setFinestScale(1)
            solver.setPatchSize(16)
            flow = np.clip(solver.calc(np.uint8(first), guide, None), -14, 14)
            slow = np.dstack([soft(flow[..., i], 40) for i in (0, 1)])
            trust = np.exp(-((np.abs(flow - slow).sum(2) / 3) ** 2)) * covers(name, on(u, v)) * clear + 1e-5
            u, v = sources(h, *(soft(flow[..., i] * trust, 26) / soft(trust, 26) for i in (0, 1)))
            sharper = on(u, v) * (fine > 1.3 * finest)
            if sharper.mean() > 0.15:
                # A closer plate leads from here on, wherever it reaches.
                closer = cv2.remap(a, u, v, cv2.INTER_LANCZOS4)
                more = features(closer, cv2.erode(np.uint8(sharper), np.ones((31, 31))))
                known = (*known[0], *more[0]), np.vstack([known[1], more[1]])
                blend = soft(cv2.erode(sharper, np.ones((31, 31))), 8)
                again = contrast(closer).astype(np.float32)
                first = first * (1 - blend) + again * blend
                clear = np.maximum(clear, blend)
                finest = np.where(sharper > 0, fine, finest)
        seen = covers(name, on(u, v))
        picture = linear(np.clip(cv2.remap(a, u, v, cv2.INTER_LANCZOS4, borderMode=cv2.BORDER_REPLICATE) / 255.0, 0, 1)[..., ::-1])
        middle = float(np.median(fine))
        if middle < 0.4:
            # Enlarged grain is only noise. Keep it out of the average.
            grey = picture.mean(2, keepdims=True)
            picture = soft(grey[..., 0], 0.3 / middle)[..., None] + soft(picture - grey, 1.4 / middle)
        out[name] = dict(picture=picture, seen=seen, fine=np.clip(fine, 0, 1.2).astype(np.float32))
    return out


ring = np.ones((high, wide), np.float32)
ring[edge:-edge, edge:-edge] = 0
ring[-edge:, int(wide * 0.36):int(wide * 0.64)] = 0  # the title is painted there


def even(p, seen):
    """Divide out the light, read from the border where the paint is known."""
    r = ring * cv2.erode(seen, np.ones((9, 9)))
    small = (wide // 8, high // 8)
    k = cv2.resize(r, small, interpolation=cv2.INTER_AREA)
    light = []
    for c in range(3):
        s = cv2.resize(p[..., c] * r, small, interpolation=cv2.INTER_AREA)
        # Spread inward from wide to narrow, like a soap film on the frame.
        film = np.full_like(s, s.sum() / k.sum())
        for size in (60, 30, 15):
            w = soft(k, size)
            film += np.float32(soft(s - film * k, size) / (w + 0.02))
        light.append(cv2.resize(film, (wide, high), interpolation=cv2.INTER_CUBIC))
    return p / np.maximum(np.dstack(light), 0.02)


def develop(folder, name, spec):
    laid = lay(folder, spec)
    colour = {}
    for n, d in laid.items():
        colour[n] = even(d['picture'], d['seen'])
    # Bring every plate to the first in contrast and colour, where both see it.
    base = next(iter(colour))
    weights = {n: float(spec['plates'].get(n, 1)) for n in colour}
    def small(q):
        return cv2.resize(q, None, fx=1 / 8, fy=1 / 8, interpolation=cv2.INTER_AREA)

    def match(q, seen, goal, known):
        a, b = small(q).reshape(-1, 3), small(goal).reshape(-1, 3)
        k = small(seen * known).ravel() > 0.99
        x, y, w = np.c_[a[k], np.ones(k.sum())], b[k], np.ones(k.sum())
        tie = 0.01 * len(x)
        for _ in range(8):
            v = x * w[:, None]
            m = np.linalg.solve(v.T @ x + tie * np.eye(4), v.T @ y + tie * np.eye(4)[:, :3])
            w = np.exp(-((np.abs(x @ m - y).sum(1) / 0.5) ** 2))
        return np.float32(q @ m[:3] + m[3])

    # A plate fades out toward its edge, so that no join shows.
    for d in laid.values():
        d['edge'] = np.float32(np.clip(cv2.distanceTransform(
            np.pad(np.uint8(d['seen']), 1, mode='edge'), cv2.DIST_L2, 5)[1:-1, 1:-1] / 110, 0, 1)) ** 2
    for n in colour:
        if n != base:
            colour[n] = match(colour[n], laid[n]['seen'], colour[base], laid[base]['seen'])
    # Matching washes colour out a little, and so does haze that one plate has
    # and another has not. Keep the strength that the clearer plates agree on.
    def strength(q, seen):
        k = small(cv2.erode(seen, np.ones((41, 41)))) > 0.99
        v = small(np.stack([soft(q[..., c], 6) for c in range(3)], 2))[k]
        grey = v.mean(1)
        return (v - grey[:, None]).std() / grey.std()

    strong = np.percentile([strength(colour[n], laid[n]['seen']) for n in colour], 70)
    mean = None
    for turn in range(5):
        weight = {}
        for n in colour:
            w = laid[n]['edge'] * laid[n]['fine'] ** 4 * weights[n]
            if mean is not None:
                away = np.abs(soft(colour[n], 2.5) - soft(mean, 2.5)).sum(2)
                w = w * np.exp(-((away / 0.55) ** 2))
            weight[n] = soft(w, 2) * laid[n]['seen'] + 1e-6 * laid[n]['seen'] + 1e-12
        total = sum(weight.values())
        mean = sum(colour[n] * weight[n][..., None] for n in colour) / total[..., None]
        if turn < 4:
            for n in colour:
                colour[n] = match(colour[n], laid[n]['seen'], mean, np.ones_like(ring))
                d = soft(mean, 5) - soft(colour[n], 5)
                w = laid[n]['seen'] * np.exp(-((np.abs(d).sum(2) / 0.6) ** 2)) + 1e-5
                colour[n] = colour[n] + np.dstack([soft(d[..., i] * w, 70) / soft(w, 70) for i in range(3)])
    gain = float(np.clip(strong / strength(np.float32(mean), np.ones_like(ring)), 1, 1.25))
    print('  colour', round(gain, 2))
    grey = mean.mean(2, keepdims=True)
    return np.float32(grey + (mean - grey) * gain), laid, colour


def border(a, sides):
    """Where no plate shows the frame well, set in the same side of a panel
    photographed straight on, in this panel's own border colour."""
    donor = cv2.imread(str(out / 'sports.webp'))[..., ::-1] / np.float32(255)
    own = np.median(a[8:edge - 8, wide // 4:-wide // 4].reshape(-1, 3), 0)
    theirs = np.median(donor[8:edge - 8, wide // 4:-wide // 4].reshape(-1, 3), 0)

    def ramp(n):
        return np.clip((edge + 3 - np.arange(n, dtype=np.float32)) / 6, 0, 1)

    masks = {'left': ramp(wide)[None], 'right': ramp(wide)[None, ::-1], 'top': ramp(high)[:, None],
             'bottom': ramp(high)[::-1, None] * ring}  # the title stays
    m = np.max([np.broadcast_to(masks[side], (high, wide)) for side in sides], axis=0)[..., None]
    return np.float32(a * (1 - m) + np.clip(donor * own / theirs, 0, 1) * m)


def grade(a):
    """Take off the veil of the plate and set its lightest paint near white.
    Returns the function, so that every plate can have the same."""
    s = soft(a, 3)[edge:-edge, edge:-edge].reshape(-1, 3)
    lum = s @ np.float32([0.2126, 0.7152, 0.0722])
    black = s[lum <= np.sort(lum)[int(len(lum) * 0.004)]].mean(0)
    white = s[lum >= np.sort(lum)[int(len(lum) * 0.99)]].mean(0)

    def apply(p):
        # Shadow paint is never quite black. The whites match the plaster below.
        q = (p - black) / (white - black) * (np.float32([0.8, 0.785, 0.745]) - 0.022) + 0.022
        return screen(np.maximum(q, 0.004))

    return apply


def distant(mean, plates, fine):
    """A panel seen only from across the court. Keep what several plates share,
    then draw the lines crisp again."""
    lab = to_lab(mean)
    seen = {n: (to_lab(a)[..., 0], cv2.erode(m, np.ones((9, 9)))) for n, (a, m) in plates.items()}
    light = 0.75 * shared(lab[..., 0], seen, (0,) * 6) + 0.25 * lab[..., 0]
    hue = [lab[..., 1], lab[..., 2]]
    for r, e in ((14, 8e-4), (8, 4e-4)):
        hue = [guided(soft(light, 1.2) / 100, h, r, e) for h in hue]
    light = light + 0.9 * (soft(light, 0.6) - soft(light, float(np.clip(0.65 / fine, 0.6, 3.4))))
    pen = along_the_pen(light / 100, 8, 1.6, 4.2, 0.2)
    light = 0.2 * light + 80 * pen
    light = light + 0.5 * (light - soft(light, 3))
    return np.clip(cv2.cvtColor(np.float32(np.dstack([light, *hue])), cv2.COLOR_LAB2RGB), 0, 1)


def fresh(a):
    """Undo the haze of the plate and the thin colour of its dyes. How far is
    an estimate, set by eye against the freshest plates."""
    lab = cv2.cvtColor(np.float32(a), cv2.COLOR_RGB2LAB)
    light = lab[..., 0] / 100
    light = light - 0.09 * np.sin(np.clip(light / 0.9, 0, 1) * np.pi) * (1 - 0.55 * light)
    light = light + 0.18 * (light - soft(light, 24))
    # Darker shadows must not swallow brushwork, so its contrast never falls.
    was, now = (v - soft(v, 3) for v in (lab[..., 0] / 100, light))
    lift = np.sqrt((soft(was * was, 14) + 1e-9) / (soft(now * now, 14) + 1e-9))
    light = light + now * np.clip(1.06 * lift - 1, 0, 0.6)
    strength = np.hypot(lab[..., 1], lab[..., 2])
    more = 1 + 0.42 * np.clip(strength / 9, 0, 1) / (1 + strength / 70)
    lab[..., 0] = np.clip(light, 0, 0.97) * 100
    lab[..., 1:] *= more[..., None]
    return np.clip(cv2.cvtColor(lab, cv2.COLOR_LAB2RGB), 0, 1)


def finish(a, noise, fine):
    # Distant plates are blurred by enlargement. Give back what several of
    # them together have recorded.
    reach = float(np.clip(0.5 / fine, 0.5, 2.6))
    if reach > 1:
        a = a + 0.9 * (soft(a, 0.5) - soft(a, reach))
    lab = cv2.cvtColor(np.clip(a, 0, 1).astype(np.float32), cv2.COLOR_RGB2LAB)
    # Spots in the emulsion: small and much darker than their surroundings.
    tone = np.uint8(np.clip(lab[..., 0] * 2.55, 0, 255))
    l16 = cv2.fastNlMeansDenoising(tone, None, noise, 5, 17).astype(np.float32) / 2.55
    l = 0.75 * l16 + 0.25 * lab[..., 0]
    for c in (1, 2):
        lab[..., c] = guided(l16 / 100, soft(lab[..., c], 1.2), 9, 6e-4)
    lab[..., 0] = l + 0.55 * (l - soft(l, 1.6))
    return np.clip(cv2.cvtColor(lab, cv2.COLOR_LAB2RGB), 0, 1)


if __name__ == '__main__':
    folder = Path(sys.argv[1])
    out = Path(__file__).resolve().parent.parent / 'public/paintings'
    for name in sys.argv[2:] or [n for n in panels if n not in settled]:
        print(name, flush=True)
        spec = panels[name]
        mean, laid, colour = develop(folder, name, spec)
        best = np.median(np.max([d['fine'] * d['seen'] for d in laid.values()], axis=0))
        tone = grade(mean)
        if best < 0.4:
            a = distant(tone(mean), {n: (tone(colour[n]), laid[n]['seen']) for n in laid}, best)
        else:
            a = finish(tone(mean), spec.get('noise', 5), best)
        if 'spots' in spec:
            holes = np.zeros((high, wide), np.uint8)
            for x, y, r in spec['spots']:
                cv2.circle(holes, (x, y), r, 1, -1)
            a = cv2.inpaint(np.uint8(a * 255 + 0.5), holes, 4, cv2.INPAINT_TELEA) / np.float32(255)
        a = fresh(a)
        sides = ['left', 'right', 'top', 'bottom'] if best < 0.4 else spec.get('border', [])
        if sides:
            a = border(a, sides)
        cv2.imwrite(str(out / (name + '.webp')), np.uint8(a[..., ::-1] * 255 + 0.5), [cv2.IMWRITE_WEBP_QUALITY, 86])
