"""Trace Gants Alexandre from EALP 0 222 into tools/storefront/alexandre_trace.json.

The plate is a link only and is not in the repository. This keeps outlines, no
picture: the edge of every piece, the lines of its needlework in two inks, and
the hollows of its folds in two depths. All in pixels of the plate.
Usage: python tools/storefront/alexandre_trace.py ealp_0_222.jpg [check.jpg]
"""
import json
import sys
from pathlib import Path

import cv2
import numpy as np

from alexandre_pieces import cards_over, pieces

here = Path(__file__).resolve().parent
plate = cv2.imread(sys.argv[1], cv2.IMREAD_GRAYSCALE)
assert plate.shape == (2666, 2000)
K = 4


def rings(mask, k, least, ease=0.35, x=0, y=0):
    """Closed lines round a mask k times the plate, holes included."""
    out = []
    for c in cv2.findContours(mask, cv2.RETR_CCOMP, cv2.CHAIN_APPROX_NONE)[0]:
        if cv2.contourArea(c) < least * k * k:
            continue
        c = cv2.approxPolyDP(c, ease * k, True)[:, 0]
        if len(c) > 2:
            out.append([[round(float(a) / k + x, 1), round(float(b) / k + y, 1)] for a, b in c])
    return out


def fill(poly, box, k=1):
    x, y, w, h = box
    m = np.zeros((h * k, w * k), np.uint8)
    cv2.fillPoly(m, [np.int32((np.float32(poly) - (x, y)) * k * 16)], 255, cv2.LINE_AA, 4)
    return m


# Smooth kid shows its seams and points only, worked kid every stitch.
smooth = {'white', 'tan', 'grey kid', 'brown', 'black', 'fur'}


def trace(name, poly, tighten):
    p = np.float32(poly)
    pad = 12
    x, y = (int(v) - pad for v in p.min(0))
    w, h = (int(np.ceil(v)) + 2 * pad for v in p.max(0) - p.min(0))
    x, y = max(0, x), max(0, y)
    box = (x, y, w, h)
    cut = plate[y : y + h, x : x + w]
    rough = fill(poly, box) > 127
    if tighten:
        near = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (9, 9))
        m = np.full(rough.shape, cv2.GC_BGD, np.uint8)
        m[cv2.dilate(rough.astype(np.uint8), near) > 0] = cv2.GC_PR_BGD
        m[rough] = cv2.GC_PR_FGD
        m[cv2.erode(rough.astype(np.uint8), near) > 0] = cv2.GC_FGD
        cv2.setRNGSeed(1925)
        cv2.grabCut(cv2.cvtColor(cut, cv2.COLOR_GRAY2BGR), m, None, np.zeros((1, 65)), np.zeros((1, 65)), 3, cv2.GC_INIT_WITH_MASK)
        found = ((m == 1) | (m == 3)).astype(np.uint8) * 255
        # Keep the largest part, without pits narrower than the grain.
        n, parts, stats, _ = cv2.connectedComponentsWithStats(found)
        found = (parts == 1 + stats[1:, 4].argmax()).astype(np.uint8) * 255 if n > 1 else rough.astype(np.uint8) * 255
        share = (found[rough] > 0).mean()
        if share > 0.8:
            rough = found > 0
    m = cv2.resize(rough.astype(np.uint8) * 255, None, fx=K, fy=K, interpolation=cv2.INTER_LINEAR)
    m = (cv2.GaussianBlur(m, (0, 0), 0.9 * K) > 127).astype(np.uint8) * 255
    edge = max(cv2.findContours(m, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)[0], key=cv2.contourArea)
    m[:] = 0
    cv2.drawContours(m, [edge], -1, 255, -1)
    edge = cv2.approxPolyDP(edge, 0.3 * K, True)[:, 0]
    big = cv2.resize(cut, None, fx=K, fy=K, interpolation=cv2.INTER_CUBIC).astype(np.float32)
    inside = m > 0
    # Fill the ground outside with the piece's own tone, so its edge is no line.
    weight = cv2.GaussianBlur(inside.astype(np.float32), (0, 0), 7 * K) + 1e-4
    ground = cv2.GaussianBlur(big * inside, (0, 0), 7 * K) / weight
    fine = cv2.GaussianBlur(np.where(inside, big, ground), (0, 0), 0.4 * K)
    plain = pieces[name][3] in smooth
    level = cv2.GaussianBlur(fine, (0, 0), (1.9 if plain else 5) * K)
    # Black kid and silk are nearly clear film, where grain passes for thread.
    sombre = pieces[name][3].startswith('black')
    spread = max(13.0 if sombre else 4.5, float(np.std((fine - level)[inside])))
    line = (fine - level) / spread
    core = cv2.erode(m, np.ones((3, 3), np.uint8), iterations=K // 2) > 0
    ink = {
        'light': line > (0.8 if plain else 0.35),
        'bright': line > (1.7 if plain else 1.0),
        'dark': line < (-0.8 if plain else -0.4),
        'black': line < (-1.7 if plain else -1.15),
    }
    if pieces[name][3].startswith(('white tooled', 'cream', 'white and')):
        bright = np.percentile(fine[inside], 75)
        ink['solid'] = cv2.GaussianBlur(fine, (0, 0), 0.7 * K) < 0.36 * bright
    ink = {q: (m_ & core).astype(np.uint8) * 255 for q, m_ in ink.items()}
    if name in cards_over:
        a, b, c, d = cards_over[name]
        for m_ in ink.values():
            m_[max(0, b - y) * K : (d - y) * K, max(0, a - x) * K : (c - x) * K] = 0
    low = cv2.GaussianBlur(np.where(inside, big, ground), (0, 0), 2.6 * K)
    wide = cv2.GaussianBlur(np.where(inside, big, ground), (0, 0), 13 * K)
    dip = (low - wide) / np.maximum(40, wide)
    fold = [((dip < -v) & inside).astype(np.uint8) * 255 for v in (0.07, 0.2)]
    at = dict(x=x, y=y)
    return dict(
        edge=[[round(float(a) / K + x, 1), round(float(b) / K + y, 1)] for a, b in edge],
        **{q: rings(m_, K, 1.0, 0.25, **at) for q, m_ in ink.items()},
        fold=rings(fold[0], K, 14, 0.8, **at),
        deep=rings(fold[1], K, 10, 0.8, **at),
    )


def strip(corners, w, h, levels, least, ease=0.4):
    """A flat band of the front, laid square: tones as nested outlines."""
    to = np.float32([(0, 0), (w, 0), (w, h), (0, h)])
    flat = cv2.warpPerspective(plate, cv2.getPerspectiveTransform(np.float32(corners), to), (w, h), flags=cv2.INTER_CUBIC)
    flat = cv2.GaussianBlur(flat, (0, 0), 0.8)
    return dict(size=[w, h], rings=[rings(((flat > v) * 255).astype(np.uint8), 1, least, ease) for v in levels])


out = {'pieces': {k: trace(k, v[5], v[4]) for k, v in pieces.items()}}
out['marble'] = [
    strip([(84, 2298), (634, 2258), (634, 2482), (84, 2528)], 1100, 420, (92, 128, 176), 12, 0.7),
    strip([(1402, 2260), (1822, 2292), (1822, 2508), (1402, 2480)], 840, 420, (92, 128, 176), 12, 0.7),
]


def letters(corners, w, h, bars=(), strokes=(), pale=1, least=6, cut=0.5, soft=1.6, wide=61):
    """Printed letters laid square. What a bar of the door hides is drawn in."""
    im = plate.astype(np.float32)
    if bars:
        # Ground of the sheet in place of the bars, then the strokes behind them.
        m = np.zeros(plate.shape, np.uint8)
        for b in bars:
            cv2.fillPoly(m, [np.int32(b)], 255)
        x0, y0 = np.int32(np.min(corners, 0))
        x1, y1 = np.int32(np.max(corners, 0))
        part = plate[y0:y1, x0:x1]
        im[m > 0] = np.percentile(part, 25)
        ink = float(np.percentile(part, 97))
        lay = np.zeros((plate.shape[0], plate.shape[1]), np.uint8)
        for line, broad in strokes:
            cv2.polylines(lay, [np.int32(np.float32(line) * 16)], False, 255, broad, cv2.LINE_AA, 4)
        lay[:751] = lay[778:788] = 0
        lay = (lay.astype(np.float32) / 255) * (m > 0)
        im = im * (1 - lay) + ink * lay
    to = np.float32([(0, 0), (w, 0), (w, h), (0, h)])
    flat = cv2.warpPerspective(im, cv2.getPerspectiveTransform(np.float32(corners), to), (w, h), flags=cv2.INTER_CUBIC)
    flat = cv2.GaussianBlur(flat, (0, 0), soft) * pale
    base = cv2.medianBlur(np.clip(flat * pale, 0, 255).astype(np.uint8), wide).astype(np.float32) * pale
    rise = flat - base
    mark = rise > cut * np.percentile(rise, 98.5)
    return dict(size=[w, h], rings=rings(mark.astype(np.uint8) * 255, 1, least, 0.3))


ring = lambda x, y, a, b: [(x + a * np.cos(t), y + b * np.sin(t)) for t in np.linspace(0, 2 * np.pi, 25)]
out['signs'] = {
    'prix': letters([(1727, 1832), (1903, 1840), (1903, 1908), (1727, 1900)], 704, 272, pale=-1, least=30, cut=0.4, soft=2.2),
    'modeles': letters([(1730, 1332), (1907, 1332), (1907, 1431), (1727, 1431)], 708, 396, pale=-1, least=14, cut=0.45),
    # fmt: off
    'notice': letters(
        [(798, 738), (1197, 738), (1186, 967), (812, 967)], 1200, 684,
        [[(1002, 736), (1032, 736), (1072, 970), (970, 970)], [(816, 751), (1186, 751), (1186, 778), (816, 778)]],
        # The name, thick and thin by turns.
        [([(829, 777), (849, 750)], 9), ([(849, 750), (858, 779)], 2), ([(838, 768), (855, 768)], 2), ([(872, 748), (872, 780)], 9), ([(872, 776), (898, 776)], 2),
         ([(909, 748), (909, 780)], 9), ([(909, 754), (938, 754)], 2), ([(909, 776), (938, 776)], 2), ([(946, 779), (970, 749)], 9), ([(949, 749), (971, 779)], 2),
         ([(983, 779), (1004, 750)], 9), ([(1004, 750), (1013, 779)], 2), ([(992, 768), (1010, 768)], 2), ([(1025, 748), (1025, 780)], 9), ([(1028, 750), (1053, 778)], 2), ([(1053, 748), (1053, 780)], 2),
         ([(1070, 748), (1070, 780)], 9), ([(1070, 754), (1090, 754), (1097, 758), (1099, 765), (1097, 772), (1090, 776), (1070, 776)], 2),
         ([(1111, 748), (1111, 780)], 9), ([(1111, 754), (1130, 754), (1135, 758), (1131, 763), (1118, 764)], 2), ([(1122, 764), (1136, 779)], 2), ([(1148, 748), (1148, 780)], 9), ([(1148, 754), (1177, 754)], 2), ([(1148, 776), (1177, 776)], 2),
         # Below it what stands behind the bars.
         ([(998, 795), (998, 806), (1006, 806)], 2), (ring(1017, 800.5, 7, 5.3), 2), ([(1028, 795), (1034, 806), (1041, 795)], 2),
         ([(990, 824), (1003, 840)], 2), ([(1003, 824), (990, 840)], 2), ([(1015, 840), (1015, 825), (1022, 825), (1025, 829), (1022, 833), (1015, 833)], 2), ([(1028, 840), (1035, 824), (1043, 840)], 2), ([(1031, 835), (1040, 835)], 2),
         ([(966, 857.5), (1040, 857.5)], 4), ([(966, 863.5), (1040, 863.5)], 1), ([(966, 867.5), (1040, 867.5)], 1),
         ([(980, 900), (980, 914), (997, 914)], 2), ([(1010, 914), (1010, 888), (1030, 888)], 2), ([(1010, 899), (1024, 899)], 2), ([(1037, 888), (1037, 914)], 2), ([(1061, 888), (1047, 888), (1047, 914), (1061, 914)], 2), ([(1047, 899), (1058, 899)], 2),
         (ring(977, 934, 7, 5), 2), ([(1001, 939), (1001, 929), (1010, 939), (1010, 929)], 2), ([(1022, 929), (1015, 929), (1015, 939), (1022, 939)], 2), ([(1015, 934), (1021, 934)], 2),
         ([(1026, 929), (1030, 939), (1034, 930), (1038, 939), (1042, 929)], 2), ([(1053, 929), (1058, 934), (1063, 929)], 2), ([(1058, 934), (1058, 939)], 2),
         ([(985, 952), (977, 952), (977, 963), (985, 963)], 2), ([(977, 957), (984, 957)], 2), ([(990, 963), (990, 952), (999, 963), (999, 952)], 2), ([(1003, 952), (1012, 952)], 2), ([(1007, 952), (1007, 963)], 2),
         ([(1022, 953), (1018, 952), (1015, 954), (1021, 959), (1020, 962), (1015, 962)], 2), ([(1034, 953), (1031, 953), (1031, 963)], 2), ([(1028, 957), (1034, 957)], 2), (ring(1038, 960, 2.6, 3), 2), ([(1044, 963), (1044, 957), (1048, 957)], 2),
         ([(1057, 952), (1057, 960), (1062, 963), (1067, 960), (1067, 952)], 2)], least=8, soft=1.1, wide=151),
    # fmt: on
}
(here / 'alexandre_trace.json').write_text(json.dumps(out, separators=(',', ':')) + '\n')
if len(sys.argv) > 2:
    k = 2
    show = cv2.cvtColor(cv2.resize(plate, None, fx=k, fy=k), cv2.COLOR_GRAY2BGR)
    P = lambda r: np.int32(np.float32(r) * k * 8)
    for t in out['pieces'].values():
        cv2.polylines(show, [P(r) for r in t['fold']], True, (0, 160, 255), 1, cv2.LINE_AA, 3)
        cv2.polylines(show, [P(r) for r in t['light']], True, (255, 220, 0), 1, cv2.LINE_AA, 3)
        cv2.polylines(show, [P(r) for r in t['dark']], True, (200, 0, 255), 1, cv2.LINE_AA, 3)
        cv2.polylines(show, [P(t['edge'])], True, (60, 255, 60), 2, cv2.LINE_AA, 3)
    cv2.imwrite(sys.argv[2], show)
