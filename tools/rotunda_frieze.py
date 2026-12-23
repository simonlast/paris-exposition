"""Joseph Bernard's dancers round the salon of the Collectionneur, from his own plaster.

  python tools/rotunda_frieze.py work [nantes.jpg [panels of the patio]]

The frieze went with the house. The State's plaster of the same dance survives in Nantes
(CNAP, FNAC 3245, photograph nav-4D28255, 1000 pixels wide, public domain). A46723S and
A45579S, unrolled from the wall with their solved cameras, show which of its figures stood
where: every row of `panels` says so, with how sure it is. Four steps:

1. the plaster's photograph is sharpened (sculpture/sharpen.py's network),
2. Marigold reads which way each point faces, on stretches of the plaster (see `patio`),
3. the figures are laid on the three panels,
4. sculpture/relief.py finds the heights and sculpture/panel.py packs them, bent to the wall.

About eight minutes on four cores, one when the facing is there. Needs what sculpture/README.md lists.
"""
import subprocess
import sys
from pathlib import Path

import cv2
import numpy as np

tools = Path(__file__).resolve().parent
sys.path.insert(0, str(tools / 'sculpture'))
work = Path(sys.argv[1])
work.mkdir(exist_ok=True)

scale = 320  # cells to the metre
radius = 4.179  # of the wall, metres
tall = 608  # 1.9 m
cell = .0172 * scale  # one pixel of the plaster's photograph, from the width of the dancers
sharp = {}


def plaster(photo, a, b):
    """Columns a to b, sharpened, on the working grid."""
    from sharpen import sharpen
    if (a, b) not in sharp:
        c = cv2.cvtColor(sharpen(photo[28:166, a:b], 1), cv2.COLOR_BGR2GRAY)[48:494].astype('f4')
        c = cv2.resize(c, (int((b - a) * cell), tall), interpolation=cv2.INTER_CUBIC)
        sharp[a, b] = np.clip((c - c.mean()) / c.std() * 42 + 118, 0, 255)
    return sharp[a, b]


# Stretches of the plaster to read in one go, as columns of its photograph. The estimator is
# fickle: the same figure comes out round from one crop or seed and flat as paper from the
# next. These are the crops that worked, found by looking. What it read is kept in the
# project's files (sculpture/bernard/round), and a stretch that is there is not read again.
stretches = {'A': [(8, 190)], 'D': [(286, 340)], 'E': [(334, 400)], 'W': [(392, 462)], 'C': [(617, 692), (848, 978)]}

# The thread that rebuilt the same dance in the patio of A46160 found how to read the plaster
# crisply: one group at a time, at its raw tones and 704 pixels (tools/bernard). Its panels
# hold every group but W, so their facing is laid over these stretches when it is at hand:
# stretch, first column in it, panel, then size and place found by matching edges.
patio = {
    'A': [(8, 97, 'left', .645, -9, 5)],
    'D': [(286, 340, 'left', .655, 694, 16)],
    'E': [(334, 400, 'left', .65, 959, 13)],
    'C': [(617, 692, 'right', .66, 19, 6), (848, 978, 'right', .66, 432, 7)],
}


def borrow(folder):
    for key, spans in patio.items():
        way, at = np.load(work / f'{key}-facing.npy'), 0
        for a, b, panel, size, x, y in spans:
            n = np.load(Path(folder) / f'{panel}-panel.npz')['n'].astype('f4')
            wide = int((b - a) * cell)
            move = np.float32([[1 / size, 0, x / size], [0, 1 / size, (y - 45) / size]])
            way[:, at:at + wide] = cv2.warpAffine(n, move, (wide, tall), borderMode=cv2.BORDER_REPLICATE,
                                                  flags=cv2.INTER_AREA | cv2.WARP_INVERSE_MAP)
            at += wide
        np.save(work / f'{key}-facing.npy', way)


# From, to (degrees round the salon, east to west), then for each group: its stretch, its first
# and last column, a column and the angle it stands at, and an outline (column, row) if a
# neighbour has to be left out.
panels = {
    'left': (-71, -25.2, [
        # Two women standing here in A46723S. These two come nearest, but may not be the same. Half
        # heads behind them, which can't be read, are left out.
        ('W', 400, 452, 434, -47.6,
         [(409, 45), (420.5, 45), (420.5, 140), (427, 155), (428.5, 45), (451, 45), (452, 608), (405.6, 608),
          (404.7, 540), (403.8, 350), (401, 230), (403.3, 165), (407.4, 140), (406.5, 100)]),
        # Inferred. Both plates hide or blur this end. The plaster begins with this group. The
        # women stand before its last figure.
        ('A', 11, 95, 10.5, -70.6, [(8, 0), (97, 0), (97, 385), (83, 385), (75, 400), (73, 608), (8, 608)]),
        # A crouching child: head, bent back and foot in A46723S.
        ('C', 902, 944, 940, -37.0,
         [(903, 470), (910, 420), (938, 420), (947, 500), (947, 608), (900, 608)]),
        # Sure in both plates.
        ('C', 850, 898, 872, -32.0, [(874, 40), (890, 40), (889, 200), (893, 608), (849, 608), (846, 250), (864, 130)]),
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


# Size and seed that worked for a stretch, where they are not 1024 and 1.
tried = {'W': (704, 2)}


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
quiet = {'left': [[(x + 414, y) for x, y in pits], [(755, 150), (809, 150), (809, 608), (755, 608)]], 'right': [pits]}


def cut(w):
    keep = np.zeros(w.shape, 'u1')
    for line in edges.values():
        cv2.fillPoly(keep, [np.int32(line)], 255)
    # The corners between the traced points are rounded off.
    return np.uint8(cv2.GaussianBlur(keep, (0, 0), 5) > 127) * 255


def dress(name):
    """Cut edges and the tooled ground, on the heights that relief.py found."""
    done = dict(np.load(work / f'{name}.npz'))
    h, bare = done['h'], 1 - cv2.imread(str(work / f'{name}-mask.png'), 0).astype('f4') / 255
    more = np.zeros_like(h)
    if name == 'middle':
        body = cv2.GaussianBlur(cut(h).astype('f4') / 255, (0, 0), 1.3)
        more += .011 * body
        bare = 1 - body
    # The plaster's own ground is worked all over with a small tool, as the right panel shows where
    # it was laid whole. The bare ground gets the same: shallow facets about 3 cm wide, each
    # with its own slant. Their places are ours. Even noise reads as orange peel here.
    from scipy.spatial import cKDTree
    dice = np.random.default_rng(1925)
    high, wide = h.shape
    seeds = dice.random((high * wide // 75, 2)) * [high, wide]
    y, x = np.mgrid[:high, :wide].astype('f4')
    near = cKDTree(seeds).query(np.dstack([y, x]).reshape(-1, 2))[1].reshape(h.shape)
    slant = dice.uniform(-.16, .16, (len(seeds), 2))
    facets = ((y - seeds[near, 0]) * slant[near, 0] + (x - seeds[near, 1]) * slant[near, 1]) / scale
    more += cv2.GaussianBlur(facets.astype('f4'), (0, 0), 2) * bare
    done['h'] = (h + more).astype('f4')
    dy, dx = np.gradient(more * scale)
    n = done['n'] / done['n'][..., 2:]
    n[..., 0] -= dx
    n[..., 1] += dy
    done['n'] = (n / np.linalg.norm(n, axis=2, keepdims=True)).astype('f4')
    np.savez(work / f'{name}.npz', **done)


def facing(names):
    import torch
    from diffusers import MarigoldNormalsPipeline
    from PIL import Image
    pipe = MarigoldNormalsPipeline.from_pretrained('prs-eth/marigold-normals-v1-1', use_safetensors=True,
                                                   torch_dtype=torch.float32)
    for name in names:
        im = cv2.imread(str(work / f'{name}-flat.png'))
        with torch.no_grad():
            n = pipe(Image.fromarray(im[..., ::-1].copy()), num_inference_steps=4, processing_resolution=tried.get(name, (1024, 1))[0],
                     generator=torch.Generator().manual_seed(tried.get(name, (1024, 1))[1])).prediction[0]
        np.save(work / f'{name}-facing.npy', cv2.resize(np.asarray(n).astype('f4'), im.shape[1::-1]))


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
    if len(sys.argv) > 2:
        photo = cv2.imread(sys.argv[2])
        for key, spans in stretches.items():
            cv2.imwrite(str(work / f'{key}-flat.png'), cv2.cvtColor(
                np.uint8(np.hstack([plaster(photo, a, b) for a, b in spans])), cv2.COLOR_GRAY2BGR))
        facing([key for key in stretches if not (work / f'{key}-facing.npy').exists()])
    if len(sys.argv) > 3:
        borrow(sys.argv[3])
    for name, (a0, a1, groups) in panels.items():
        wide = lay(name, a0, a1, groups)
        run = lambda *a: subprocess.run([sys.executable, *map(str, a)], check=True, cwd=tools / 'sculpture')
        out = (work / name).resolve()
        run('relief.py', 'again', f'{out}.npz', '--quad', 0, '--size', f'{wide},{tall}', '--metres', wide / scale,
            '--again', '--mask', f'{out}-mask.png', '--light', '0.8,0.3', '--ledge', 1.2, '--broad', .12, '--fine', 1.2, '--wide', 26)
        dress(name)
        # The panels lie 3 cm behind the wall and the figures come out to its edge strips.
        run('panel.py', f'{out}.npz', tools.parent / f'public/sculpture/bernard-round-{name}', '--faces', 40000, '--far', 3000,
            '--map', 1536, '--depth', .55 if name == 'middle' else .65, '--back', .004, '--bend', radius - .03)
