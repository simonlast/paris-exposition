"""Carve the panels of French West Africa from the plates A45405 (west front)
and A45442S, A45443S and A45444S (east front), 2000 px scans.

The carvings are cut-out figures on a sunk ground, with incised lines. Each
panel is laid flat by its own four corners; on the east front the three plates
are laid over one another and averaged, which takes out the grain. The outlines
are traced on that picture in africa_trace.py and cut here with a clean edge.
The plate's own light and shade is then laid lightly over the faces.

python3 tools/africa.py PLATES OUT [name ...]   OUT/<name>.npz and a check sheet
python3 tools/sculpture/panel.py OUT/<name>.npz public/sculpture/africa-<name> ...

Needs opencv.
"""
import sys
from pathlib import Path

import cv2
import numpy as np

from africa_trace import panels

fine = 4  # points per centimetre
# How far the plate's own modelling moves the surface, in metres, and the largest
# part it may model, in centimetres. In the flat light of A45405 hollows are dark.
model = {'fruit': (0.075, 11), 'mask': (0.05, 8), 'rose': (0.02, 8), 'serpent-north': (0.06, 11), 'serpent-south': (0.06, 11)}
box = lambda x, y, w, h, fall: [(x, y), (x + w, y + fall), (x + w, y + h + fall), (x, y + h)]
# Corners in each plate, from the top left clockwise.
plates = {
    'whale': [('A45405', [(1113, 1093), (1205, 1094), (1205, 1181), (1113, 1181)])],
    'elephant': [('A45405', [(1608, 1101), (1683, 1101), (1683, 1179), (1608, 1179)])],
    'serpent-north': [('A45405', [(1152, 819), (1206, 826), (1206, 1065), (1152, 1064)])],
    'serpent-south': [('A45405', [(1607, 858), (1650, 861), (1650, 1078), (1607, 1077)])],
    'rose': [('A45405', [(1152, 740), (1206, 746), (1206, 805), (1152, 799)])],
    'fruit': [('A45405', [(1229, 748), (1590, 783), (1590, 837), (1229, 804)])],
    'mask': [('A45405', [(661, 767), (717, 771), (717, 827), (661, 824)])],
    'hippo': [('A45405', [(630, 1096), (735, 1098), (735, 1168), (630, 1165)])],
    'lion': [('A45443S', box(577, 1042, 89, 63, 1)), ('A45442S', box(564, 1059, 102, 73, 1)), ('A45444S', box(555, 1072, 102, 73, 1))],
    'signs': [
        ('A45443S', [(658, 746), (866, 758), (866, 803), (658, 791)]),
        ('A45442S', [(660, 711), (899, 723), (899, 774), (660, 762)]),
        ('A45444S', [(650, 722), (888, 736), (888, 787), (650, 773)]),
    ],
}


def flat(folder, name, size):
    """The plates of one panel, laid flat, matched to the first and averaged."""
    first, stack = None, []
    for plate, marks in plates[name]:
        a = cv2.imread(str(folder / f'{plate}.jpg'), cv2.IMREAD_GRAYSCALE)
        to = np.float32([(0, 0), (size[0], 0), size, (0, size[1])])
        o = np.float32(cv2.warpPerspective(a, cv2.getPerspectiveTransform(np.float32(marks), to), size, flags=cv2.INTER_CUBIC))
        g = cv2.GaussianBlur(o, (0, 0), fine)
        if first is None:
            first = g
        else:
            seen = np.full(g.shape, 255, np.uint8)
            if name == 'lion':
                seen[:, : int(0.3 * size[0])] = 0  # the statue stands before it
            _, m = cv2.findTransformECC(first, g, np.eye(2, 3, dtype=np.float32), cv2.MOTION_AFFINE, (3, 300, 1e-6), seen, 5)
            o = cv2.warpAffine(o, m, size, flags=cv2.INTER_CUBIC | cv2.WARP_INVERSE_MAP, borderMode=cv2.BORDER_REPLICATE)
        o -= np.median(o)
        stack.append(o / o.std())
    a = np.median(stack, 0) if name == 'lion' else np.mean(stack, 0)
    lo, hi = np.percentile(a, [0.5, 99.5])
    return np.clip((a - lo) / (hi - lo), 0, 1)


def curve(points, closed=False):
    """A smooth line through the points, half a centimetre a step."""
    p = np.float64(points)
    if len(p) == 1:
        return p
    ends = (p[-1:], p[:2]) if closed else (2 * p[:1] - p[1:2], 2 * p[-1:] - p[-2:-1])
    q = np.vstack([ends[0], p, ends[1]])
    out = []
    for i in range(1, len(q) - 2):
        a, b, c, d = q[i - 1 : i + 3]
        # Tangents no longer than the step keep corners from looping.
        step = np.linalg.norm(c - b)
        s, e = (c - a) / 2, (d - b) / 2
        s, e = (v * min(1, step / max(np.linalg.norm(v), 1e-6)) for v in (s, e))
        t = np.linspace(0, 1, max(2, int(step * 2)), endpoint=False)[:, None]
        out.append((2 * t**3 - 3 * t**2 + 1) * b + (t**3 - 2 * t**2 + t) * s + (3 * t**2 - 2 * t**3) * c + (t**3 - t**2) * e)
    return np.vstack([*out, p[:1] if closed else p[-1:]])


def carve(wide, tall, trace):
    """Heights in centimetres over the sunk ground."""
    # Work with a margin, so that shapes run out of the panel without a rim.
    m = 6
    size = ((tall + 2 * m) * fine, (wide + 2 * m) * fine)
    y, x = np.mgrid[: size[0], : size[1]].astype(np.float32) / fine - m
    h = np.zeros(size, np.float32)
    px = lambda p: np.int32(np.round((np.float64(p) + m) * fine * 16))

    def inside(p):
        # Three times as fine, so that the edge has no steps.
        a = np.zeros((size[0] * 3, size[1] * 3), np.uint8)
        cv2.fillPoly(a, [px(p) * 3], 255, shift=4)
        d = cv2.distanceTransform(a, cv2.DIST_L2, 5) / fine / 3
        return cv2.resize(d, size[::-1], interpolation=cv2.INTER_AREA)

    def line(points):
        """Distance to a curve and the place along it, from 0 to 1."""
        p = curve(points)
        far, at = np.full(size, 1e6, np.float32), np.zeros(size, np.float32)
        for i, (u, v) in enumerate(p):
            r = 14
            c0, r0 = (int((k + m - r) * fine) for k in (u, v))
            win = np.s_[max(0, r0) : max(0, r0 + 2 * r * fine), max(0, c0) : max(0, c0 + 2 * r * fine)]
            d = np.hypot(x[win] - u, y[win] - v)
            near = d < far[win]
            far[win] = np.where(near, d, far[win])
            at[win] = np.where(near, i / max(1, len(p) - 1), at[win])
        return far, at

    dome = lambda t: np.sqrt(np.clip(1 - t**2, 0, 1))
    for kind, *a in trace:
        if kind == 'body':
            points, up, soft = a
            d = inside(curve(points, True))
            # A cut edge, then a rounded shoulder, then a slight swell.
            shoulder = min(soft * 0.45, 3)
            s = 0.5 + 0.5 * dome(1 - np.clip(d / shoulder, 0, 1))
            full = up * (0.84 * s + 0.16 * (1 - np.exp(-d / (1.2 * soft))) / 0.86)
            h = np.where(d > 0, np.maximum(full, 0), h)
        elif kind in ('ridge', 'strand'):
            points, w, up = a
            d, at = line(points)
            w = w / 2 * (np.minimum(1, 0.45 + 3.5 * np.minimum(at, 1 - at)) if kind == 'strand' else 1)
            h = np.where(d < w, np.maximum(h, up * (0.45 + 0.55 * dome(d / w))), h)
        elif kind == 'snake':
            points, (thin, thick), up = a
            d, at = line(points)
            w = (thin + (thick - thin) * np.clip(at * 1.6 - 0.25, 0, 1) * (1 - np.clip(at - 0.85, 0, 1) * 3)) / 2
            length = np.linalg.norm(np.diff(curve(points), axis=0), axis=1).sum()
            scale = 0.35 * np.abs(np.sin(np.pi * at * length / 3.2)) ** 0.5
            # A gap is cut round the body, so that it stands free.
            h = np.where((d >= w) & (d < w + 2.2), h * 0.35, h)
            h = np.where(d < w, up * (0.35 + 0.65 * dome(d / w)) - 0.35 + scale, h)
        elif kind == 'cut':
            points, w, deep = a
            d, at = line(points)
            fade = np.minimum(1, 0.4 + 5 * np.minimum(at, 1 - at)) if len(points) > 1 else 1
            h -= np.minimum(deep * fade * np.clip(1 - d / (w / 2), 0, 1) ** 0.7, np.maximum(h, 0) + 0.6)
        elif kind in ('lens', 'dent'):
            (u, v), rx, ry, up = a
            d = np.hypot((x - u) / rx, (y - v) / ry)
            h = np.where(d < 1, np.maximum(h, up * (0.6 + 0.4 * dome(d))), h) if kind == 'lens' else h - up * np.clip(1 - d**2, 0, 1)
        elif kind == 'hoop':
            (u, v), r, w, up = a
            d = np.abs(np.hypot(x - u, y - v) - r)
            h = np.where(d < w / 2, np.maximum(h, up * (0.6 + 0.4 * dome(d / (w / 2)))), h)
        elif kind == 'ring':
            [(u, v)], r, w = a
            d = np.abs(np.hypot(x - u, y - v) - r)
            h -= np.minimum(1.8 * np.clip(1 - d / (w / 2), 0, 1), np.maximum(h, 0))
        elif kind == 'spoke':
            (u, v), turn, r0, r1, w, up = a
            c, s = np.cos(np.radians(turn)), -np.sin(np.radians(turn))
            along, off = (x - u) * c + (y - v) * s, np.abs((y - v) * c - (x - u) * s)
            e = np.clip((w / 2 - off) / 1.2, 0, 1)
            h = np.where((e > 0) & (along > r0) & (along < r1), np.maximum(h, up * (0.55 + 0.45 * dome(1 - e))), h)
        elif kind == 'hexagon':
            (u, v), high, broad, w, up = a
            corner = lambda k: [(u, v - high + k * 1.1), (u + broad - k, v - high / 2 + k / 2), (u + broad - k, v + high / 2 - k / 2), (u, v + high - k * 1.1), (u - broad + k, v + high / 2 - k / 2), (u - broad + k, v - high / 2 + k / 2)]
            outer, hole = inside(corner(0)), inside(corner(w))
            gone = np.uint8(hole <= 0) * 255
            d = np.minimum(outer, cv2.distanceTransform(gone, cv2.DIST_L2, 5) / fine)
            h = np.where(d > 0, np.maximum(h, up * (0.55 + 0.45 * dome(1 - np.clip(d / 1.4, 0, 1)))), h)
        elif kind == 'wedge':
            points, w0, w1, up0, up1 = a
            d, at = line(points)
            w = (w0 + (w1 - w0) * at**1.6) / 2
            h = np.where(d < w, np.maximum(h, h + (up0 + (up1 - up0) * at - h) * dome(d / w) ** 0.8), h)
        else:
            raise ValueError(kind)
    h = cv2.GaussianBlur(np.float32(h), (0, 0), 0.18 * fine)
    return h[m * fine : -m * fine, m * fine : -m * fine]


def shaded(a):
    """Heights of the low signs, from the light alone. The averaged plates have
    little grain, and the sun stands high: a face turned up is bright and a
    face turned down is dark, so the tone summed down the wall is the height."""
    tone = np.float32(np.clip(a, 0.12, 0.92))
    pad = 12 * fine
    t = np.pad(tone - np.median(tone), pad, mode='reflect')
    v, u = np.meshgrid(*(2 * np.pi * np.fft.fftfreq(n) * fine for n in t.shape), indexing='ij')
    along = 1j * v + 0.12j * u
    # Slow swells and level streaks cannot be told from the light: leave them out.
    f = np.fft.fft2(t) * np.conj(along) / (abs(along) ** 2 + 0.03 * u**2 + 0.012)
    h = np.fft.ifft2(f).real[pad:-pad, pad:-pad]
    h -= cv2.GaussianBlur(h, (0, 0), 14 * fine)
    lo, hi = np.percentile(h, [3, 97])
    h = np.clip((h - lo) / (hi - lo), 0, 1)
    return np.float32(0.055 * (0.5 * h + 0.5 * h * h * (3 - 2 * h)))


if __name__ == '__main__':
    folder, out = Path(sys.argv[1]), Path(sys.argv[2])
    out.mkdir(exist_ok=True, parents=True)
    for name, (wide, tall, trace) in panels.items():
        if sys.argv[3:] and name not in sys.argv[3:]:
            continue
        size = (wide * fine, tall * fine)
        a = np.float32(flat(folder, name, size))
        h = carve(wide, tall, trace) / 100 if trace else shaded(a)
        blur = lambda t, s: cv2.GaussianBlur(np.float32(t), (0, 0), s * fine)
        local = blur(a, 0.6) / np.maximum(blur(a, 14), 0.08)
        if name == 'lion':
            local[:, : 62 * fine] = 1
        # The plate's own modelling over the traced shapes.
        deep, part = model.get(name, (0.024, 4))
        grain = blur(a, 0.55) - blur(a, part)
        if name == 'lion':
            grain[:, : 62 * fine] = 0
        h = h + np.clip(grain, -0.35, 0.35) * deep * np.clip(h / 0.05, 0.3, 1)
        gy, gx = np.gradient(h * 100 * fine)
        n = np.dstack([-gx, gy, np.ones_like(h)])
        n /= np.linalg.norm(n, axis=2, keepdims=True)
        tone = 1 - 0.35 * (1 - np.clip(local, 0.35, 1.1))
        np.savez(out / f'{name}.npz', h=np.float32(h), n=np.float32(n), metres=wide / 100, tone=np.float32(tone))
        # Beside the plate: the carving in light from above, with cast shade.
        shade = np.ones_like(h)
        for k in range(1, 9 * fine):
            up = np.vstack([np.repeat(h[:1], k, 0), h[:-k]])
            shade = np.minimum(shade, np.clip(1 - (up - h - k / fine / 100 * 0.9) / 0.006, 0, 1))
        side = np.clip(n @ np.array([0.1, 0.62, 0.68]), 0, 1) * (0.3 + 0.7 * shade)
        pair = [a * 255, side ** (1 / 1.8) * 255]
        cv2.imwrite(str(out / f'{name}-check.png'), np.uint8(np.clip(np.vstack(pair) if wide > 2 * tall else np.hstack(pair), 0, 255)))
        print(name, size)
