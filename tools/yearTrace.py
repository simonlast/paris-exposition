"""python3 tools/yearTrace.py • the outline of the poster's own 1, 9, 2 and 5

Follows the edge of the ink in the largest scan we hold, halfway between ink and paper,
to a fraction of a pixel. Nothing is smoothed, straightened or evened out: the outlines are
Bonfils's drawing with the wear of its print. Writes tools/year.json, from which
tools/tabIcon.mjs makes the icons.
"""
import numpy as np
from PIL import Image
from skimage.measure import approximate_polygon, find_contours

scan = np.asarray(Image.open('public/photos/archive/poster-bonfils.jpg').convert('L'), float)
left, top, right, bottom = 735, 150, 1090, 310  # The year, after the dash of PARIS-1925.
part = scan[top:bottom, left:right]
ink, paper = np.percentile(part, 5), np.percentile(part, 60)
level = (ink + paper) / 2
lines = []
for line in find_contours(part, level):
    y, x = line.T
    area = abs(np.dot(x, np.roll(y, 1)) - np.dot(y, np.roll(x, 1))) / 2
    if area > 100: lines.append((x.min(), x.max(), y.min(), y.max(), line))  # Specks are not the drawing.
# The digits stand clear of each other. The hole of the 9 lies inside its outline.
digits = []
for a in sorted(lines, key=lambda l: l[0]):
    home = next((d for d in digits if d[0][0] <= a[0] and a[1] <= d[0][1]), None)
    if home: home.append(a)
    else: digits.append([a])
assert [len(d) for d in digits] == [1, 2, 1, 1], [len(d) for d in digits]

# Each stands on the poster's line, in the middle of its own width.
line = [min(d[0][2] for d in digits), max(d[0][3] for d in digits)]
high, wide = line[1] - line[0], max(d[0][1] - d[0][0] for d in digits)
paths = []
for name, d in zip('1925', digits):
    x = (d[0][0] + d[0][1]) / 2
    path = ''
    for *_, outline in d:
        p = approximate_polygon(outline, 0.05)[:-1]
        path += 'M' + 'L'.join(f'{b - x:.2f} {a - line[0]:.2f}' for a, b in p) + 'Z'
    paths.append(f' "{name}": "{path}"')
open('tools/year.json', 'w').write(f'{{\n "high": {high:.2f},\n "wide": {wide:.2f},\n' + ',\n'.join(paths) + '\n}\n')
print(f'{len(digits)} digits, {high:.1f} px high on the scan, ink {ink:.0f}, paper {paper:.0f}')
