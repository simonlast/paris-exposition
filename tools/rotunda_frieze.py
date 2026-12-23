"""Joseph Bernard's dancers round the salon of the Collectionneur, from his own plaster.

  python tools/rotunda_frieze.py work [nantes.jpg]

The frieze went with the house. The State's plaster of the same dance survives in Nantes
(CNAP, FNAC 3245, photograph nav-4D28255, 1000 pixels wide, public domain). A46723S and
A45579S, unrolled from the wall with their solved cameras, show which of its figures stood
where: every row of `panels` says so, with how sure it is. Four steps:

1. the plaster's photograph is sharpened (sculpture/sharpen.py's network),
2. Marigold reads which way each point faces, on whole stretches of the plaster, because a
   figure cut out and laid on an empty ground mostly comes out flat,
3. the figures are laid on the three panels,
4. sculpture/relief.py finds the heights and sculpture/panel.py packs them, bent to the wall.

About eight minutes on four cores. Needs what sculpture/README.md lists.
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
stretches = {'A': [(8, 190)], 'D': [(286, 340)], 'E': [(334, 400)], 'W': [(408, 460)], 'C': [(617, 692), (848, 978)]}

# Marigold leaves the group in A flat from every crop and seed tried (log/2026-12-23-bernards-frieze.md),
# so its bodies are traced from the plaster instead, back to front: how far the part comes
# forward and how round it is, both in cells, then its outline as column, row in A-flat.png.
traced = [
    (2, 14, [(168, 85), (180, 66), (205, 61), (224, 74), (227, 100), (218, 140), (204, 136), (200, 104), (185, 100)]),
    (2, 16, [(230, 80), (250, 61), (278, 60), (297, 78), (300, 120), (284, 150), (258, 146), (250, 120), (234, 110)]),
    (3, 13, [(100, 175), (142, 150), (188, 158), (212, 172), (212, 262), (172, 290), (166, 335), (128, 318), (98, 350), (93, 330), (97, 200)]),
    (6, 16, [(113, 104), (130, 84), (160, 79), (182, 96), (186, 122), (172, 146), (142, 147), (118, 138)]),
    (9, 10, [(120, 190), (134, 181), (152, 190), (163, 243), (196, 212), (208, 176), (228, 170), (220, 218), (196, 262), (172, 279), (152, 268)]),
    (3, 15, [(284, 165), (308, 144), (346, 138), (378, 182), (402, 182), (440, 190), (454, 230), (446, 310), (408, 384), (374, 400), (352, 330), (340, 262), (302, 250), (287, 210)]),
    (7, 17, [(324, 108), (346, 74), (372, 63), (400, 76), (414, 108), (396, 134), (366, 142), (342, 124), (324, 134)]),
    (9, 9, [(334, 250), (346, 226), (364, 221), (374, 200), (392, 196), (398, 216), (384, 246), (346, 261)]),
    (8, 9, [(406, 182), (430, 180), (440, 196), (438, 208), (420, 207)]),
    (8, 15, [(178, 300), (206, 283), (250, 272), (254, 368), (240, 404), (182, 422), (170, 345)]),
    (9, 20, [(174, 424), (232, 402), (300, 414), (345, 424), (369, 446), (357, 555), (340, 640), (238, 640), (226, 500), (204, 482), (176, 470)]),
    (13, 17, [(208, 258), (236, 226), (264, 217), (290, 230), (299, 256), (286, 290), (268, 294), (254, 274), (212, 280)]),
    (15, 11, [(184, 316), (206, 306), (224, 318), (240, 364), (286, 362), (304, 334), (332, 314), (344, 338), (330, 356), (268, 394), (236, 398), (214, 376)]),
    (14, 8, [(266, 400), (338, 396), (360, 372), (371, 380), (366, 400), (338, 410), (292, 416)]),
    (5, 13, [(92, 372), (104, 352), (164, 362), (165, 440), (160, 460), (124, 468), (134, 506), (120, 522), (106, 502), (76, 436), (76, 406), (94, 402)]),
    (9, 10, [(118, 334), (134, 324), (150, 336), (150, 362), (134, 376), (120, 362)]),
    (9, 8, [(94, 356), (106, 352), (116, 372), (116, 400), (102, 406), (92, 390)]),
    (10, 11, [(116, 430), (134, 412), (162, 420), (163, 456), (126, 466)]),
]


def trace(view):
    shape = view.shape
    height = np.zeros(shape, 'f4')
    for forward, round_, outline in traced:
        inside = np.zeros((shape[0] + 60, shape[1]), 'u1')
        cv2.fillPoly(inside, [np.int32(outline)], 1)
        inside = np.uint8(cv2.GaussianBlur(inside.astype('f4'), (0, 0), 6) > .47)
        away = np.minimum(cv2.distanceTransform(inside, cv2.DIST_L2, 5)[:shape[0]], round_)
        body = forward * .5 + .8 * np.sqrt(np.maximum(round_ ** 2 - (round_ - away) ** 2, 0))
        height = np.where(away > 0, np.maximum(body, height * .5), height)
    height = cv2.GaussianBlur(height, (0, 0), 3)
    down, along = np.gradient(height)
    # Faces, hair and folds from the shading: the plaster was lit from the lower right.
    fine = cv2.GaussianBlur(view, (0, 0), 1.2) - cv2.GaussianBlur(view, (0, 0), 14)
    fine = np.clip(fine / 45, -1, 1) * cv2.GaussianBlur(np.float32(height > 0), (0, 0), 3)
    way = np.dstack([-along + .55 * fine, down - .3 * fine, np.ones(shape, 'f4')])
    return (way / np.linalg.norm(way, axis=2, keepdims=True)).astype('f4')


# From, to (degrees round the salon, east to west), then for each group: its stretch, its first
# and last column, a column and the angle it stands at, and an outline (column, row) if a
# neighbour has to be left out.
panels = {
    'left': (-71, -25.2, [
        # Inferred. Both plates hide or blur this end. The plaster begins with this group.
        ('A', 11, 95, 10.5, -70.6, [(8, 0), (97, 0), (97, 385), (83, 385), (75, 400), (73, 608), (8, 608)]),
        # Two women standing here in A46723S. These two come nearest, but may not be the same.
        ('W', 410, 457, 434, -47.6, None),
        # A crouching child: head, bent back and foot in A46723S.
        ('C', 902, 944, 940, -37.0,
         [(903, 470), (910, 420), (938, 420), (947, 500), (947, 608), (900, 608)]),
        # Sure in both plates.
        ('C', 850, 898, 872, -32.0, [(852, 0), (890, 0), (889, 200), (893, 608), (849, 608), (847, 250)]),
    ]),
    'middle': (-23.2, 23.2, [
        # The child with raised arms: head, arm and side in A46723S.
        ('A', 74, 98, 79, -21.3, [(76, 372), (95, 372), (97, 470), (96, 608), (72, 608), (73, 480)]),
        # Sure in both plates.
        ('E', 336, 399, 335, -3.0, None),
        ('D', 287, 338, 335, -3.0, None),
        # Children on the ground: bent back, head and foot in A46723S. A veil over them can't be read.
        ('C', 900, 945, 906, 13.1, [(904, 480), (911, 415), (938, 415), (945, 490), (945, 608), (902, 608)]),
    ]),
    'right': (25.2, 71, [
        # Sure in A46723S.
        ('C', 617, 692, 650, 32.3, None),
        # Inferred from the order of the plaster. La Construction moderne shows a crowd here.
        ('C', 848, 978, 975, 70.8, None),
    ]),
}


def facing(names):
    import torch
    from diffusers import MarigoldNormalsPipeline
    from PIL import Image
    pipe = MarigoldNormalsPipeline.from_pretrained('prs-eth/marigold-normals-v1-1', use_safetensors=True,
                                                   torch_dtype=torch.float32)
    for name in names:
        im = cv2.imread(str(work / f'{name}-flat.png'))
        with torch.no_grad():
            n = pipe(Image.fromarray(im[..., ::-1].copy()), num_inference_steps=4, processing_resolution=1024,
                     generator=torch.Generator().manual_seed(1)).prediction[0]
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
        way = trace(view) if outline and key == 'A' and x0 == 11 else np.load(work / f'{key}-facing.npy')
        put = lambda x: (x - a) * cell + at
        move = np.float32([[1, 0, np.radians(angle - a0) * radius * scale - put(column)], [0, 1, 0]])
        shift = lambda q: cv2.warpAffine(q, move, (wide, tall))
        keep = np.zeros(view.shape, 'u1')
        corners = outline or [(x0, 0), (x1, 0), (x1, tall), (x0, tall)]
        cv2.fillPoly(keep, [np.int32([(put(x), y) for x, y in corners])], 255)
        keep = shift(cv2.GaussianBlur(keep.astype('f4') / 255, (0, 0), 6))
        # The plaster's own frame at the top.
        keep[:28] = 0
        keep[28:42] *= np.linspace(0, 1, 14, dtype='f4')[:, None]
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
    for name, (a0, a1, groups) in panels.items():
        wide = lay(name, a0, a1, groups)
        run = lambda *a: subprocess.run([sys.executable, *map(str, a)], check=True, cwd=tools / 'sculpture')
        out = (work / name).resolve()
        run('relief.py', 'again', f'{out}.npz', '--quad', 0, '--size', f'{wide},{tall}', '--metres', wide / scale,
            '--again', '--mask', f'{out}-mask.png', '--light', '0.8,0.3', '--ledge', 1.2, '--broad', .12, '--fine', 1.2, '--wide', 26)
        # The panels lie 3 cm behind the wall and the figures come out to its edge strips.
        run('panel.py', f'{out}.npz', tools.parent / f'public/sculpture/bernard-round-{name}', '--faces', 40000, '--far', 3000,
            '--map', 1536, '--depth', .65, '--back', .004, '--bend', radius - .03)
