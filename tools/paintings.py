"""Copy a painting out of several period photographs.

Nothing here is drawn or generated. Every plate is laid flat on the wall at
true size, matched to the others in light and colour, and averaged. The
photographs share the painting but not their grain, so the grain falls away
and the brushwork stays. research/paintings.md has the tests behind each step.

python3 tools/paintings.py            write public/paintings/adler.webp
python3 tools/paintings.py --single   the same from one plate, for comparison
"""
import json
import sys
from pathlib import Path

import cv2
import numpy as np

root = Path(__file__).resolve().parent.parent
scans = root / 'public/photos/full'
scale = 160  # pixels per metre

# "Le Poète", fresco by Jean Adler. The gable was fitted in longGallery.ts.
half, foot, side, peak, margin = 7.78, 4.87, 8.81, 11.06, 0.35
left, top = -half - margin, peak + margin
wide, high = int(2 * (half + margin) * scale), int((peak - foot + 2 * margin) * scale)
# Weight of each plate, beyond its own resolution on the wall.
plates = {'A47175S': 1.0, 'A47176S': 0.7, 'A46154': 1.2, 'A45415': 0.8}
# Scan pixels to wall pixels, from matched features and RANSAC.
flat = json.loads((root / 'tools/paintings.json').read_text())
# Paint read from A45415 and A46154, taking the bare cloud plaster as neutral.
# Wall position in metres, then linear colour.
paint = {
    'sky': [(-2.93, 9.38, (0.47, 0.54, 0.77)), (-1.63, 7.92, (0.47, 0.54, 0.77)), (1.46, 8.73, (0.47, 0.54, 0.76))],
    'madder': [(-4.26, 6.33, (0.44, 0.27, 0.215)), (-4.55, 7.43, (0.44, 0.27, 0.215))],
    'flesh': [(-3.78, 6.78, (0.9, 0.785, 0.68)), (-5.41, 6.86, (0.88, 0.77, 0.665)),
              (-1.71, 9.26, (0.7, 0.58, 0.455)), (0.16, 9.38, (0.7, 0.6, 0.48))],
    'white': [(-4.55, 8.89, (1, 0.97, 0.9)), (-6.3, 6.62, (1.04, 1.03, 0.99)), (4.87, 7.83, (1.04, 1.03, 0.99))],
    'border': [(-5.69, 4.97, (0.6, 0.6, 0.6)), (-3.58, 4.99, (0.6, 0.6, 0.6))],
    'cloth': [(-0.53, 9.3, (0.66, 0.67, 0.71)), (3.98, 7.35, (0.64, 0.55, 0.44))],
}
albedo = 0.8  # of the brightest cloud


def soft(a, s):
    return cv2.GaussianBlur(a, (0, 0), s)


def linear(a):
    return np.where(a <= 0.04045, a / 12.92, ((a + 0.055) / 1.055) ** 2.4).astype(np.float32)


def screen(a):
    return np.where(a <= 0.0031308, a * 12.92, 1.055 * np.maximum(a, 1e-6) ** (1 / 2.4) - 0.055).astype(np.float32)


def px(x, y):
    return int((x - left) * scale), int((top - y) * scale)


def region(*points):
    a = np.zeros((high, wide), np.uint8)
    cv2.fillPoly(a, [np.array([px(*p) for p in points], np.int32)], 1)
    return a > 0


def contrast(a):
    """Even out light and grain so that only the drawing guides the matching."""
    g = soft(cv2.cvtColor(np.float32(a), cv2.COLOR_BGR2GRAY), 1.8)
    mean = soft(g, 25)
    return np.uint8(np.clip(128 + 45 * (g - mean) / (np.sqrt(soft((g - mean) ** 2, 25)) + 3), 0, 255))


gable = region((-half, side), (0, peak), (half, side), (half, foot), (-half, foot))
door = region((-2.16, 7), (2.26, 7), (2.26, 6.6), (2.86, 6.57), (2.86, 6.2), (2.26, 6), (2.26, 4.5),
              (-2.12, 4.5), (-2.12, 6), (-2.7, 6.2), (-2.7, 6.57), (-2.16, 6.6))
work = gable & ~door
inside = cv2.erode(np.uint8(work), np.ones((7, 7))).astype(np.float32)


def hidden(name):
    """Whatever stands in front of the wall in one plate."""
    if name == 'A45415':  # the hall, and the two bronze columns
        return (region((-1, 4.4), (9, 4.4), (9, 12), (-1, 12))
                | region((-7.99, 4.4), (-7.99, 6.6), (-7.4, 6.7), (-7.4, 4.4))
                | region((-5.55, 4.4), (-5.55, 7), (-5.7, 9), (-4.75, 9.1), (-4.7, 4.4)))
    if name == 'A46154':  # the canopy and its shadow, and the edge of the plate
        return (region((-3.1, 6.75), (-2.3, 7.25), (2.3, 7.25), (3.9, 6.85), (3.9, 6), (2.9, 4.9), (2.9, 4.4),
                       (-2.9, 4.4), (-3.1, 6)) | region((-9, 4), (-9, 12), (-7.5, 12), (-7.5, 4)))
    return region((5.9, 4.4), (5.9, 4.95), (6.3, 5.2), (6.9, 5.2), (7.4, 4.95), (7.4, 4.4))  # gate globe


def unfold():
    """Every plate laid on the wall, with what it can see and how finely."""
    xx, yy = np.meshgrid(np.arange(wide, dtype=np.float32), np.arange(high, dtype=np.float32))
    guide, out = None, {}
    for name in plates:
        a = cv2.imread(str(scans / (name + '.jpg')))
        h = np.linalg.inv(np.array(flat[name]))

        def source(x, y):
            d = h[2, 0] * x + h[2, 1] * y + h[2, 2]
            return tuple(((r[0] * x + r[1] * y + r[2]) / d).astype(np.float32) for r in h[:2])

        u, v = source(xx, yy)
        seen = ((u > 45) & (v > 45) & (u < a.shape[1] - 45) & (v < a.shape[0] - 45)).astype(np.float32)
        first = contrast(cv2.remap(a, u, v, cv2.INTER_LINEAR))
        if guide is None:
            guide = first
        else:
            # Lens and emulsion bend the plate a little. Follow only the slow
            # part of the flow, or it would chase the grain.
            solver = cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM)
            solver.setFinestScale(1)
            solver.setPatchSize(16)
            flow = solver.calc(guide, first, None)
            near = np.clip(flow, -14, 14)
            slow = np.dstack([soft(near[..., i], 40) for i in (0, 1)])
            trust = np.exp(-((np.abs(flow - slow).sum(2) / 3) ** 2)) * seen * gable + 1e-4
            dx, dy = (soft(near[..., i] * trust, 22) / soft(trust, 22) for i in (0, 1))
            u, v = source(xx + dx, yy + dy)
        fine = np.abs(np.gradient(u, axis=1) * np.gradient(v, axis=0) - np.gradient(u, axis=0) * np.gradient(v, axis=1))
        picture = np.clip(cv2.remap(a, u, v, cv2.INTER_LANCZOS4) / 255.0, 0, 1).astype(np.float32)[..., ::-1]
        seen = inside * cv2.erode(seen, np.ones((41, 41)))
        clear = np.where(hidden(name), 0, seen).astype(np.float32)
        out[name] = picture, clear, np.clip(fine, 0, 1.5).astype(np.float32), seen
    return out


def samples(picture, clear):
    """Average of the plate at each known paint, with the colour it should be."""
    a, b, k = [], [], []
    for kind, spots in paint.items():
        r = 6 if kind == 'madder' else 9
        for x, y, colour in spots:
            i, j = px(x, y)
            s = slice(j - r, j + r + 1), slice(i - r, i + r + 1)
            if clear[s].min() < 0.5:
                continue
            a.append(picture[s].reshape(-1, 3).mean(0))
            b.append(screen(np.array(colour) * albedo))
            k.append(1.5 if kind in ('madder', 'sky') else 1)
    return np.array(a), np.array(b), np.array(k)[:, None]


def develop(picture, clear):
    """One colour matrix per plate undoes its cast, haze and faded dyes."""
    a, b, k = samples(picture, clear)
    ma, mb = (a * k).sum(0) / k.sum(), (b * k).sum(0) / k.sum()
    p, q = (a - ma) * k, (b - mb) * k
    square = np.trace(p.T @ p)
    gain = np.trace(p.T @ q) / square
    m = np.linalg.solve(p.T @ p + 0.02 * square * np.eye(3), p.T @ q + 0.026 * square * gain * np.eye(3))
    return ((picture - ma.astype(np.float32)) @ m.astype(np.float32) + mb.astype(np.float32)).astype(np.float32)


def combine(seen):
    colour = {n: develop(p, clear) for n, (p, clear, _, _) in seen.items()}
    mean = None
    for turn in range(6):
        weight = {}
        for n, (_, clear, fine, whole) in seen.items():
            w = clear * fine * plates[n]
            if mean is not None:
                # A scratch or a shadow in one plate disagrees with the rest.
                w = w * np.exp(-((np.abs(soft(colour[n], 2.5) - soft(mean, 2.5)).sum(2) / 0.22) ** 2))
            weight[n] = soft(w, 2) * (clear > 0) + 1e-5 * clear + 1e-9 * whole
        total = sum(weight.values()) + 1e-12
        mean = (sum(colour[n] * weight[n][..., None] for n in seen) / total[..., None]).astype(np.float32)
        if turn == 5:
            return mean
        # Remove slow differences in daylight between the plates.
        for n in seen:
            d = soft(mean, 4) - soft(colour[n], 4)
            w = seen[n][1] * np.exp(-((np.abs(d).sum(2) / 0.3) ** 2)) + 1e-5
            colour[n] = colour[n] + np.dstack([soft(d[..., i] * w, 60) / soft(w, 60) for i in range(3)])


def guided(g, a, r, e):
    def box(q):
        return cv2.blur(q, (2 * r + 1, 2 * r + 1))

    mg, ma = box(g), box(a)
    k = (box(g * a) - mg * ma) / (box(g * g) - mg * mg + e)
    return box(k) * g + box(ma - k * mg)


def finish(a, noise=2.6, keep=0.42):
    lab = cv2.cvtColor(np.clip(a, 0, 1), cv2.COLOR_RGB2LAB)
    # Continue the paint past its edges, so no filter drags the door in.
    core = cv2.erode(np.float32(work), np.ones((17, 17)))
    for c in range(3):
        close, far = (soft(lab[..., c] * core, s) / np.maximum(soft(core, s), 1e-4) for s in (7, 60))
        lab[..., c] = np.where(core > 0, lab[..., c], np.where(soft(core, 7) < 0.02, far, close))
    # Spots in the emulsion: small and much darker than their surroundings.
    tone = np.uint8(np.clip(lab[..., 0] * 2.55, 0, 255))
    around = cv2.morphologyEx(tone, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (21, 21)))
    count, label, box, _ = cv2.connectedComponentsWithStats(np.uint8(around.astype(int) - tone > 62))
    spots = np.zeros_like(tone)
    for i in range(1, count):
        if 6 < box[i, 4] < 500 and max(box[i, 2:4]) < 34:
            spots[label == i] = 1
    spots = cv2.dilate(spots, np.ones((9, 9)))
    spots[region((-7.2, 5.95), (-6.75, 5.95), (-6.75, 6.4), (-7.2, 6.4)) & (lab[..., 0] < 62)] = 1
    spots = cv2.dilate(spots, np.ones((5, 5)))
    rgb = np.uint8(np.clip(cv2.cvtColor(lab, cv2.COLOR_LAB2RGB) * 255, 0, 255))
    mended = cv2.cvtColor(cv2.inpaint(rgb, spots, 5, cv2.INPAINT_TELEA) / np.float32(255), cv2.COLOR_RGB2LAB)
    lab = np.where(spots[..., None] > 0, mended, lab)
    # Part of the remaining grain stays, since a perfectly clean copy looks
    # like gouache on card. The colour grain goes, held to the drawn edges.
    tone = np.uint16(np.clip(lab[..., 0] / 100, 0, 1) * 65535)
    clean = cv2.fastNlMeansDenoising(tone, [noise * 655.35], None, 9, 27, cv2.NORM_L1) / np.float32(65535) * 100
    light = (1 - keep) * clean + keep * lab[..., 0]
    hue = [guided(soft(light, 0.8) / 100, lab[..., c], 11, 3e-4) for c in (1, 2)]
    light = light + 0.55 * (light - soft(light, 1.6))
    lab = np.dstack([light, *hue]).astype(np.float32)
    out = cv2.cvtColor(lab, cv2.COLOR_LAB2RGB)
    # The matrix leaves flesh and madder pale. Move each colour by the error
    # measured at the nearest known paints.
    a, b, _ = samples(out, inside)
    has = cv2.cvtColor(np.float32(a)[None], cv2.COLOR_RGB2LAB)[0]
    error = cv2.cvtColor(np.float32(b)[None], cv2.COLOR_RGB2LAB)[0] - has
    base = np.dstack([soft(lab[..., c], 3) for c in range(3)])
    near = np.stack([np.exp(-((base - h) ** 2).sum(2) / (2 * 9**2)) for h in has], 2)
    shift = near @ error / (near.sum(2, keepdims=True) + 0.15)
    return np.clip(cv2.cvtColor((lab + 0.85 * shift).astype(np.float32), cv2.COLOR_LAB2RGB), 0, 1)


def trim(a):
    i, j = px(-half, peak)
    return a[j : j + round((peak - foot) * scale), i : i + round(2 * half * scale)]


if __name__ == '__main__':
    seen = unfold()
    if '--single' in sys.argv:
        name = 'A47175S'
        a, path = finish(develop(*seen[name][:2]), 5.5, 0.2), root / '.test/adler-single.png'
    else:
        a, path = finish(combine(seen)), root / 'public/paintings/adler.webp'
    path.parent.mkdir(exist_ok=True)
    cv2.imwrite(str(path), np.uint8(trim(a) * 255 + 0.5)[..., ::-1], [cv2.IMWRITE_WEBP_QUALITY, 93])
    print(path.relative_to(root), path.stat().st_size // 1000, 'KB')
