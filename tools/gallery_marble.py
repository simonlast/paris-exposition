"""Lift the marble and mosaic walls of the Class VII gallery off their plates.

python tools/gallery_marble.py PLATES writes public/south/gallery.webp and
src/places/south/galleryAtlas.json. PLATES holds the 1520 x 2048 museum scans of
A47109S to A47113 and A45594S, and the Rijksmuseum scan RP-F-2012-96-161.

Every panel is the photographed stone or mosaic, squared up from its four
corners. Pairs of plates of one wall are averaged to halve the autochrome
grain. Levels are set from the white and black stones in the same plate.
Only two repairs are made: a statue and a light spot are filled from the
stone beside them. Needs numpy, pillow, scipy and opencv.
"""
import json, sys
from pathlib import Path
import cv2
import numpy as np
from scipy import ndimage

from pavilion_panels import panels as pavilions

plates = Path(sys.argv[1])
K = 1520 / 1484


def linear(a):
    a = a.astype('f4') / 255
    return np.where(a < .04045, a / 12.92, ((a + .055) / 1.055) ** 2.4).astype('f4')


def srgb(a):
    a = np.clip(a, 0, 1)
    return np.where(a < .0031308, a * 12.92, 1.055 * a ** (1 / 2.4) - .055).astype('f4')


def load(name):
    a = cv2.imread(str(plates / (name + '.jpg')))
    assert a is not None, name
    return a[..., ::-1].copy()


def pair(first, second):
    """Mean of two plates of the same wall, registered on the first."""
    a, b = load(first), load(second)
    grey = lambda q: cv2.GaussianBlur(cv2.cvtColor(q, cv2.COLOR_RGB2GRAY), (0, 0), 2.5)
    find = cv2.SIFT_create(6000)
    p, d = find.detectAndCompute(grey(a), None)
    q, e = find.detectAndCompute(grey(b), None)
    good = [m for m, n in cv2.BFMatcher().knnMatch(e, d, k=2) if m.distance < .75 * n.distance]
    H, ok = cv2.findHomography(np.float32([q[m.queryIdx].pt for m in good]),
                               np.float32([p[m.trainIdx].pt for m in good]), cv2.USAC_MAGSAC, 2)
    print(second, 'on', first, int(ok.sum()), 'matches')
    warped = cv2.warpPerspective(b, H, (a.shape[1], a.shape[0]), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
    A, B = linear(a), linear(warped)
    B *= A[400:1800, 200:1300].mean((0, 1)) / B[400:1800, 200:1300].mean((0, 1))
    return (A + B) / 2


def clean(a, strength):
    """Remove the starch grain and keep the drawn edges."""
    q = (srgb(a) * 255 + .5).astype('u1')[..., ::-1].copy()
    q = cv2.fastNlMeansDenoisingColored(q, None, strength, strength * 2.2, 5, 15)
    soft = cv2.GaussianBlur(q, (0, 0), 1.3)
    return linear(cv2.addWeighted(q, 1.7, soft, -.7, 0)[..., ::-1])


def lift(a, corners, w, h, scale=K):
    c = np.float32(corners) * scale
    H = cv2.getPerspectiveTransform(c, np.float32([[0, 0], [w, 0], [w, h], [0, h]]))
    return cv2.warpPerspective(a, H, (w, h), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)


def mean(a, x0, y0, x1, y1):
    x0, y0, x1, y1 = (int(v * K) for v in (x0, y0, x1, y1))
    return a[y0:y1, x0:x1].reshape(-1, 3)


def level(a, top, foot, white, black):
    """Even out the falling light with the red marble above and below, then
    set the levels from the palest and darkest stones."""
    t, f = np.median(mean(a, *top), 0), np.median(mean(a, *foot), 0)
    y0, y1 = (top[1] + top[3]) / 2 * K, (foot[1] + foot[3]) / 2 * K
    v = np.clip((np.arange(a.shape[0]) - y0) / (y1 - y0), 0, 1)[:, None, None]
    mid = np.sqrt(t * f)
    a = a * ((1 - v) * mid / t + v * mid / f)
    w, b = np.percentile(mean(a, *white), 80, 0), np.percentile(mean(a, *black), 12, 0)
    print('white', srgb(w).round(2), 'black', srgb(b).round(2))
    return np.clip((a - .92 * b) / (w - .92 * b), 0, 1.1) * np.float32([.80, .775, .72]) + .004


women = pair('A47109S', 'A47110S')
flowers = pair('A47111S', 'A47112S')
women = level(clean(women, 5), (280, 222, 1250, 312), (280, 1705, 1250, 1780), (290, 340, 1240, 480), (270, 498, 1250, 508))
flowers = level(clean(flowers, 5), (270, 245, 1190, 330), (270, 1665, 1190, 1850), (280, 360, 1190, 500), (60, 400, 240, 800))
onyx = clean(linear(load('A47113')), 7)
w, b = np.percentile(mean(onyx, 620, 1010, 740, 1120), 60, 0), np.percentile(mean(onyx, 560, 1440, 750, 1860), 8, 0)
onyx = np.clip((onyx - .92 * b) / (w - .92 * b), 0, 1.1) * np.float32([.80, .775, .72]) + .004

panels = {
    'women': lift(women, [(265, 513), (1265, 517), (1272, 1700), (255, 1697)], 900, 1060),
    'flowers': lift(flowers, [(254, 522), (1213, 527), (1217, 1650), (247, 1648)], 900, 1060),
    'onyxLeft': lift(onyx, [(150, 60), (606, 60), (599, 1489), (136, 1478)], 440, 960),
    'onyxRight': lift(onyx, [(838, 60), (1376, 60), (1374, 1513), (830, 1498)], 520, 960),
    'noir': lift(flowers, [(52, 350), (246, 350), (244, 1645), (52, 1640)], 200, 960),
    'breche': lift(flowers, [(1220, 345), (1418, 345), (1420, 1645), (1220, 1645)], 200, 960),
    'griotte': lift(women, [(100, 330), (260, 330), (252, 1690), (100, 1690)], 160, 960),
    'drapery': lift(women, [(1274, 330), (1436, 330), (1436, 1690), (1276, 1690)], 170, 960),
    'rouge': lift(flowers, [(256, 1657), (1210, 1660), (1210, 1846), (256, 1846)], 900, 180),
    'frieze': lift(women, [(278, 222), (1252, 222), (1252, 312), (278, 312)], 900, 90),
    'veined': lift(flowers, [(272, 350), (1197, 352), (1197, 507), (272, 507)], 900, 150),
    'white': lift(women, [(278, 330), (1252, 332), (1252, 495), (278, 495)], 900, 150),
    'antique': lift(onyx, [(556, 1440), (752, 1436), (749, 1872), (551, 1862)], 196, 440),
}
# The haze lies thicker over the flowers than over the black stone beside them.
low = np.percentile(panels['flowers'].reshape(-1, 3), 2, 0)
panels['flowers'] = np.clip((panels['flowers'] - .85 * low) / (.8 - .85 * low) * .8, 0, 1)


def even(p, size=46):
    """Take out broad reflections and keep the veins."""
    soft = cv2.GaussianBlur(p, (0, 0), size, borderType=cv2.BORDER_REFLECT)
    return np.clip(p - soft + np.median(soft, (0, 1)), .004, 1)


def ramp(p, dark, pale):
    """Languedoc red, whose tint the plates have lost, between its two stones."""
    t = even(p).mean(2)
    lo, hi = np.percentile(t, (5, 95))
    t = np.clip((t - lo) / (hi - lo), 0, 1)[..., None]
    tone = lambda c: linear(np.uint8([[c]]))
    return tone(dark) * (1 - t) + tone(pale) * t


def unband(p):
    """The bronze bands are modelled, so their rows are levelled out."""
    row = np.median(p, 1, keepdims=True)
    return np.clip(p * np.clip(np.median(row, 0) / row, .7, 2.5), 0, 1)


for name in ('noir', 'griotte', 'breche'):
    panels[name] = even(panels[name])
# The orange soffit warms this wall, so the stone itself must be cooler.
for name in ('onyxLeft', 'onyxRight', 'column'):
    panels[name] = np.clip(panels[name] * np.float32([1.1, 1.24, 1.5]), 0, 1)
# Colours read from the sunlit wall at the left of A45594S and A45557S.
panels['rouge'] = ramp(panels['rouge'], (118, 66, 52), (214, 190, 170))
panels['frieze'] = ramp(panels['frieze'], (118, 66, 52), (214, 190, 170))
# The two halves of the left onyx mirror each other, so the half in front of
# which the statue stands comes from the other.
left = panels['onyxLeft']
axis = 210
low = np.clip((np.arange(960) - 640) / 30, 0, 1)[:, None, None]
reach = np.clip((np.arange(440) - 330) / 24, 0, 1)[None, :, None]
mirror = left[:, np.clip(2 * axis - np.arange(440), 0, 439)]
panels['onyxLeft'] = left * (1 - low * reach) + mirror * low * reach
# The statue stands before the lower half of the banded column. The upper half
# repeats below it, turned over, as the other panels were matched.
column = lift(onyx, [(607, 60), (836, 60), (832, 790), (603, 785)], 200, 480)
panels['column'] = np.vstack([column, column[::-1]])
# One reflected lamp on the breccia.
p = panels['breche']
x, y, r = 104, 568, 34
yy, xx = np.mgrid[:p.shape[0], :p.shape[1]]
m = np.clip(1.6 - np.hypot(xx - x, yy - y) / r, 0, 1)[..., None]
panels['breche'] = p * (1 - m) + np.roll(p, 130, 0) * m

# Posts. The near face of each gallery's nearest post, bands included.
rose = clean(linear(load('A45594S')), 3)
rose = lift(rose, [(167, 660), (229, 660), (212, 1685), (140, 1685)], 100, 960)
rose = cv2.GaussianBlur(rose, (0, 0), .7)
# The grain leaves false colour, so the tint is taken broadly.
tone = rose.mean(2, keepdims=True)
rose = tone * cv2.GaussianBlur(rose, (0, 0), 14) / cv2.GaussianBlur(tone, (0, 0), 14)[..., None]
lo, hi = np.percentile(rose.reshape(-1, 3), (1, 99.5), 0)
# Many greys lie between the red ground and the white flecks.
rose = np.clip((rose - lo) / (hi - lo), 0, 1.05) ** .8 * np.float32([.74, .69, .64]) + np.float32([.085, .041, .032])
panels['rose'] = unband(rose)
# The west posts and window lights come from a sharp night postcard of 1925,
# printed in one ink. Its drawing is kept, and the tint is that of A45489.
night = linear(load('RP-F-2012-96-161'))[220:2300, 310:3560, 1:2]


def drawn(quad, w, h, dark, pale, size):
    p = lift(np.repeat(night, 3, 2), quad, w, h, 1)[..., 1]
    soft = cv2.GaussianBlur(p, (0, 0), size, borderType=cv2.BORDER_REFLECT)
    p = p / soft
    return p, lambda q: np.float32(dark) * (1 - q) + np.float32(pale) * q


# A45489 has the broad slanting clouds which the night print is too flat to show.
veins = linear(load('A45489'))
VK = veins.shape[1] / 2021


def clouds(quad, w, h):
    p = lift(veins, quad, w, h, VK).mean(2)
    p = cv2.resize(p, (36, 300), interpolation=cv2.INTER_AREA)
    # The thin bronze bands are bridged from the stone above and below.
    for k in (74, 223):
        t = np.linspace(0, 1, 20)[:, None]
        p[k - 10:k + 10] = p[k - 18:k - 10].mean(0) * (1 - t) + p[k + 10:k + 18].mean(0) * t
    p = ndimage.median_filter(p, (7, 3), mode='nearest')
    p = p / cv2.GaussianBlur(p, (0, 0), 70, borderType=cv2.BORDER_REFLECT)
    return np.clip(cv2.resize(cv2.GaussianBlur(p, (0, 0), 1.1), (w, h), interpolation=cv2.INTER_CUBIC), .45, 1.5)


def cracks(seed, w=124, h=960):
    """Hair veins. A45489 shows their slant, spacing and fineness; the grain hides
    their exact course, so that is drawn at random."""
    r, n = np.random.default_rng(seed), 4
    m = np.ones((h * n, w * n), np.float32)
    for k in range(34):
        x, y = r.uniform(-.2, 1) * w * n, r.uniform(-.1, 1.05) * h * n
        a, wide, deep = r.normal(1.05, .3), int(r.choice([2, 3, 5], p=[.55, .33, .12])), r.uniform(.45, .82)
        for _ in range(int(r.uniform(14, 60))):
            a += r.normal(0, .22) + .12 * (1.05 - a)
            X, Y = x + 17 * np.cos(a), y - 17 * np.sin(a)
            cv2.line(m, (int(x), int(y)), (int(X), int(Y)), float(deep), wide, cv2.LINE_AA)
            x, y = X, Y
            if r.random() < .04: a += r.choice([-1, 1]) * r.uniform(.5, 1)
    soft = cv2.resize(cv2.GaussianBlur(m, (0, 0), 14), (w, h), interpolation=cv2.INTER_AREA)
    return (cv2.resize(m, (w, h), interpolation=cv2.INTER_AREA) * soft ** .5)[..., None]


def stone(quad, cloud):
    p, tint = drawn(quad, 124, 960, (.24, .255, .28), (.78, .775, .755), 34)
    # Bronze bands at 3.75 and 1.9 m are modelled, so the stone above fills
    # them, and at the head the stone below. Seams are blended.
    fade = np.clip(np.minimum(np.arange(76), np.arange(76)[::-1]) / 14, 0, 1)[:, None]
    for k in (236, 712):
        p[k - 38:k + 38] = p[k - 38:k + 38] * (1 - fade) + p[k - 114:k - 38][::-1] * fade
    p[:80] = p[80:160][::-1]
    lo, hi = np.percentile(p, (1.5, 97))
    # The small print of the night view stays below the long slanting veins.
    t = .3 + .62 * np.clip((p - lo) / (hi - lo), 0, 1.05)
    c = clouds(cloud, 124, 960)
    return (tint(t[..., None]) * c[..., None] ** .6 * cracks(int(quad[0][0])))[:, 6:118].copy()


near, third = [(568, 698), (619, 696), (625, 1313), (574, 1313)], [(406, 887), (436, 887), (437, 1281), (407, 1281)]
panels['grey'] = stone([(393, 470), (497, 452), (536, 1950), (434, 1944)], near)
panels['greyside'] = cv2.resize(stone([(498, 456), (597, 503), (634, 1938), (538, 1949)], third), (112, 640), interpolation=cv2.INTER_AREA)
p, tint = drawn([(203, 906), (316, 925), (320, 1026), (202, 998)], 240, 180, (.10, .10, .09), (.80, .79, .72), 60)
lo, hi = np.percentile(p, (2, 90))
panels['alabaster'] = tint(np.clip((p - lo) / (hi - lo), 0, 1)[..., None])

panels.update(pavilions(load, clean, linear))

# Pack. Each panel keeps a border of its own edge for the smaller mip levels.
W, H, pad = 2048, 3072, 8
def even(p):
    """Lift the broad shade out of a panel and keep the figure of the stone."""
    tone = cv2.GaussianBlur(p.mean(2), (0, 0), p.shape[1] * .28)
    return np.clip(p * np.clip(.2 / tone, .8, 2.6)[..., None] ** .8, 0, 1)
# A45594S was taken in warm light and gives the onyx too much brown. A45557S
# and A45595S show it greyer, so half of its colour is taken out.
for name in ('onyxLeft', 'onyxRight', 'drapery'):
    grey = panels[name].mean(2, keepdims=True) * np.float32([1.02, 1, .95])
    panels[name] = panels[name] * .48 + grey * .52
grey = panels['column'].mean(2, keepdims=True) * np.float32([1.06, 1, .9])
panels['column'] = panels['column'] * .45 + grey * .55
# The lamps' shade at the head of the onyx is not in the stone.
for name in ('onyxLeft', 'onyxRight'):
    panels[name] = even(panels[name])
sheet = np.zeros((H, W, 3), 'f4')
spots = {}
rows = [['women', 'flowers', 'noir'], ['onyxLeft', 'onyxRight', 'breche', 'griotte', 'drapery', 'column', 'rose'],
        ['rouge', 'veined', 'antique']]
at = {}
y = 0
for row in rows:
    x = 0
    for name in row:
        at[name] = (x, y)
        x += panels[name].shape[1] + 2 * pad
    y += max(panels[n].shape[0] for n in row) + 2 * pad
bx, by = at['rouge']
at['frieze'], at['white'] = (bx, by + 196), (at['veined'][0], by + 166)
at['grey'] = (1904, 1076)
at['greyside'], at['alabaster'] = (0, 2400), (150, 2400)
at['silver'], at['badgeSD'], at['badge1925'], at['porch'] = (420, 2400), (1120, 2400), (1320, 2400), (1520, 2400)
for name, (x, y) in at.items():
    p = panels[name]
    h, w = p.shape[:2]
    q = np.pad(p, ((pad, pad), (pad, pad), (0, 0)), 'edge')
    assert x + w + 2 * pad <= W and y + h + 2 * pad <= H, (name, x, y, w, h)
    assert not sheet[y:y + h + 2 * pad, x:x + w + 2 * pad].any(), name
    sheet[y:y + h + 2 * pad, x:x + w + 2 * pad] = q
    spots[name] = [round((x + pad) / W, 5), round(1 - (y + pad + h) / H, 5), round(w / W, 5), round(h / H, 5)]
Path('public/south').mkdir(exist_ok=True)
out = (srgb(sheet) * 255 + .5).astype('u1')[..., ::-1]
cv2.imwrite('public/south/gallery.webp', out, [cv2.IMWRITE_WEBP_QUALITY, 80])
cv2.imwrite('/tmp/gallery-sheet.jpg', out)
Path('src/places/south/galleryAtlas.json').write_text(json.dumps(spots, indent=2) + '\n')
