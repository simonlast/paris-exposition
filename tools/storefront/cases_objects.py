"""Measure the pieces in the round that stand in the empty bridge shops.

Jean Dunand's lacquer dressing set is straightened from one photograph of the
Minneapolis Institute of Art: the tray through its four corners, the lid of the box
and the hand mirror through the ellipse of the lid. Broad studio light is taken off,
the eggshell keeps its own shape.

The nib cards of Baignol & Farjon hang in a museum whose photograph is not free, so
no part of that photograph is stored. The print of the card is drawn again: its
lettering is traced as an outline, its ruled fields are drawn from their measures.
Every nib is measured, thirteen widths and one colour, and built as a solid.

Writes src/cases-objects.webp and src/casesObjects.json. Links are in
research/sources/bridge.json.
Usage: python3 tools/storefront/cases_objects.py <folder with the photographs>
"""

import json
import sys
from pathlib import Path

import cv2
import numpy as np
from scipy import ndimage as nd

root = Path(__file__).resolve().parents[2]
folder = Path(sys.argv[1])
S = 2048
sheet = np.zeros((S, S, 3), np.float32)
cells = {}


def lay(name, picture, x, y):
    h, w = picture.shape[:2]
    sheet[y : y + h, x : x + w] = picture
    cells[name] = [x / S, 1 - y / S, (x + w) / S, 1 - (y + h) / S]


# The lacquer. Rows and columns below are in the photograph at twice its size.
photo = cv2.imread(str(folder / 'MIA40236.jpg')).astype(np.float32)
photo = cv2.resize(photo, None, fx=4, fy=4, interpolation=cv2.INTER_CUBIC)


def lacquer(picture):
    grey = picture.mean(2)
    # The glare of the studio lamp is broad and never as light as the shell.
    glare = cv2.GaussianBlur(np.minimum(cv2.morphologyEx(grey, cv2.MORPH_OPEN, np.ones((13, 13))), 92), (0, 0), 9)
    shell = np.clip((grey - glare - 26) / 130, 0, 1)
    shell = shell * shell * (3 - 2 * shell)
    fine = np.clip(grey / 235, 0.75, 1)
    return 9 + shell[..., None] * fine[..., None] * (np.array([176, 205, 219], np.float32) - 9)


corners = np.float32([(716, 121), (1204, 229), (943, 638), (416, 477)]) * 2
turn = cv2.getPerspectiveTransform(corners, np.float32([(0, 0), (760, 0), (760, 760), (0, 760)]))
lay('tray', lacquer(cv2.warpPerspective(photo, turn, (760, 760), flags=cv2.INTER_CUBIC)), 1200, 0)

rx, ry = 219, 124
x, y = np.meshgrid(*[np.linspace(-0.965, 0.965, 440)] * 2)
lid = cv2.remap(photo, np.float32((1296 + x * rx) * 2), np.float32((699 + y * ry) * 2), cv2.INTER_CUBIC)
lay('lid', lacquer(lid), 1200, 780)

flat = cv2.resize(photo[1100:2000, 100:2000], None, fx=0.5, fy=0.5 * rx / ry, interpolation=cv2.INTER_CUBIC)
angle = np.degrees(np.arctan2(398, 858))
turn = cv2.getRotationMatrix2D((475, 400), angle, 1)
flat = cv2.warpAffine(flat, turn, (1000, 800), flags=cv2.INTER_CUBIC, borderValue=(235, 235, 235))
dark = (cv2.GaussianBlur(flat, (0, 0), 1).mean(2) < 120).astype(np.uint8)
dark = cv2.morphologyEx(dark, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (31, 31)))
parts, count = nd.label(dark)
sizes = nd.sum(dark, parts, range(1, count + 1))
dark = nd.binary_fill_holes(parts == 1 + int(np.argmax(sizes)))
# The edge of the wood shows below the face, straight down in the photograph.
drop = np.array([np.sin(np.radians(angle)), np.cos(np.radians(angle))]) * 44
moved = nd.shift(dark.astype(float), (-drop[1], -drop[0]), order=1) > 0.5
face = nd.binary_opening(dark & moved, np.ones((9, 9)))
ys, xs = np.nonzero(face)
x0, x1, y0, y1 = xs.min() - 6, xs.max() + 6, ys.min() - 6, ys.max() + 6
metre = 0.349 / (xs.max() - xs.min())
edge = max(cv2.findContours(face.astype(np.uint8), cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)[0], key=len)[:, 0]
run = np.concatenate([[0], np.cumsum(np.hypot(*np.diff(edge, axis=0).T))])
even = np.linspace(0, run[-1], 161)[:-1]
edge = np.stack([nd.gaussian_filter1d(np.interp(even, run, edge[:, i]), 1.2, mode='wrap') for i in (0, 1)], 1)
middle = ((xs.min() + xs.max()) / 2, (ys.min() + ys.max()) / 2)
hand = lacquer(flat[y0:y1, x0:x1])
# Below the long band of shell the lacquer is plain but for one bar. What shines
# there in the photograph is the lamp on the rounded edge.
b, a = np.mgrid[: hand.shape[0], : hand.shape[1]] / hand.shape[1]
hand[(b > 0.093 + (a - 0.075) * 0.277) & (a > 0.215)] = 9
lay('mirror', hand, 1080, 1240)
mirror = {
    'edge': [[round(float((a - middle[0]) * metre), 5), round(float((middle[1] - b) * metre), 5)] for a, b in edge],
    'uv': [[round(float((a - x0) / (x1 - x0)), 4), round(float((b - y0) / (y1 - y0)), 4)] for a, b in edge],
}

# The nib cards, 24 by 33.5 cm each: a nib is 4 cm long.
wide, tall = 720, 1005
photo = cv2.imread(str(folder / 'nib.jpg'))
boards = [
    [(100, 320), (667, 315), (672, 1113), (106, 1125)],
    [(714, 316), (1286, 316), (1288, 1115), (715, 1117)],
    [(1316, 314), (1902, 314), (1898, 1120), (1314, 1113)],
]
# First row of every red field.
fields = [[272, 446, 622, 797], [275, 447, 624, 798], [277, 450, 626, 801]]
# Points that stand up over the white border, where red no longer shows them.
over = {(0, 1, 323): 405, (0, 1, 353): 402, (0, 1, 384): 403, (0, 2, 545): 603, (2, 1, 1937 - 1440): 411,
        (2, 2, 1722 - 1440): 577}
square = np.float32([(0, 0), (2 * wide, 0), (2 * wide, 2 * tall), (0, 2 * tall)])
nibs = []
for card, points in enumerate(boards):
    view = cv2.warpPerspective(
        photo, cv2.getPerspectiveTransform(np.float32(points), square), (2 * wide, 2 * tall), flags=cv2.INTER_CUBIC
    )
    lab = cv2.cvtColor(view, cv2.COLOR_BGR2LAB)
    if card == 1:
        lettering = np.clip((176 - cv2.GaussianBlur(lab[..., 1].astype(np.float32), (0, 0), 1.2)) / 22, 0, 1)
        lettering *= np.clip((cv2.GaussianBlur(lab[..., 0].astype(np.float32), (0, 0), 0.8) - 135) / 40, 0, 1)
    for row, top in enumerate(fields[card]):
        rows = slice(2 * top + 6, 2 * (top + 121))
        mask = lab[rows, 96:1360, 1] < 165
        mask = nd.binary_opening(nd.binary_opening(mask, np.ones((1, 9))), np.ones((9, 1)))
        parts, _ = nd.label(mask)
        for i, box in enumerate(nd.find_objects(parts)):
            piece = parts[box] == i + 1
            split = max(1, round(piece.shape[1] / 58)) if piece.shape[1] > 75 else 1
            for one, start in zip(np.array_split(piece, split, 1), np.linspace(0, piece.shape[1], split + 1)):
                seen = np.flatnonzero(one.any(1))
                if len(seen) < 70 or one.shape[1] < 12:
                    continue
                high, low = seen[0], seen[-1]
                centre, half = [], []
                for f in np.linspace(0, 1, 13):
                    at = int(round(low + (high - low) * f))
                    xs = np.flatnonzero(one[max(0, at - 1) : at + 2].any(0))
                    longest = max(np.split(xs, np.flatnonzero(np.diff(xs) > 2) + 1), key=len)
                    centre.append((longest[0] + longest[-1]) / 2)
                    half.append(len(longest) / 2)
                left = box[1].start + 96 + int(start)
                y_low, y_high = (rows.start + box[0].start + low) / 2, (rows.start + box[0].start + high) / 2
                core = nd.binary_erosion(one, iterations=2)
                colour = np.median(view[rows][box[0], left : left + one.shape[1]][core], 0)[::-1]
                place = (left + np.mean(centre)) / 2
                tip = next((v for (c, r, u), v in over.items() if (c, r) == (card, row) and abs(u - place) < 9), None)
                if tip:
                    # The same widths as far as they were seen, then a straight point.
                    was = np.linspace(0, 1, 13)
                    now = (y_low - np.linspace(y_low, tip, 13)) / (y_low - y_high)
                    half[-1] = half[-2]
                    wide_at = np.interp(now, was, half)
                    end = now[-1]
                    half = [h if t < 1 else half[-1] * (end - t) / (end - 1) for h, t in zip(wide_at, now)]
                    centre = list(np.interp(now, was, centre))
                    y_high = tip
                half[-1] = 0
                scale = 0.24 / wide
                nibs.append({
                    'card': card,
                    'from': round((tall / 2 - y_low) * scale, 5),
                    'to': round((tall / 2 - y_high) * scale, 5),
                    'x': [round(float(((left + c) / 2 - wide / 2) * scale), 5) for c in centre],
                    'half': [round(float(h / 2 * scale), 5) for h in half],
                    'colour': '%02x%02x%02x' % tuple(int(c) for c in colour),
                })

# The print, 1080 pixels wide.
k = 1080 / wide
high = round(tall * k)
red, white = np.array([38, 34, 196], np.float32), np.array([222, 233, 238], np.float32)
ink = np.zeros((high * 2, 2160), np.float32)


def bar(x0, y0, x1, y1, value):
    a, b, c, d = [int(round(v * k * 2)) for v in (x0, y0, x1, y1)]
    ink[b:d, a:c] = value


bar(17, 17, 703, 988, 1)
bar(18.4, 18.4, 701.6, 986.6, 0)
bar(26, 256, 694, 976, 1)
for top in fields[1]:
    bar(44, top, 676, top + 158, 0)
    bar(45.5, top + 124, 674.5, top + 156.5, 1)
    bar(44, top + 102, 676, top + 103, 0.9)
    for i in range(1, 40):
        bar(45.5 + i * 15.72, top + 124, 46.3 + i * 15.72, top + 156.5, 0)
    for i in range(106):
        bar(48 + i * 5.92, top + 76, 49.6 + i * 5.92, top + 77.4, 0.85)
head = cv2.resize(lettering[2 * 24 : 2 * 250], None, fx=k, fy=k, interpolation=cv2.INTER_CUBIC)
head[:, : int(24 * 2 * k)] = 0
head[:, int(701.4 * 2 * k) :] = 0
offset = int(24 * 2 * k)
ink[offset : offset + head.shape[0]] = np.maximum(ink[offset : offset + head.shape[0]], head)
ink = cv2.resize(ink, (1080, high), interpolation=cv2.INTER_AREA)[..., None]
lay('card', red + (white - red) * np.clip(ink, 0, 1), 0, 0)

cv2.imwrite(str(root / 'src/cases-objects.webp'), np.clip(sheet, 0, 255).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 90])
cells = {name: [round(v, 6) for v in cell] for name, cell in cells.items()}
(root / 'src/casesObjects.json').write_text(json.dumps({'cells': cells, 'mirror': mirror, 'nibs': nibs}, separators=(',', ':')) + '\n')
print(len(nibs), 'nibs', cells)
