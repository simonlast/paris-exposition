"""Even, matt paint for the cut panels of the Polish walk.

    python3 tools/polish_walk_paint.py <folder with the squared-up panels> public/paintings

A45681S is an autochrome: enlarged, its coloured starch grains turn into clouds of orange and
green. Here every pixel is read as so much ground and so much of one paint. The outline stays as
the photograph has it, the paint gets the one colour it has over the whole panel, a little wear on
a large scale and a fine grain. In the two symmetrical panels the side that a pilaster, the edge
of the plate or the slant had spoilt is taken from the other side.
"""
import sys
import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import gaussian_filter as blur, label

GROUND = np.array([0.125, 0.137, 0.162])
# Cream, green and brick red against the white of the pilasters beside them.
PAINT = np.array([[0.775, 0.74, 0.645], [0.525, 0.61, 0.55], [0.53, 0.415, 0.345]])


def ramp(x, a, b):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def mirrored(p, name):
    h, w, _ = p.shape
    if name == 'poznan':
        # The crown's right half is smeared, and a stain lies on the plain triangle at the foot.
        p[484:548, 571:712] = p[484:548, 430:571][:, ::-1]
        for x0, y0, x1, y1 in ((570, 549, 700, 556), (697, 549, 704, 606)):
            p[y0:y1, x0:x1] = [0.52, 0.42, 0.33]
        plain = inside([(570, 1172), (609, 1229), (534, 1229)], p.shape)[..., None]
        p[:] = p * (1 - plain) + np.array([0.45, 0.55, 0.49]) * plain
    if name == 'end':
        # The left edge of the plate doubles the stripes: the right side is whole.
        c = w // 2
        p[:, :c] = p[:, ::-1][:, :c]
    if name == 'wilno':
        joined(p)
        # Smeared places on the left are taken from the right: how far from the middle, how far down,
        # and how far the two sides differ there, outwards and down.
        c = 571
        flipped = p[:, np.clip(2 * c - np.arange(w), 0, w - 1)]
        for shape, out, down in (
            ([(285, 45), (302, 45), (386, 150), (456, 214), (456, 322), (374, 322), (374, 190), (290, 78)], -12, 0),
            ([(330, 366), (408, 366), (408, 446), (330, 446)], 0, 0),
            ([(290, 896), (302, 896), (396, 994), (454, 1052), (456, 1168), (382, 1168), (382, 1020), (290, 916)],
             10, 0),
            ([(376, 742), (404, 742), (430, 742), (560, 866), (560, 881), (376, 881)], 14, 0),
        ):
            to = inside([(c - d, y) for d, y in shape], p.shape)[..., None]
            p[:] = p * (1 - to) + np.roll(flipped, (down, -out), (0, 1)) * to
        p[:, c + 554:] = GROUND
        p[:, :c - 554] = GROUND
    return p


def inside(points, shape):
    m = Image.new('L', (shape[1], shape[0]))
    ImageDraw.Draw(m).polygon([tuple(q) for q in points], fill=255)
    return blur(np.asarray(m).astype(np.float32) / 255, 1)


# Wilno, x = 1030: beyond it a pilaster hides the panel, and the squared-up picture goes on with the
# left side turned round. The edges of the paint at the join, and how far each jumps there.
JOIN = 1030
EDGES = [0, 68, 109, 154, 160, 168, 174, 183, 190, 202, 221, 250, 337, 347, 361, 371, 386, 396, 409, 420, 499,
         566, 636, 702, 716, 760, 919, 957, 1000, 1008, 1022, 1042, 1059, 1068, 1092, 1200]
STEPS = [0, 7, 8, 0, 1, 5, 7, 6, 7, 0, 18, 0, -7, -5, -4, -3, -3, -2, 0, 0, 0,
         -4, -2, -16, -16, 0, -3, 13, 1, 2, 2, 2, 4, -7, 0, 0]


def joined(p):
    """Leads the lines of the right strip into the ones before the join, less and less outwards."""
    h, w, _ = p.shape
    rows = np.arange(h)
    shift = np.interp(rows, EDGES, STEPS)
    was = p.copy()
    for x in range(JOIN - 3, w):
        at = rows + shift * (1 - ramp(x, JOIN, JOIN + 85))
        t = ramp(x, JOIN - 4, JOIN + 4)
        for k in range(3):
            # The first columns after the join are a blend of both sides already.
            p[:, x, k] = was[:, x, k] * (1 - t) + np.interp(at, rows, was[:, max(x, JOIN + 7), k]) * t
    # The lowest of the slanting stripes are smeared there: they run on as they came.
    slope = 1.0
    for x in range(JOIN - 3, 1122):
        back = 60 * ((x - JOIN + 3) // 60 + 1)
        top = int(774 + (x - JOIN) * slope)
        for y in range(top, 881):
            if y < 872 + (x - JOIN) * slope:
                p[y, x] = was[int(round(y - back * slope)), x - back]
            elif x > 1036:
                p[y, x] = GROUND


# Which paint a place has, where the clouds had hidden it. Shapes in the pixels of each panel.
CREAM, GREEN, RED = range(3)


def box(x0, y0, x1, y1):
    return [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]


def both(points):
    return [points, [(2 * 571 - x, y) for x, y in points]]


KNOWN = {
    'poznan': [
        (GREEN, box(480, 310, 725, 490)), (GREEN, [(425, 880), (497, 800), (566, 873), (565, 882)]),
        (GREEN, [(565, 873), (633, 800), (704, 880), (565, 882)]), (GREEN, box(490, 876, 645, 965)),
        (RED, box(436, 484, 706, 804)),
    ],
    'wilno': [(CREAM, box(0, 0, 1130, 1700))] + [(GREEN, q) for shape in (
        [(385, 28), (450, 28), (520, 80), (560, 145), (573, 170), (573, 192), (510, 192), (506, 135), (478, 88),
         (440, 54), (385, 41)],
        [(10, 338), (30, 350), (60, 435), (110, 492), (170, 522), (230, 528), (230, 599), (170, 594),
         (90, 556), (40, 485), (10, 400)],
        [(228, 601), (226, 670), (165, 672), (100, 705), (62, 750), (38, 805), (10, 822), (14, 740),
         (45, 670), (115, 618), (180, 602)],
        [(400, 316), (420, 316), (423, 440), (298, 440), (302, 398), (350, 394), (384, 400), (376, 350)],
        [(278, 758), (408, 758), (408, 886), (372, 884), (358, 830), (366, 802), (320, 808), (282, 784)],
        [(8, 319), (12, 288), (58, 234), (108, 212), (124, 226), (100, 270), (52, 308)],
        [(14, 1172), (26, 1120), (70, 1070), (110, 1058), (122, 1075), (88, 1130), (45, 1165)],
    ) for q in both(shape)] + [
        (GREEN, [(572, 1076), (612, 1118), (572, 1160), (530, 1118)]),
        (GREEN, [(572, 1380), (604, 1440), (522, 1440), (540, 1395)]),
        (GREEN, [(452, 684), (694, 684), (680, 728), (462, 728)]), (RED, [(462, 729), (670, 729), (655, 779), (478, 779)]),
        (GREEN, [(494, 779), (648, 779), (630, 812), (608, 850), (535, 850), (512, 812)]),
        (RED, [(522, 955), (620, 955), (620, 1026), (592, 1030), (592, 1060), (552, 1060), (552, 1030), (522, 1026)]), (RED, box(548, 548, 614, 592)), (RED, box(655, 586, 684, 606)),
        (RED, [(582, 452), (606, 452), (606, 520), (588, 537), (572, 520)]), (RED, box(632, 669, 694, 685)),
    ],
    'end': [
        (GREEN, box(280, 30, 330, 262)), (GREEN, box(486, 30, 536, 262)), (GREEN, box(360, 1440, 456, 1514)),
    ],
}


def paint(path, out, name, seed):
    p = np.asarray(Image.open(path).convert('RGB')).astype(np.float32) / 255
    p = mirrored(p.copy(), name)
    h, w, _ = p.shape
    light = p.max(2)
    cover = ramp(light, 0.26, 0.43)
    # Specks of the plate are not paint.
    spots, _ = label(cover > 0.02)
    cover = np.where(np.bincount(spots.ravel())[spots] < 260, 0, cover)
    # Dust at the outer edge of the squared-up plate.
    cover[:, :5] = cover[:, -5:] = 0
    body = np.where(light > 0.40, 1.0, 0.0)
    near = lambda v, s: blur(v * body, s) / (blur(body, s) + 1e-4)
    # A thin stripe is read over more of its length than a leaf, or it turns green in places.
    r, g, _ = (near(p[..., k], 7) for k in range(3))
    # Blurred once more as a vote, so that one cloud cannot change the paint within a leaf.
    vote = lambda v, s: ramp(near(v, s), 0.42, 0.58)
    green = vote(ramp((g - r) / (g + 1e-3), 0.02, 0.07), 6)
    red = vote(ramp((r - g) / (r + 1e-3), 0.075, 0.11), 6) * (1 - green) * (name != 'end')
    for kind, shape in KNOWN[name]:
        here = inside(shape, p.shape)
        green = green * (1 - here) + (kind == GREEN) * here
        red = red * (1 - here) + (kind == RED) * here
    share = np.stack([1 - green - red, green, red], -1)
    tone = share @ PAINT
    # What is left of the photograph: broad wear, a tenth at the most.
    old = near(light, 26)
    wear = np.clip(old / (blur(old, 120) + 1e-3), 0.9, 1.08)
    rng = np.random.default_rng(seed)
    grain = 1 + 0.035 * blur(rng.standard_normal((h, w)), 0.8) * 2
    ground = GROUND * (1 + 0.10 * blur(rng.standard_normal((h, w)), 60)[..., None] * 60)
    c = cover[..., None]
    done = ground * (1 - c) + tone * wear[..., None] * c
    done = np.clip(done * grain[..., None], 0, 1)
    Image.fromarray((done * 255 + 0.5).astype(np.uint8)).save(out, quality=88, method=6)


if __name__ == '__main__':
    source, target = sys.argv[1:3]
    for i, name in enumerate(('poznan', 'wilno', 'end')):
        paint(f'{source}/polish-walk-{name}.webp', f'{target}/polish-walk-{name}.webp', name, i)
