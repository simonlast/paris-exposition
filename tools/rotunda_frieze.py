"""Joseph Bernard's dancers round the salon of the Collectionneur, from his own marble and plasters.

  python tools/rotunda_frieze.py work photos [left,middle,right]

The frieze went with the house. Three photographs of 1925 (A45494, A45579S, A46723S), unrolled from
the wall by tools/bernard/unroll.py, show that it held the figures of the panels in Plumet's court in
nearly the same order, so the three panels here are laid from those (tools/bernard/marble.py), which
are read from far sharper photographs than the frieze itself. `photos` is the project's folder
sculpture/bernard, for its marble/left-panel.npz and marble/right-panel.npz.

1. `level`: the ground between the figures is brought to one height. The court's panels sink there.
2. `lay`: every piece goes to the angle where the photographs have it. All agree to about half a degree.
3. sculpture/panel.py packs the panels, bent to the wall.
"""
import subprocess
import sys
from pathlib import Path

import cv2
import numpy as np

tools = Path(__file__).resolve().parent
work, photos = Path(sys.argv[1]).resolve(), Path(sys.argv[2])
work.mkdir(exist_ok=True)

scale = 450  # cells to the metre
radius = 4.179  # of the wall, metres
tall = round(1.9 * scale)
# The court's panels are named by columns and rows of a picture 1500 wide. A degree of the wall
# holds 26.1 columns: measured between the dancers' feet, the musicians and the woman with the cloth.
column = 26.1
size = np.radians(1) * radius * scale / column, .93 / 320 * scale
foot = 640, 598 / 608 * tall  # the floor there and here

# From, to (degrees round the salon, east to west), then for each piece: its panel, a column and the
# angle it stands at, and its outline.
panels = {
    'left': (-71, -25.2, [
        # Musicians, a child with raised arms and one that crouches under hung cloth. Sure in all three.
        ('left', 505, -47.5, [(62, 0), (520, 0), (520, 190), (700, 235), (752, 262), (752, 660), (62, 660)]),
        # The woman with the cloth. Sure in all three.
        ('right', 800, -26.5, [(520, 0), (806, 0), (806, 255), (768, 275), (768, 660), (496, 660), (496, 330), (520, 250)]),
    ]),
    'middle': (-23.2, 23.2, [
        # A child with raised arms, and cloth from its hands to the dancers.
        ('left', 525, -18.8, [(408, 365), (536, 355), (545, 660), (380, 660), (390, 600), (408, 520)]),
        ('left', 790, -13.4, [(640, 290), (822, 262), (822, 440), (790, 565), (700, 560), (690, 430), (640, 420)]),
        # The dancers. Sure in all three.
        ('left', 890, -8.8, [(745, 0), (1462, 0), (1462, 660), (770, 660), (770, 570), (800, 440), (815, 300), (815, 200), (745, 70)]),
        # A crouching child under cloth, in A46723S.
        ('left', 635, 16.6, [(520, 340), (600, 290), (700, 270), (812, 270), (790, 560), (790, 660), (516, 660)]),
    ]),
    'right': (25.2, 71, [
        # Three women hand in hand. Sure in A46723S.
        ('right', 200, 33, [(-20, 0), (497, 0), (497, 660), (-20, 660)]),
        # Inferred from their order in the court. The photographs lose this end round the curve.
        ('right', 500, 44.6, [(520, 0), (806, 0), (806, 255), (768, 275), (768, 660), (496, 660), (496, 330), (520, 250)]),
        ('right', 1286, 70.6, [(975, 0), (1286, 0), (1286, 660), (1008, 660), (1008, 440), (965, 300), (965, 240), (990, 150)]),
    ]),
}


def level(name):
    d = np.load(photos / f'marble/{name}-panel.npz')
    h, n = d['h'].astype('f4'), d['n'].astype('f4')
    n = n[..., :2] / np.maximum(n[..., 2:], .15)
    low = cv2.resize(h, None, fx=.125, fy=.125, interpolation=cv2.INTER_AREA)
    low = cv2.GaussianBlur(cv2.erode(low, np.ones((33, 33))), (0, 0), 11)
    low = cv2.resize(low, h.shape[::-1], interpolation=cv2.INTER_CUBIC)
    dy, dx = np.gradient(low * h.shape[1] / 4.57)
    return h - low, n + np.dstack([dx, -dy])


def lay(name, a0, a1, pieces, court):
    wide = int(np.radians(a1 - a0) * radius * scale)
    h, n, full = np.zeros((tall, wide), 'f4'), np.zeros((tall, wide, 2), 'f4'), np.zeros((tall, wide), 'f4')
    for key, at, angle, outline in pieces:
        H, N = court[key]
        k = 1500 / H.shape[1]
        x0 = (angle - a0) * column * size[0] - at * size[0]
        y0 = foot[1] - foot[0] * size[1]
        move = np.float32([[k * size[0], 0, x0], [0, k * size[1], y0]])
        put = lambda q, edge: cv2.warpAffine(q, move, (wide, tall), flags=cv2.INTER_AREA, borderMode=edge)
        keep = np.zeros((tall, wide), 'f4')
        cv2.fillPoly(keep, [np.int32([(x * size[0] + x0, y * size[1] + y0) for x, y in outline])], 1)
        # Pieces that meet at one upright line share it.
        got = put(H, cv2.BORDER_REPLICATE) * .9
        # A figure keeps its whole edge. The worked ground beside it fades into the plain wall.
        deep = cv2.distanceTransform(np.uint8(cv2.copyMakeBorder(keep, 0, 0, 1, 1, cv2.BORDER_REPLICATE)), cv2.DIST_L2, 5)[:, 1:-1]
        body = cv2.GaussianBlur(np.clip((got - .008) / .012, 0, 1), (0, 0), 4)
        keep = cv2.GaussianBlur(keep, (0, 0), 7) * (1 - full) * (body + (1 - body) * np.clip(deep / 80, 0, 1))
        h += got * keep
        n += put(N, cv2.BORDER_REPLICATE) * keep[..., None]
        full = np.minimum(full + keep, 1)
    # The ledge of the court is not here, and the frame at the top neither.
    y = np.arange(tall)[:, None] / tall
    body = cv2.GaussianBlur(np.clip((h - .008) / .012, 0, 1), (0, 0), 4)
    ground = np.clip((y - .012) / .1, 0, 1) ** 2
    edge = np.clip((y - .012) / .03, 0, 1) * (body + (1 - body) * ground) * np.clip((foot[1] / tall + .006 - y) / .008, 0, 1)
    h, n = np.float32(h * edge), np.float32(n * edge[..., None])
    # A wall smoothed by hand. The swells are ours.
    dice = np.random.default_rng(1925)
    waves = cv2.GaussianBlur(dice.normal(size=h.shape).astype('f4'), (0, 0), 30)
    waves *= .0009 / waves.std() * (1 - full)
    dy, dx = np.gradient(waves * scale)
    n = np.dstack([n - np.dstack([dx, -dy]), np.ones_like(h)])
    n /= np.linalg.norm(n, axis=2, keepdims=True)
    np.savez(work / f'{name}.npz', h=(h + waves).astype('f4'), n=n.astype('f4'), metres=wide / scale)


def tone(name, much):
    """In the plates the open sky from the east draws every figure on the shaded wall. Our shade falls
    evenly from all round, so that soft light goes into the tone map, least where the sun shines."""
    d = np.load(work / f'{name}.npz')
    lean = d['n'][..., :2] / np.maximum(d['n'][..., 2:], .2)
    n = np.dstack([lean, np.ones_like(d['h'])])
    n /= np.linalg.norm(n, axis=2, keepdims=True)
    lamp = np.float32([-.52, .4, .76])
    lit = cv2.GaussianBlur(n @ (lamp / np.linalg.norm(lamp)) / (lamp[2] / np.linalg.norm(lamp)), (0, 0), 1.2)
    t = np.clip(1 + much * (lit - 1), .55, 1.22)
    wide = 1536
    t = cv2.resize(t, (wide, round(t.shape[0] * wide / t.shape[1])), interpolation=cv2.INTER_AREA)
    out = tools.parent / f'public/sculpture/bernard-round-{name}-tone.webp'
    cv2.imwrite(str(out), cv2.cvtColor(np.uint8(np.round(t * 204)), cv2.COLOR_GRAY2BGR), [cv2.IMWRITE_WEBP_QUALITY, 85])


if __name__ == '__main__':
    court = {k: level(k) for k in ('left', 'right')}
    for name in sys.argv[3].split(',') if len(sys.argv) > 3 else panels:
        lay(name, *panels[name], court)
        # The panels lie 3 cm behind the wall and the figures come out to its edge strips. Most of
        # the round wall is in shade, where the hollows alone draw the figures.
        if '--look' not in sys.argv:
            subprocess.run([sys.executable, 'panel.py', work / f'{name}.npz', tools.parent / f'public/sculpture/bernard-round-{name}',
                            '--faces', '60000', '--far', '3000', '--map', '2048', '--depth', '1.35' if name == 'middle' else '1', '--back', '.004',
                            '--bend', str(radius - .03), '--ground', '.6'], check=True, cwd=tools / 'sculpture')
            tone(name, .3 if name == 'left' else .6)
