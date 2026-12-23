"""Lift Joseph Bernard's dancers and two small pictures off A46160.

python tools/bernard_court.py A46160.jpg writes bernard-left, -middle, -right,
bernard-post and bernard-plaque-west, -east to public/paintings. The plate is the museum's scan at
2000 x 1484. A post and the eave of the porch hide the end of the middle panel and
the upper corner of the right one: those parts are left as plain stone.

The dancers are about 430 plate pixels to a panel, half in the sun and half in the
shade of the eave. Both halves are brought to one tone, the grain is taken out
twice, once by averaging and once by tools/sculpture/sharpen.py, and the two are
mixed, because the second finds clean edges but also guesses. Carving them in
depth was tried and looked worse: see log/2026-12-22-dancers-court.md.

The small pictures are only 57 and 77 pixels wide. What they show can't be made
out: these are the colours of the plate with nothing drawn in.
Needs numpy, opencv and what sharpen.py needs.
"""
import sys
from pathlib import Path

import cv2
import numpy as np

root = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(root / 'tools/sculpture'))
from sharpen import sharpen  # noqa: E402

out = root / 'public/paintings'
plate = cv2.imread(sys.argv[1])
wall = .8  # what sunlit plaster reflects
stone = np.float32([.66, .75, .80])  # BGR, linear, a little under the wall


def linear(a):
    a = a.astype('f4') / 255
    return np.where(a < .04045, a / 12.92, ((a + .055) / 1.055) ** 2.4).astype('f4')


def screen(a):
    a = np.clip(a, 0, 1)
    return np.where(a < .0031308, a * 12.92, 1.055 * a ** (1 / 2.4) - .055)


def save(name, a, quality=90):
    cv2.imwrite(str(out / (name + '.webp')), (screen(a) * 255 + .5).astype('u1'), [cv2.IMWRITE_WEBP_QUALITY, quality])


H = 588  # 280 to the metre
# Corners on the plate clockwise from the top left, from the fitted camera. Then
# the width, the row where the sun begins, how much of the sharpened copy to
# take, what hides the panel (plate pixels) and stray spots on the emulsion
# (panel pixels).
panels = {
    'left': ([(103.33, 431.0), (417.57, 403.6), (417.76, 590.47), (103.53, 605.73)], 1280, 368, .35, [],
             [(1132, 148, 8), (20, 29, 9)]),
    'middle': ([(456.86, 400.17), (844.07, 366.41), (844.25, 569.75), (457.05, 588.56)], 1344, 340, .55,
               [[(778, 300), (900, 300), (900, 650), (778, 650)]], [(1062, 318, 11), (82, 65, 9), (644, 463, 7)]),
    'right': ([(890.63, 362.35), (1329.06, 324.12), (1329.22, 546.2), (890.8, 567.49)], 1280, 320, .55,
              [[(860, 300), (899, 300), (899, 650), (860, 650)],
               [(970, 330), (978, 352), (1200, 497), (1204, 650), (1500, 650), (1500, 300), (970, 300)]], [(177, 557, 7)]),
}


def blur(g, seen, x, y=0):
    """Average over the visible part only."""
    size = dict(ksize=(0, 0), sigmaX=x, sigmaY=y or x, borderType=cv2.BORDER_REFLECT)
    return cv2.GaussianBlur(g * seen, **size) / np.maximum(cv2.GaussianBlur(seen, **size), .02)


def tone(a, seen, line):
    """The shade of the carving alone: 1 is plain stone."""
    g = cv2.cvtColor(linear(a), cv2.COLOR_BGR2GRAY)
    # Sun and shade: the step between them, then row by row, then broadly.
    y = np.mgrid[0:g.shape[0], 0:g.shape[1]][0]
    lit = 1 / (1 + np.exp((line - y) / 8.))
    ok = seen > .5
    step = np.log(np.median(g[ok & (lit > .98)]) / np.median(g[ok & (lit < .02)]))
    g = g * np.exp(-step * lit)
    g = np.where(ok, g / blur(g, seen, 160, 7), 1).astype('f4')
    g = np.where(ok, g / blur(g, seen, 90), 1)
    # Shadows are deeper in the sun than in the shade.
    return g ** (1.5 - .85 * lit)


for name, (corners, W, line, share, hidden, spots) in panels.items():
    M = cv2.getPerspectiveTransform(np.float32(corners), np.float32([[0, 0], [W, 0], [W, H], [0, H]]))
    mask = np.full(plate.shape[:2], 255, np.uint8)
    for p in hidden:
        cv2.fillPoly(mask, [np.int32(np.float32(p) * 16)], 0, shift=4)
    mask = cv2.warpPerspective(mask, M, (W, H))
    seen = (cv2.erode(mask, np.ones((5, 5))) > 250).astype('f4')
    x0, y0 = (np.min(corners, 0) - 24).astype(int)
    x1, y1 = (np.max(corners, 0) + 24).astype(int)
    calm = cv2.fastNlMeansDenoisingColored(plate[y0:y1, x0:x1], None, 6, 22, 5, 17)
    clean = sharpen(plate[y0:y1, x0:x1])
    k = clean.shape[0] / (y1 - y0)
    lift = lambda a, k: cv2.warpPerspective(a, M @ np.float64([[1 / k, 0, x0], [0, 1 / k, y0], [0, 0, 1]]), (W, H), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
    both = [lift(calm, 1), lift(clean, k)]
    marks = np.zeros((H, W), np.uint8)
    for x, y, r in spots:
        cv2.circle(marks, (x, y), r, 255, -1)
    calm, clean = (tone(cv2.inpaint(a, marks, 5, cv2.INPAINT_TELEA), seen, line) for a in both)
    t = calm * (1 - share) + clean * share
    fade = np.clip(2 * cv2.GaussianBlur((cv2.erode(mask, np.ones((13, 13))) > 250).astype('f4'), (0, 0), 7) - 1, 0, 1)
    t = np.clip(t, .2, 1.3) * fade + 1 - fade
    # Hollows are lit by warm stone about them.
    c = np.clip(t, 0, 1)[..., None]
    save('bernard-' + name, stone * t[..., None] * np.concatenate([.88 + .12 * c, .95 + .05 * c, np.ones_like(c)], 2), 92)

# The breccia of the post before the court, which stands closest to the camera.
# The bronze bands are modelled, so stone from beside them covers theirs.
W, H = 112, 1040
corners = [(784, 251), (856.5, 241), (857.5, 1300), (781, 1293)]
M = cv2.getPerspectiveTransform(np.float32(corners), np.float32([[0, 0], [W, 0], [W, H], [0, H]]))
g = cv2.cvtColor(linear(cv2.warpPerspective(cv2.fastNlMeansDenoisingColored(plate, None, 3, 14, 3, 13), M, (W, H), flags=cv2.INTER_CUBIC)), cv2.COLOR_BGR2GRAY)
g = np.log(np.maximum(g, .01))
rows = np.median(g, 1)
wide = np.array([np.median(rows[max(0, i - 60):i + 60]) for i in range(H)])
dark = cv2.dilate((rows < wide - .45).astype(np.uint8).reshape(-1, 1), np.ones((9, 1))).ravel() > 0
for i in np.flatnonzero(dark):
    start = i
    while start and dark[start]:
        start -= 1
    g[i] = g[max(0, 2 * start - i)]
g -= cv2.GaussianBlur(g, (0, 0), sigmaX=60, sigmaY=22, borderType=cv2.BORDER_REFLECT)
lo, hi = np.percentile(g, (2, 90))
t = np.clip((g - lo) / (hi - lo), 0, 1.1)[..., None]
save('bernard-post', np.float32([.17, .17, .19]) * (1 - t) + np.float32([.63, .70, .74]) * t, 92)

W, H = 336, 176
calm = cv2.fastNlMeansDenoisingColored(plate, None, 4, 16, 3, 15)
for name, corners, (x, y, w, h) in [
    ('west', [(261.4, 772.2), (317, 771), (317, 804), (261.6, 804.6)], (330, 772, 24, 30)),
    ('east', [(991, 752.6), (1066, 750.4), (1066.2, 789.4), (991.2, 791)], (1075, 752, 24, 36)),
]:
    M = cv2.getPerspectiveTransform(np.float32(corners), np.float32([[0, 0], [W, 0], [W, H], [0, H]]))
    a = linear(cv2.warpPerspective(calm, M, (W, H), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE))
    # The bare wall beside each picture gives the light that fell on it.
    save('bernard-plaque-' + name, a * wall / linear(plate[y:y + h, x:x + w]).reshape(-1, 3).mean(0))
