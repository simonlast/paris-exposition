"""Joseph Bernard's dancers round the salon of the Collectionneur, from his own plasters.

  python tools/rotunda_frieze.py work photos [left,middle,right]

The frieze went with the house. The State's plaster of the same dance survives in Nantes
(CNAP, FNAC 3245) and a second cast of its middle in the Musee d'Art moderne de Paris (AMS 20).
A46723S and A45579S, unrolled from the wall with their solved cameras, show which figure stood
where: every row of `panels` says so, with how sure it is. `photos` is the project's folder
sculpture/bernard: the museums' photographs, all public domain, and what is kept of the first
round (round/). Its folder close/ keeps the readings, which take half a minute each.

1. `reads`: each group is sharpened (sculpture/sharpen.py) and Marigold reads which way every
   point faces. It is fickle: the same figure comes out carved from one crop or seed and as an
   empty sheet from the next. What helps is a figure that fills the crop from head to foot, no
   frame or white margin, 700 pixels, and full contrast for a pale photograph. The rows below
   are those that worked, found by looking.
2. `compose`: the readings are laid over the stretches of the Nantes photograph, which gives
   the places. In that photograph a face is seven pixels wide. Where no other shows it, the face
   is one of Bernard's own from the Paris cast, turned to fit: see `faces`.
3. `lay`: the figures go on the three panels.
4. sculpture/relief.py finds the heights and sculpture/panel.py packs them, bent to the wall.
"""
import subprocess
import sys
from pathlib import Path

import cv2
import numpy as np

tools = Path(__file__).resolve().parent
sys.path.insert(0, str(tools / 'sculpture'))
work, photos = Path(sys.argv[1]).resolve(), Path(sys.argv[2])
work.mkdir(exist_ok=True)

scale = 320  # cells to the metre
radius = 4.179  # of the wall, metres
tall = 608  # 1.9 m
cell = .0172 * scale  # one column of the Nantes photograph, from the width of the dancers
row = tall / 111.5  # one row of it. Row 40 is the top of the relief

# Stretches of the Nantes photograph (nav-4D28255), as columns.
stretches = {'A': [(8, 190)], 'D': [(286, 340)], 'E': [(334, 400)], 'W': [(392, 462)], 'C': [(617, 692), (848, 978)]}

# Name: photograph, left, top, right, bottom, full contrast, seed. nantes is the whole plaster from
# the front, slant the same from its left end, close and paris the middle of the Paris cast.
reads = {
    'women': ('paris', 70, 45, 300, 455, True, 1),
    'heads704': ('paris', 80, 60, 300, 280, True, 1), 'heads512': ('paris', 80, 60, 300, 280, True, 1),
    'bowed': ('paris', 600, 65, 820, 285, True, 1), 'couple': ('close', 0, 0, 1000, 829, False, 1),
    'musicians': ('slant', 0, 0, 267, 354, True, 2),
    'fiddler': ('nantes', 885, 42, 985, 158, False, 2),
    'dancer': ('nantes', 836, 45, 908, 155, False, 2),
    'cymbals': ('nantes', 330, 45, 402, 155, False, 4), 'veil': ('nantes', 284, 45, 344, 155, False, 3),
}
files = {'paris': 'nav-3Y16493.jpg', 'close': 'nav-3Y16494.jpg', 'nantes': 'nav-4D28255.jpg', 'slant': 'nav-4D18166.jpg'}


def straight(img):
    """The left end of the plaster as from the front, three cells to a column and row of the Nantes
    photograph, from column 20 and row 40. A pilaster hides the first columns."""
    corners = np.float32([(63, 137.3), (926.5, 397.4), (937, 504.8), (48.5, 466.9)])
    flat = np.float32([(13.5, 10.5), (2947.5, 10.5), (2947.5, 343.5), (13.5, 343.5)])
    return cv2.warpPerspective(img, cv2.getPerspectiveTransform(corners, flat), (570, 354), flags=cv2.INTER_AREA)


def boost(img):
    g = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY).astype('f4')
    lo, hi = np.percentile(g, [1, 99.5])
    return cv2.cvtColor(np.uint8(np.clip((g - lo) / (hi - lo), 0, 1) ** 1.3 * 235 + 10), cv2.COLOR_GRAY2BGR)


def read():
    left = [k for k in reads if not (photos / f'close/{k}.npy').exists()]
    if not left:
        return
    import torch
    from diffusers import MarigoldNormalsPipeline
    from PIL import Image
    from sharpen import sharpen
    pipe = MarigoldNormalsPipeline.from_pretrained('prs-eth/marigold-normals-v1-1', use_safetensors=True,
                                                   torch_dtype=torch.float32)
    for k in left:
        name, x0, y0, x1, y1, full, seed = reads[k]
        img = cv2.imread(str(photos / files[name]))
        img = (straight(img) if name == 'slant' else img)[y0:y1, x0:x1]
        if name != 'close':
            img = sharpen(img, 1)
        if full:
            img = boost(img)
        with torch.no_grad():
            n = pipe(Image.fromarray(img[..., ::-1].copy()), num_inference_steps=4,
                     processing_resolution={'heads512': 512, 'couple': 768}.get(k, 704),
                     generator=torch.Generator().manual_seed(seed)).prediction[0]
        (photos / 'close').mkdir(exist_ok=True)
        np.save(photos / f'close/{k}.npy', cv2.resize(np.asarray(n).astype('f4'), img.shape[1::-1]))


# Faces of the Paris cast: reading, where in it.
looks = {'front': ('heads512', (745, 225)), 'profile': ('heads512', (512, 212)), 'down': ('heads704', (311, 222)),
         'bowed': ('bowed', (440, 255)), 'straight': ('bowed', (345, 285)), 'leaning': ('couple', (484, 214))}
# Stretch, look, where on it, size, turn to the left in degrees, mirrored, half axes and tilt of the
# oval. Inferred: which way each head turns is Bernard's, the features are those of another
# figure of his.
faces = [
    ('C', 'bowed', (121, 128), .34, 0, False, (17, 22), 20), ('C', 'down', (794, 122), .27, -2, True, (12, 17), 4),
    ('C', 'down', (749, 113), .26, -2, True, (11, 16), 4), ('C', 'down', (1003, 250), .29, -6, True, (14, 19), 8),
    ('A', 'straight', (197, 95), .42, 0, True, (17, 24), 0), ('A', 'profile', (172, 97), .36, -4, False, (17, 24), 4),
    ('A', 'down', (274, 80), .36, 16, False, (17, 23), -6), ('A', 'front', (429, 438), .26, -20, False, (14, 17), 20),
    ('A', 'front', (149, 334), .23, -6, False, (12, 15), 6),
    ('D', 'profile', (241, 107), .34, -8, False, (17, 22), 8), ('D', 'leaning', (173, 124), .42, 24, False, (21, 27), -8),
    ('E', 'down', (68, 116), .34, 8, False, (16, 21), -8), ('E', 'leaning', (163, 117), .42, 8, False, (20, 26), 10),
    ('E', 'front', (229, 131), .36, 0, False, (18, 22), 20),
]


def compose():
    way, tone = {}, {}
    for k in stretches:
        n = np.load(photos / f'round/{k}-facing.npy').astype('f4')
        way[k] = n / np.linalg.norm(n, axis=2, keepdims=True)
        tone[k] = cv2.imread(str(photos / f'round/{k}-flat.png'), 0).astype('f4')
    got = {k: np.load(photos / f'close/{k}.npy').astype('f4') for k in reads}

    def put(key, n, move, area, soft):
        high, wide = tone[key].shape
        over = cv2.warpAffine(n, np.float32(move), (wide, high), flags=cv2.INTER_AREA, borderMode=cv2.BORDER_REPLICATE)
        area = cv2.GaussianBlur(area, (0, 0), soft)[..., None]
        way[key] = way[key] * (1 - area) + over * area
        # The light differs from photograph to photograph, so no shading is read there.
        tone[key] = tone[key] * (1 - area[..., 0]) + 118 * area[..., 0]

    def band(key, a, b):
        area = np.zeros(tone[key].shape, 'f4')
        area[:, int(a):int(b)] = 1
        return area

    def nantes(key, name, a, b, soft=5, within=None):
        at = 0
        for c, d in stretches[key]:
            if c <= a <= d:
                break
            at += int((d - c) * cell)
        _, x0, y0, *_ = reads[name]
        area = band(key, (a - c) * cell + at, (b - c) * cell + at)
        if within:
            area *= cv2.fillPoly(band(key, 0, 0), [np.int32([within])], 1)
        put(key, got[name], [[cell / 4, 0, (x0 - c) * cell + at], [0, row / 4, (y0 - 40) * row]], area, soft)

    put('A', got['musicians'], [[cell / 12, 0, 12 * cell], [0, row / 12, 0]], band('A', 15.2 * cell, 93 * cell), 3)
    # The two standing women of the Paris cast, on the same two in Nantes.
    sx, sy, x, y = .4, .38, -6.2, 3
    put('W', got['women'], [[sx, 0, x], [0, sy, y]], band('W', 0, 999), 4)
    for name, u, v, a, b in (('heads512', 455, 190, 95, 115), ('heads704', 265, 440, 160, 360),
                             ('heads512', 745, 430, 150, 350)):
        area = band('W', 0, 0)
        cv2.ellipse(area, (int(x + (40 + u) * sx), int(y + (60 + v) * sy)), (int(a * sx), int(b * sy)), 0, 0, 360, 1, -1)
        put('W', got[name], [[sx, 0, x + 40 * sx], [0, sy, y + 60 * sy]], area, 3)
    # Here the first round read the gowns, the group behind and the seat better. New are the last
    # dancer with her cloth, and the fiddle.
    nantes('C', 'dancer', 854, 904, 3, [(697, 0), (697, 120), (714, 130), (714, 215), (690, 235), (690, 608), (0, 608), (0, 0)])
    nantes('C', 'fiddler', 902, 978, 3, [(850, 262), (985, 262), (985, 300), (930, 306), (900, 306), (850, 300)])
    nantes('E', 'cymbals', 334, 400)
    nantes('D', 'veil', 286, 340)
    for key, look, at, size, turn, mirror, axes, tilt in faces:
        name, src = looks[look]
        n = got[name]
        if mirror:
            n, src = n[:, ::-1] * np.float32([-1, 1, 1]), (n.shape[1] - 1 - src[0], src[1])
        c, s = np.cos(np.radians(turn)), np.sin(np.radians(turn))
        n = np.dstack([c * n[..., 0] - s * n[..., 1], s * n[..., 0] + c * n[..., 1], n[..., 2]])
        move = size * np.float32([[c, s], [-s, c]])
        area = band(key, 0, 0)
        cv2.ellipse(area, at, axes, tilt, 0, 360, 1, -1)
        put(key, n, np.column_stack([move, np.float32(at) - move @ np.float32(src)]), area, 3)
    for k in ('D', 'E'):
        tone[k][:] = 118
    for k in stretches:
        np.save(work / f'{k}-facing.npy', way[k] / np.linalg.norm(way[k], axis=2, keepdims=True))
        cv2.imwrite(str(work / f'{k}-flat.png'), cv2.cvtColor(np.uint8(np.clip(tone[k], 0, 255)), cv2.COLOR_GRAY2BGR))


# From, to (degrees round the salon, east to west), then for each group: its stretch, its first
# and last column, a column and the angle it stands at, and an outline (column, row) if a
# neighbour has to be left out.
panels = {
    'left': (-71, -25.2, [
        # Two women standing here in A46723S. These two come nearest, but may not be the same. With
        # them comes the woman behind, as in both plasters.
        ('W', 400, 452, 434, -47.6,
         [(401, 608), (401.5, 200), (404, 150), (405.5, 80), (410, 60), (416, 54), (423, 56), (428, 54), (433, 62), (435.5, 90),
          (437.5, 80), (442, 58), (449, 50), (455, 56), (458, 75), (458, 125), (452, 140), (449, 155), (448.7, 262), (452, 300), (452, 608)]),
        # Inferred. Both plates hide or blur this end. The plaster begins with this group. The
        # women stand before its last figure.
        ('A', 11, 95, 20.5, -70.6, [(23.3, 608), (23.3, 190), (25.5, 150), (25, 90), (28, 55), (35, 40),
          (42, 30), (48, 36), (55, 34), (62, 58), (66, 58), (69, 42), (74, 36), (80, 45), (84, 80), (97, 110), (97, 385), (83, 385), (75, 400), (73, 608)]),
        # A crouching child: head, bent back and foot in A46723S.
        ('C', 902, 944, 940, -37.0,
         [(903, 470), (910, 420), (938, 420), (947, 500), (947, 608), (900, 608)]),
        # Sure in both plates.
        ('C', 850, 898, 872, -32.7,
         [(872, 40), (896, 40), (899, 85), (903, 122), (903.5, 150), (901.5, 215), (896, 330), (896, 608), (846, 608), (846, 180), (862, 130)]),
    ]),
    'middle': (-23.2, 23.2, [
        # The child with raised arms: head, arm and side in A46723S.
        ('A', 74, 98, 79, -21.3, [(76, 372), (95, 372), (97, 470), (96, 608), (72, 608), (73, 480)]),
        # Sure in both plates.
        ('E', 336, 399, 335, -3.0, [(336, 0), (396, 0), (396, 608), (336, 608)]),
        ('D', 287, 338, 335, -3.0, [(290, 0), (338, 0), (338, 608), (290, 608)]),
        # Children on the ground: bent back, head and foot in A46723S. A cloth hangs over them there. Reading
        # its folds from that plate gave a smudge, so it is left out.
        ('C', 900, 945, 906, 13.1, [(904, 480), (911, 415), (938, 415), (945, 490), (945, 608), (902, 608)]),
    ]),
    'right': (25.2, 71, [
        # Sure in A46723S.
        ('C', 617, 692, 650, 32.3, None),
        # Inferred from the order of the plaster. La Construction moderne shows a crowd here.
        ('C', 848, 978, 975, 70.8, None),
    ]),
}


# Outlines on the middle panel, in cells, traced from the plaster. The group stands beside
# bare wall on both sides here, so its edge is cut, not faded.
edges = {
    'dancers': [(330, 95), (350, 82), (370, 76), (395, 84), (404, 76), (420, 66), (440, 60), (470, 66), (500, 80), (514, 88),
                (535, 88), (560, 90), (574, 106), (582, 100), (600, 85), (640, 80), (665, 90), (674, 100), (690, 90), (706, 87),
                (724, 95), (726, 80), (735, 60), (750, 48), (772, 47), (783, 60), (786, 76), (797, 78), (806, 95), (806, 112),
                (800, 130), (790, 160), (775, 190), (758, 200), (770, 235), (784, 262), (786, 280), (768, 286), (745, 262),
                (722, 232), (716, 238), (735, 260), (757, 292), (765, 330), (766, 360), (768, 390), (778, 418), (780, 445),
                (766, 470), (752, 490), (742, 505), (735, 530), (722, 560), (710, 590), (718, 608), (262, 608), (250, 595),
                (235, 565), (222, 520), (226, 490), (240, 470), (255, 455), (275, 430), (295, 400), (302, 366), (305, 350),
                (318, 335), (325, 310), (316, 290), (292, 311), (278, 306), (270, 285), (268, 262), (272, 240), (278, 215),
                (285, 205), (300, 200), (302, 180), (320, 168), (338, 163), (325, 150), (317, 140), (314, 125), (325, 110)],
    'veil': [(228, 90), (245, 76), (262, 76), (290, 96), (310, 110), (302, 135), (322, 162), (306, 165), (300, 172), (282, 196),
             (268, 207), (258, 220), (248, 205), (240, 175), (233, 130)],
    'child': [(48, 400), (58, 390), (80, 392), (82, 402), (100, 425), (108, 415), (110, 385), (104, 378), (118, 382), (124, 398),
              (122, 412), (128, 430), (131, 455), (125, 480), (119, 500), (120, 530), (122, 560), (115, 578), (128, 590), (135, 608),
              (24, 608), (8, 600), (12, 580), (30, 560), (55, 550), (62, 555), (68, 540), (66, 480), (60, 484), (42, 468),
              (34, 450), (40, 430)],
    'children': [(870, 450), (880, 432), (905, 428), (912, 430), (925, 420), (940, 418), (955, 430), (958, 440), (975, 430),
                 (990, 432), (1005, 440), (1008, 455), (1015, 465), (1018, 480), (1025, 500), (1028, 530), (1030, 570),
                 (1025, 595), (1015, 608), (832, 608), (830, 590), (838, 565), (850, 555), (862, 552), (858, 530), (856, 500),
                 (862, 482), (878, 480), (868, 465)],
}


# Ground behind the last dancer that the estimator read as pits, on the right panel, and the elbow of
# a neighbour beside her on the left one.
pits = [(393, 28), (649, 28), (641, 63), (624, 97), (599, 71), (565, 60), (515, 92), (528, 147), (466, 227), (399, 302), (397, 202)]
quiet = {'left': [[(x + 414, y) for x, y in pits], [(755, 150), (809, 150), (809, 608), (755, 608)]], 'right': [pits, [(150, 28), (300, 28), (300, 62), (262, 100), (245, 95), (215, 125), (195, 140), (180, 105), (165, 80), (130, 66)],
                         [(0, 28), (150, 28), (110, 66), (80, 72), (60, 62), (0, 62)]]}


def cut(w):
    keep = np.zeros(w.shape, 'u1')
    for line in edges.values():
        cv2.fillPoly(keep, [np.int32(line)], 255)
    # The corners between the traced points are rounded off.
    return np.uint8(cv2.GaussianBlur(keep, (0, 0), 5) > 127) * 255


def dress(name):
    """Cut edges and quiet ground, on the heights that relief.py found."""
    done = dict(np.load(work / f'{name}.npz'))
    h, bare = done['h'], 1 - cv2.imread(str(work / f'{name}-mask.png'), 0).astype('f4') / 255
    more = np.zeros_like(h)
    if name == 'middle':
        body = cv2.GaussianBlur(cut(h).astype('f4') / 255, (0, 0), 1.3)
        more += .011 * body
        bare = 1 - body
    # The plaster's own ground is worked all over with a tool too small to read here. Facets and even noise
    # both looked like orange peel in raking sun, so the bare ground only swells a little, as a wall
    # smoothed by hand. The swells are ours.
    dice = np.random.default_rng(1925)
    def swell(size, high):
        g = cv2.GaussianBlur(dice.normal(size=h.shape).astype('f4'), (0, 0), size)
        return g * high / g.std()

    waves = swell(22, .0011) + swell(7, .00035)
    more += waves * bare
    # Along a steep edge every row of cells ends a little elsewhere, which shows as teeth from the side.
    calm = cv2.GaussianBlur(h, (0, 0), 2.2)
    dy, dx = np.gradient(calm * scale)
    steep = cv2.GaussianBlur(np.clip(np.hypot(dx, dy) - .7, 0, 1).astype('f4'), (0, 0), 2)
    done['h'] = (h + (calm - h) * steep + more).astype('f4')
    dy, dx = np.gradient(more * scale)
    n = done['n'] / done['n'][..., 2:]
    n[..., 0] -= dx
    n[..., 1] += dy
    done['n'] = (n / np.linalg.norm(n, axis=2, keepdims=True)).astype('f4')
    np.savez(work / f'{name}.npz', **done)


def lay(name, a0, a1, groups):
    wide = int(np.radians(a1 - a0) * radius * scale)
    n, v, w = np.zeros((tall, wide, 3), 'f4'), np.zeros((tall, wide), 'f4'), np.zeros((tall, wide), 'f4')
    for key, x0, x1, column, angle, outline in groups:
        # A stretch in two parts lies in one picture, the parts edge to edge.
        at = 0
        for a, b in stretches[key]:
            if a <= x0 and x1 <= b + 2:
                break
            at += int((b - a) * cell)
        view = cv2.imread(str(work / f'{key}-flat.png'), 0).astype('f4')
        way = np.load(work / f'{key}-facing.npy')
        put = lambda x: (x - a) * cell + at
        move = np.float32([[1, 0, np.radians(angle - a0) * radius * scale - put(column)], [0, 1, 0]])
        shift = lambda q: cv2.warpAffine(q, move, (wide, tall))
        keep = np.zeros(view.shape, 'u1')
        corners = outline or [(x0, 0), (x1, 0), (x1, tall), (x0, tall)]
        cv2.fillPoly(keep, [np.int32([(put(x), y) for x, y in corners])], 255)
        # A stretch laid whole fades into the plain ground at both ends, so no square edge shows.
        soft = 6 if outline else 14
        if not outline:
            keep[:, :int(put(x0)) + 20] = keep[:, int(put(x1)) - 20:] = 0
        keep = shift(cv2.GaussianBlur(keep.astype('f4') / 255, (0, 0), soft))
        # The plaster's own frame at the top.
        keep[:28] = 0
        keep[28:42] *= np.linspace(0, 1, 14, dtype='f4')[:, None]
        for line in quiet.get(name, []) if key == 'C' and x0 != 902 else []:
            hush = np.zeros(keep.shape, 'u1')
            cv2.fillPoly(hush, [np.int32(line)], 255)
            keep *= 1 - cv2.GaussianBlur(hush.astype('f4') / 255, (0, 0), 3)
        if name == 'middle':
            keep *= cv2.GaussianBlur(cv2.dilate(cut(w), np.ones((15, 15))).astype('f4') / 255, (0, 0), 1.5)
        keep *= 1 - w
        n, v, w = n + shift(way) * keep[..., None], v + shift(view) * keep, w + keep
    n[..., 2] += 1 - w
    np.save(work / f'{name}-facing.npy', n)
    cv2.imwrite(str(work / f'{name}-flat.png'), cv2.cvtColor(np.uint8(np.clip(v + 118 * (1 - w), 0, 255)), cv2.COLOR_GRAY2BGR))
    cv2.imwrite(str(work / f'{name}-mask.png'), np.uint8(np.clip(w * 255, 0, 255)))
    return wide


if __name__ == '__main__':
    read()
    compose()
    for name in sys.argv[3].split(',') if len(sys.argv) > 3 else panels:
        wide = lay(name, *panels[name])
        run = lambda *a: subprocess.run([sys.executable, *map(str, a)], check=True, cwd=tools / 'sculpture')
        out = work / name
        run('relief.py', 'again', f'{out}.npz', '--quad', 0, '--size', f'{wide},{tall}', '--metres', wide / scale,
            '--again', '--mask', f'{out}-mask.png', '--light', '0.8,0.3', '--ledge', 1.2, '--broad', .12, '--fine', .5, '--wide', 26)
        dress(name)
        # The panels lie 3 cm behind the wall and the figures come out to its edge strips.
        run('panel.py', f'{out}.npz', tools.parent / f'public/sculpture/bernard-round-{name}', '--faces', 60000, '--far', 3000,
            '--map', 1536, '--depth', .7 if name == 'middle' else .65, '--back', .004, '--bend', radius - .03)
