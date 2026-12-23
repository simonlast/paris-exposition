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
        way, view = np.load(work / f'{key}-facing.npy'), cv2.imread(str(work / f'{key}-flat.png'), 0).astype('f4')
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
