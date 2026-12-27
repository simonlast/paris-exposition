"""Draw the cloths, boards and white cut-outs of three fronts opposite Delza as one
atlas: Gimel (12), Duranton (10) and the white front (14), all avenue side.

Writes src/places/bridge/shops/gimel.webp and tools/storefront/gimel.json (regions and outlines). The
front of Gimel is straightened from A45530, its grain taken out, and the white
cut-outs and the flowers of the cloth are traced there. Colours are read from the
same autochrome. What the cards say is too small to read, so they stay blank.
Usage: python tools/storefront/gimel_prints.py
"""

import json
from pathlib import Path

import cv2
import numpy as np
from face import face, strands
from PIL import Image

root = Path(__file__).resolve().parents[2]
S = 1024
atlas = np.zeros((S, S, 3), np.uint8)
atlas[:] = (70, 62, 54)
rects = {}
rng = np.random.default_rng(1925)
rgb = lambda *c: np.float32(c)[None, None]


def noise(h, w, x, y=None):
    n = cv2.GaussianBlur(rng.normal(size=(h, w)).astype(np.float32), (0, 0), x, sigmaY=y or x)
    return n / n.std()


def place(name, im, x, y):
    h, w = im.shape[:2]
    if x + w > S or y + h > S:
        raise ValueError(name)
    for k, (a, b, c, d) in rects.items():
        if x < a + c and a < x + w and y < b + d and b < y + h:
            raise ValueError(f'{name} covers {k}')
    atlas[y : y + h, x : x + w] = np.clip(im, 0, 255).astype(np.uint8)
    rects[name] = [x + 2, y + 2, w - 4, h - 4]


# ---- The front of Gimel, straightened: 250 points to a metre, 4.3 by 3.45 m.
photo = cv2.imread(str(root / 'public/photos/full/A45530.jpg'))
top = 1140
strip = cv2.fastNlMeansDenoisingColored(photo[top:1710, :820], None, 7, 12, 5, 21)
corners = np.float32([(224.6, 1332.1), (396.6, 1340.3), (396.6, 1565.5), (224.6, 1565.5)]) - np.float32([0, top])
turn = cv2.getPerspectiveTransform(corners, np.float32([[0, 0], [1075, 0], [1075, 862], [0, 862]]))
front = cv2.warpPerspective(strip, turn, (1075, 862), flags=cv2.INTER_CUBIC)
light = front.astype(np.float32).mean(2)

outlines = {}


def trace(name, box, level, least=60):
    """The white shapes in a box of the front, as outlines in metres from its lower left."""
    x0, y0, x1, y1 = box
    part = cv2.resize(light[y0:y1, x0:x1], None, fx=4, fy=4, interpolation=cv2.INTER_CUBIC)
    mask = (cv2.GaussianBlur(part, (0, 0), 3) > level).astype(np.uint8)
    found = []
    for c in cv2.findContours(mask, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)[0]:
        if cv2.contourArea(c) < least * 16:
            continue
        p = cv2.approxPolyDP(c, 2.2, True)[:, 0].astype(np.float32) / 4 + (x0, y0)
        found.append([[round(float(x) / 250 - 2.15, 4), round((862 - float(y)) / 250 + 0.2, 4)] for x, y in p])
    outlines[name] = found


# Two green cut-outs on the glass of the door.
trace('glass', (724, 470, 828, 608), 105)


def cut(name, corner, *shapes):
    """Cut paper, drawn by eye on the straightened front, in its pixels from a corner."""
    x0, y0 = corner
    outlines[name] = [
        [[round((x0 + x) / 250 - 2.15, 4), round((862 - y0 - y) / 250 + 0.2, 4)] for x, y in shape] for shape in shapes
    ]


# Printed sheets. A bright patch is bare paper and a dark one within the sheet is printed:
# (left, top, right, bottom) on the straightened front, and the tone between the two.
sheets = {
    'bill': ((760, 182, 884, 302), 128),
    'scroll': ((140, 789, 296, 857), 170),
    'post': ((582, 433, 642, 480), 136),
    'hour': ((985, 526, 1048, 576), 124),
}
for name, ((x0, y0, x1, y1), _) in sheets.items():
    cut(name, (x0, y0), [(0, 0), (x1 - x0, 0), (x1 - x0, y1 - y0), (0, y1 - y0)])
# Two more of the green cut-outs, on the great pane.
trace('pane', (508, 466, 566, 524), 95, 40)
cut('moon', (760, 722), [(17, 16), (92, 16), (93, 35), (81, 36), (69, 45), (30, 45), (20, 33)])
cut('bud', (20, 20), [(22, 25), (32, 22), (59, 25), (72, 41), (62, 46), (58, 63), (49, 76), (34, 77), (31, 65), (34, 53), (22, 41)])
cut('drop', (950, 30), [(27, 21), (37, 18), (51, 20), (52, 33), (62, 59), (57, 66), (37, 66), (21, 58), (21, 39)])
cut('label', (676, 626), [(3, 4), (61, 4), (61, 32), (3, 32)])
cut('ticket', (510, 754), [(4, 5), (52, 5), (52, 34), (4, 34)])

# The larger cut-outs keep the drawing the photograph shows on them.
def card(name, x, y, times):
    points = np.float32([p for found in outlines[name] for p in found])
    a, b = points.min(0), points.max(0)
    px = lambda v: (v[0] + 2.15) * 250
    py = lambda v: 862 - (v[1] - 0.2) * 250
    x0, y0, x1, y1 = [round(float(v)) for v in (px(a), py(b), px(b), py(a))]
    im = cv2.resize(front[y0:y1, x0:x1], None, fx=times, fy=times, interpolation=cv2.INTER_CUBIC)
    im = im[..., ::-1].astype(np.float32)
    # Take the tone from well inside the paper and carry it out to the edge.
    inside = np.zeros(im.shape[:2], np.uint8)
    for found in outlines[name]:
        q = np.int32([[(px(v) - x0) * times, (py(v) - y0) * times] for v in found])
        cv2.fillPoly(inside, [q], 255)
    inside = cv2.erode(inside, np.ones((3, 3), np.uint8), iterations=round(3 * times))
    tone = cv2.inpaint(np.uint8(np.clip(im.mean(2), 0, 255)), 255 - inside, 3, cv2.INPAINT_TELEA).astype(np.float32)
    pale = np.clip((tone - np.percentile(tone, 3)) / (np.percentile(tone, 90) - np.percentile(tone, 3)), 0, 1)
    place(name, rgb(156, 151, 140) + pale[..., None] * rgb(84, 82, 78), x, y)


def sheet(name, x, y, times):
    """The sheet as its print, in the soft tones of the photograph under the grain of a stone print."""
    (x0, y0, x1, y1), level = sheets[name]
    size = (round((x1 - x0) * times), round((y1 - y0) * times))
    part = cv2.resize(light[y0:y1, x0:x1], size, interpolation=cv2.INTER_CUBIC)
    ink = np.clip((level + 34 - part) / 68, 0, 1)
    ink = np.clip(ink + 0.16 * noise(size[1], size[0], 0.7) * np.sqrt(ink * (1 - ink) * 4 + 0.05), 0, 1)
    # A sheet has a bare margin.
    edge = round(4 * times)
    ink[:edge] = ink[-edge:] = 0
    ink[:, :edge] = ink[:, -edge:] = 0
    paper = rgb(232, 225, 208) + 2.5 * noise(size[1], size[0], 2)[..., None]
    ink = ink[..., None]
    place(name, paper * (1 - ink) + rgb(150, 137, 120) * ink, x, y)


# ---- Flowered cloth. Each pale flower is where the photograph has one.
h, w = 460, 400
x0, y0, x1, y1 = 250, 412, 470, 665
part = cv2.resize(light[y0:y1, x0:x1], (w, h), interpolation=cv2.INTER_CUBIC)
flat = cv2.GaussianBlur(part, (0, 0), 42)
bloom = np.clip((cv2.GaussianBlur(part, (0, 0), 3) - flat - 1) / 10, 0, 1)
# The head of the figure stands before the lower left corner.
bloom *= 1 - cv2.GaussianBlur(np.pad(np.ones((130, 170), np.float32), ((330, 0), (0, 230))), (0, 0), 6)
grain = 1 + 0.03 * noise(h, w, 0.8) + 0.05 * noise(h, w, 14)
yy, xx = np.mgrid[0:h, 0:w]
# Close petals: fine ribs that run out from the middle of each flower.
_, _, _, hearts = cv2.connectedComponentsWithStats((bloom > 0.5).astype(np.uint8))
near = np.argmin([np.hypot(xx - a, yy - b) for a, b in hearts], 0)
angle = np.arctan2(yy - hearts[near, 1], xx - hearts[near, 0])
reach = np.hypot(yy - hearts[near, 1], xx - hearts[near, 0])
petal = 0.9 + 0.03 * np.cos(5 * angle + near + 0.2 * reach) + 0.04 * noise(h, w, 4)
# The darker marks inside a flower, as far as the photograph holds them.
inner = cv2.GaussianBlur(part, (0, 0), 3) - cv2.GaussianBlur(part, (0, 0), 11)
petal = np.clip(petal + 0.035 * inner, 0.45, 1.12)
cloth = rgb(40, 34, 38) * (1 - bloom[..., None]) + rgb(206, 200, 196) * (bloom * petal)[..., None]
place('flowers', cloth * grain[..., None], 0, 0)

# Rust cloth of the cape, in upright soft tones as the photograph has it.
h, w = 460, 300
im = rgb(134, 106, 77) * (1 + 0.05 * noise(h, w, 0.8) + 0.05 * noise(h, w, 5, 60))[..., None]
place('rust', im, 404, 0)
# Stained boards, olive brown and nearly flat.
h, w = 460, 312
im = rgb(88, 82, 70) * (1 + 0.05 * noise(h, w, 1.1, 40) + 0.04 * noise(h, w, 30, 90) + 0.02 * noise(h, w, 0.8))[..., None]
place('boards', im, 708, 0)


def plain(name, colour, x, y, rough=0.03, w=120, h=120):
    im = rgb(*colour) * (1 + rough * noise(h, w, 0.9) + rough * noise(h, w, 14))[..., None]
    place(name, im, x, y)


plain('white', (240, 234, 220), 0, 464, 0.012)
plain('paint', (229, 221, 199), 124, 464, 0.005)
plain('aqua', (100, 134, 119), 248, 464, 0.03)
plain('grey', (104, 101, 99), 372, 464, 0.03)
plain('pale', (170, 165, 154), 496, 464, 0.03)
plain('dark', (38, 34, 33), 620, 464, 0.05)
plain('floor', (92, 80, 66), 744, 464, 0.05)
plain('ink', (128, 124, 112), 868, 464, 0.05)
plain('kid', (206, 178, 160), 0, 588, 0.03)
plain('curtain', (184, 182, 178), 124, 588, 0.02)
plain('wax', (232, 226, 214), 248, 588, 0.008)
plain('leather', (92, 60, 42), 372, 588, 0.06)
sheet('bill', 0, 712, 2)
sheet('post', 290, 712, 2)
sheet('scroll', 290, 844, 1)
card('moon', 290, 916, 2)
sheet('hour', 496, 836, 2)
card('bud', 640, 836, 1.3)
card('drop', 744, 920, 1.4)
plain('sole', (122, 88, 62), 856, 920, 0.04, 100, 100)
im = strands()
im = cv2.resize(np.float32(im), (240, 240))
im = im if im.ndim == 3 else im[..., None]
place('hair', rgb(226, 219, 204) * np.clip(0.75 + 0.25 * im.mean(2, keepdims=True) / im.mean(), 0.7, 1.15), 496, 588)
place('face', face(skin=(232, 226, 214), lips=(150, 104, 92), brow=(150, 140, 128), iris=(74, 66, 60)), 740, 588)

Image.fromarray(atlas).save(root / 'src/places/bridge/shops/gimel.webp', quality=92, method=6)
out = {n: [round(q / S, 6) for q in v] for n, v in rects.items()}
(root / 'tools/storefront/gimel.json').write_text(json.dumps(out, indent=1) + '\n')
rows = ',\n'.join(f' "{n}": {json.dumps(v)}' for n, v in outlines.items())
(root / 'tools/storefront/gimel-outlines.json').write_text('{\n' + rows + '\n}\n')
# A picture of what was traced, to lay beside the photograph.
if __name__ == '__main__':
    look = np.zeros_like(front)
    for found in outlines.values():
        for p in found:
            q = np.int32([[(x + 2.15) * 250, 862 - (y - 0.2) * 250] for x, y in p])
            cv2.fillPoly(look, [q], (235, 240, 240))
    Path('/tmp/gimel').mkdir(exist_ok=True)
    cv2.imwrite('/tmp/gimel/traced.jpg', np.vstack([front, look]))
