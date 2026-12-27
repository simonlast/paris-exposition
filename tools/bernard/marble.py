"""The outer panels, read from the marble of 1913 that the fair's plaster enlarges.

python tools/bernard/marble.py left|right <photograph of that panel>, in the folder nantes.py wrote to. The photograph
(00-025901 left, 00-025906 right, `bernard-danse-marble` in research/sources) may be measured but not published: only the shape is
taken from it, none of its tone. The marble hangs on a curve, so it is first laid on the places the plaster
groups have in A46160. Writes <name>-panel.npz and <name>-tone.png for tools/sculpture/panel.py,
--faces 40000 --far 3000 --map 2048 --depth 1.5 (left) or 1.25 (right) --back 0.005."""

import sys
from pathlib import Path

import cv2
import numpy as np
from scipy.interpolate import RBFInterpolator

sys.path.append(str(Path(__file__).resolve().parent.parent / 'sculpture'))
import outer
from finish import finish
from relief import fine, integrate, slopes

S = 1.62
W, H = round(1280 * S), round(588 * S)


class left:
    # The same points in the photograph and on the panel, 280 panel units to the metre.
    same = [(150, 290, 220, 327), (192, 262, 307, 267), (234, 325, 400, 387), (240, 295, 417, 331), (244, 215, 433, 190)]
    same += [(158, 168, 257, 103), (110, 238, 150, 220), (66, 315, 65, 373), (205, 310, 347, 383), (185, 410, 303, 543)]
    same += [(207, 405, 353, 540), (360, 237, 735, 222), (400, 155, 817, 80), (450, 232, 919, 233), (565, 217, 1150, 197)]
    same += [(530, 411, 1087, 550), (550, 328, 1140, 393), (370, 402, 780, 543), (465, 405, 947, 547), (595, 150, 1203, 53)]
    same += [(325, 137, 657, 33), (60, 117, 60, 4), (300, 121, 600, 4), (650, 112, 1312, 4), (62, 432, 62, 588)]
    same += [(330, 424, 655, 570), (640, 434, 1290, 588), (640, 280, 1290, 300)]
    box = 96, 448, 30, 680
    parts = (20, 600), (340, 920), (640, 1280)
    # The marble's upper edge and the edge of its ledge, made straight: panel x, y of the edge.
    top = [(0, 10), (60, 10), (300, 9), (620, 6), (900, 4), (1280, 3)]
    ledge = [(0, 560), (60, 559), (200, 557), (420, 548), (620, 545), (800, 550), (1000, 553), (1280, 554)]
    # Its ends, and the hooks that hold it.
    ends = 52, 1262
    hooks = [(155, 205)]
    chips = []
    calm = [[(1185, 0), (1300, 0), (1300, 230), (1215, 230)], [(300, 0), (640, 0), (600, 22), (300, 16)]]
    ground = 480, 600, 50, 140


class right:
    same = [(196, 231, 38, 203), (254, 181, 142, 103), (293, 227, 232, 188), (308, 227, 266, 190), (345, 176, 345, 84)]
    same += [(311, 328, 277, 385), (260, 393, 168, 512), (357, 260, 362, 248), (481, 186, 586, 98), (513, 243, 634, 240)]
    same += [(498, 260, 627, 270), (455, 328, 550, 380), (410, 410, 461, 545), (466, 409, 570, 547), (490, 393, 626, 493)]
    same += [(553, 244, 746, 211), (643, 302, 922, 310), (598, 269, 819, 232), (643, 240, 918, 198), (645, 187, 918, 96)]
    same += [(668, 184, 976, 99), (652, 357, 1021, 419), (724, 361, 1114, 415), (558, 327, 746, 374), (598, 330, 832, 371)]
    same += [(721, 255, 1082, 211), (170, 124, -10, 4), (300, 128, 243, 4), (450, 131, 540, 4), (600, 130, 838, 4)]
    same += [(735, 128, 1135, 4), (170, 421, -10, 552), (300, 411, 243, 552), (450, 412, 540, 552), (600, 418, 838, 552)]
    same += [(700, 424, 1060, 552)]
    box = 104, 456, 150, 750
    parts = (0, 580), (300, 880), (600, 1180)
    top = [(0, 4), (1280, 4)]
    ledge = [(0, 547), (400, 549), (560, 547), (620, 541), (680, 537), (760, 540), (900, 544), (1100, 548), (1280, 548)]
    ends = -60, 1114
    hooks = [(146, 182), (976, 1014)]
    chips = [(346, 250, 15), (596, 129, 5)]
    calm = [[(-20, 0), (320, 0), (312, 24), (110, 26), (40, 14), (-20, 14)], [(180, 18), (310, 18), (300, 66), (215, 48)]]
    calm += [[(385, 0), (660, 0), (655, 100), (625, 40), (560, 30), (548, 120), (430, 125), (400, 60)]]
    calm += [[(660, 0), (1130, 0), (1130, 230), (1070, 160), (1015, 110), (1015, 22), (880, 26), (850, 90), (815, 90), (800, 14)]]
    ground = 370, 530, 14, 84


# Heads the flat museum light leaves without roundness, traced on the photograph, lowest first. Each swells by the
# given millimetres within the given distance of its outline.
HEADS = {
    'right': [],
    'left': [
        (9, 14, [(180, 221), (186, 205), (205, 185), (222, 174), (245, 169), (258, 171), (274, 181), (279, 190), (262, 200)]),
        (9, 16, [(198, 210), (230, 200), (262, 197), (264, 212), (259, 232), (250, 236), (240, 244), (228, 240), (219, 237)]),
        (13, 17, [(376, 398), (380, 382), (392, 370), (408, 364), (420, 370), (424, 388), (420, 402), (408, 411), (388, 413)]),
        (6, 16, [(803, 66), (822, 62), (844, 66), (848, 85), (846, 108), (838, 119), (818, 110), (806, 95)]),
        (6, 16, [(893, 70), (910, 66), (921, 70), (921, 90), (917, 108), (903, 119), (886, 112), (880, 95)]),
        (5, 16, [(958, 88), (972, 75), (990, 78), (1002, 95), (995, 112), (976, 121), (962, 108)]),
        (6, 16, [(1042, 82), (1060, 60), (1078, 50), (1090, 60), (1094, 82), (1084, 96), (1076, 110), (1058, 112), (1044, 102)]),
        (7, 18, [(1095, 85), (1105, 65), (1125, 58), (1140, 75), (1136, 100), (1118, 114), (1100, 105)]),
    ],
}


# The three children crouching at the right. The Nantes plaster was also photographed from the left, near by, and there
# their bodies are clear: `he_mB` in the readings of tools/rotunda_frieze.py. Cells of that photograph, and the same
# points here.
CHILDREN = [
    ((153.5, 280.0), (874, 450)),
    ((144.5, 262.1), (860, 421)),
    ((139.0, 298.1), (848, 479)),
    ((136.7, 275.8), (842, 442)),
    ((98.6, 322.1), (777, 523)),
    ((131.2, 334.3), (836, 543)),
    ((151.8, 322.1), (869, 523)),
    ((117.8, 295.6), (819, 494)),
    ((61.5, 267.9), (711, 427)),
    ((59.2, 308.2), (713, 488)),
    ((107.1, 298.8), (794, 479)),
    ((99.5, 289.5), (779, 463)),
    ((93.8, 289.3), (780, 458)),
    ((98.2, 253.3), (779, 409)),
    ((80.0, 253.9), (744, 396)),
    ((80.4, 265.7), (748, 419)),
]
BODIES = [(704, 408), (872, 408), (886, 450), (886, 520), (868, 544), (780, 544), (764, 520), (742, 488), (704, 486)]
# The first child's leg lies outside that photograph's view.
LEG = [(690, 525), (709, 506), (724, 494), (743, 490), (762, 506), (767, 522), (756, 534), (738, 535), (709, 545), (692, 545)]


def children():
    """Slopes of the children's bodies."""
    there, here = (np.float32([pair[i] for pair in CHILDREN]) for i in (0, 1))
    y, x = np.mgrid[400:560:2, 684:900:2]
    to = RBFInterpolator(here, there * 4, smoothing=20)(np.c_[x.ravel(), y.ravel()].astype('f4')).reshape(*x.shape, 2)
    size = int(216 * S), int(160 * S)
    to = cv2.resize(to.astype('f4'), size, interpolation=cv2.INTER_CUBIC)
    n = np.dstack([np.zeros((H, W, 2), 'f4'), np.ones((H, W), 'f4')])
    y, x = int(400 * S), int(684 * S)
    seen = cv2.remap(np.load('he_mB_1.npy').astype('f4'), to[..., 0], to[..., 1], cv2.INTER_LINEAR)
    n[y : y + size[1], x : x + size[0]] = seen[: H - y]
    where = outer.poly(BODIES, 5)
    yield [a * where for a in slopes(n, np.ones((H, W), 'f4'), 0.1 * W)]
    m = np.zeros((H, W), 'u1')
    cv2.fillPoly(m, [np.int32(np.float32(LEG) * S)], 1)
    r = np.clip(cv2.distanceTransform(m, cv2.DIST_L2, 5) / (16 * S), 0, 1)
    z = cv2.GaussianBlur(m * (0.003 + 0.009 * np.sqrt(1 - (1 - r) ** 2)), (0, 0), 3)
    # What stands out is bright on the plaster, lit from the front, and the gaps between limbs are dark.
    im = outer.lay('s2', 838, 992, outer.aff(5.15, 908, 715, 5.24, 83, 185, 838))[1].clip(0, 255) / 255
    limbs = np.clip(cv2.GaussianBlur(im, (0, 0), 3) - outer.bl(im, 45), -0.35, 0.25)
    down, right = np.gradient((z + 0.018 * limbs * outer.poly(CROUCH, 4) * (1 - where)) / (4.57 / W))
    yield right, down


def again(kept, picture, box, times, size):
    """One part of the plaster, read once more at a larger size, laid on the panel."""
    x0, x1, y0, y1 = (int(v * S) for v in box)
    kept = Path(kept)
    if not kept.exists():
        import torch

        c = cv2.GaussianBlur(picture.clip(0, 255), (0, 0), 1)[y0:y1, x0:x1]
        low, high = np.percentile(c, (1, 99))
        c = ((c - low) / (high - low) * 225 + 12).clip(0, 255).astype('u1')
        c = cv2.resize(c, None, fx=times, fy=times, interpolation=cv2.INTER_CUBIC)
        # The photograph's grain reads as scratches in the cloth, other ones with every seed. The average keeps the folds.
        read, total = normals(), 0
        for seed in range(2, 6):
            rng = torch.Generator().manual_seed(seed)
            total = total + read(np.dstack([c] * 3), num_inference_steps=4, processing_resolution=size, generator=rng)
        np.save(kept, total / np.linalg.norm(total, axis=2, keepdims=True))
    n = np.dstack([np.zeros((H, W, 2), 'f4'), np.ones((H, W), 'f4')])
    part = cv2.resize(np.load(kept).astype('f4'), (x1 - x0, y1 - y0), interpolation=cv2.INTER_AREA)
    n[y0:y1, x0:x1] = part
    seen = np.zeros((H, W), 'f4')
    seen[y0:y1, x0:x1] = 1
    inside = np.clip(cv2.distanceTransform(seen.astype('u1'), cv2.DIST_L2, 5) / 30, 0, 1)
    return [a * inside for a in slopes(n, seen, 0.1 * W)]


CROUCH = [(690, 408), (880, 408), (880, 548), (690, 548)]
# Bodies that the plaster shows better than the marble, whose reading leaves notches at the waists. Each comes from one
# reading of tools/rotunda_frieze.py: the corner of its crop in the Nantes photograph, where that lies on the panel, the
# points that bring its outline onto the marble's cloth, the part that is used, how soft its edge is and its share.
FIGURES = [
    (
        'hats',
        (604, 42),
        (5.13, 645, 165),
        [
            ((160, 509), (168, 508)),
            ((214, 477), (221, 474)),
            ((317, 509), (326, 500)),
            ((262, 552), (269, 548)),
            ((221, 378), (234, 374)),
            ((340, 237), (357, 246)),
            ((339, 192), (357, 192)),
            ((264, 211), (262, 218)),
            ((280, 144), (301, 141)),
            ((298, 333), (317, 337)),
            ((314, 76), (330, 84)),
            ((349, 96), (378, 97)),
            ((266, 378), (282, 384)),
        ],
        [
            (301, 102),
            (330, 90),
            (358, 93),
            (378, 109),
            (378, 166),
            (366, 211),
            (366, 256),
            (349, 301),
            (325, 346),
            (323, 397),
            (334, 499),
            (317, 531),
            (275, 557),
            (262, 550),
            (291, 512),
            (291, 448),
            (279, 397),
            (253, 429),
            (232, 477),
            (195, 518),
            (160, 512),
            (163, 499),
            (214, 448),
            (227, 384),
            (256, 301),
            (257, 237),
            (272, 192),
            (296, 147),
        ],
        4,
        1,
    ),
    (
        'dancer',
        (836, 45),
        (5.15, 908, 715),
        [
            ((595, 101), (581, 93)),
            ((451, 549), (442, 543)),
            ((512, 544), (515, 536)),
            ((624, 496), (630, 477)),
            ((570, 547), (570, 550)),
            ((627, 256), (622, 250)),
            ((506, 371), (502, 372)),
            ((528, 237), (525, 237)),
            ((634, 122), (618, 116)),
            ((566, 122), (556, 106)),
            ((566, 144), (554, 148)),
            ((579, 342), (576, 343)),
            ((550, 390), (557, 372)),
        ],
        [
            (550, 109),
            (576, 96),
            (611, 96),
            (624, 122),
            (630, 211),
            (630, 256),
            (618, 301),
            (592, 349),
            (605, 384),
            (640, 477),
            (630, 496),
            (579, 556),
            (563, 550),
            (592, 493),
            (554, 384),
            (534, 410),
            (518, 525),
            (506, 541),
            (436, 545),
            (438, 534),
            (470, 514),
            (493, 474),
            (499, 371),
            (518, 307),
            (520, 237),
            (547, 186),
            (544, 147),
        ],
        4,
        1,
    ),
    (
        'fiddler',
        (885, 42),
        (5.15, 908, 715),
        [],
        [
            (854, 106),
            (941, 96),
            (1018, 96),
            (1053, 115),
            (1096, 192),
            (1091, 410),
            (1040, 410),
            (1030, 349),
            (973, 349),
            (896, 307),
            (819, 246),
            (819, 221),
            (854, 211),
        ],
        7,
        1.4,
    ),
    ('fiddler', (885, 42), (5.15, 908, 715), [], [(666, 26), (816, 26), (816, 224), (678, 224)], 12, 1.6),
]
# The dancers of the left panel below their heads. For the fair Bernard changed them: A46160 and the plaster show skirts
# that end at the knee and bare legs, where the marble has long folds down to the ground.
DANCERS = [
    (661, 543),
    (659, 470),
    (684, 425),
    (697, 340),
    (714, 250),
    (724, 190),
    (740, 132),
    (1075, 132),
    (1085, 205),
    (1130, 225),
    (1182, 306),
    (1212, 306),
    (1230, 335),
    (1230, 445),
    (1200, 543),
]


def heads(name):
    z = np.zeros((H, W), 'f4')
    for high, wide, p in HEADS[name]:
        m = np.zeros((H, W), 'u1')
        cv2.fillPoly(m, [np.int32(np.float32(p) * S)], 1)
        r = np.clip(cv2.distanceTransform(m, cv2.DIST_L2, 5) / (wide * S), 0, 1)
        z += high / 1000 * np.sqrt(1 - (1 - r) ** 2)
    return cv2.GaussianBlur(z, (0, 0), 2)


def enlarged(k, photo):
    import torch
    from transformers import Swin2SRForImageSuperResolution, Swin2SRImageProcessor

    name = 'caidas/swin2SR-realworld-sr-x4-64-bsrgan-psnr'
    net, prep = Swin2SRForImageSuperResolution.from_pretrained(name).eval(), Swin2SRImageProcessor.from_pretrained(name)
    y0, y1, x0, x1 = k.box
    a = cv2.imread(photo)[y0:y1, x0:x1]
    out, share = np.zeros((a.shape[0] * 4, a.shape[1] * 4, 3), 'f4'), np.zeros((1, a.shape[1] * 4, 1), 'f4')
    for x in range(0, a.shape[1], 130):
        l, r = max(0, x - 16), min(a.shape[1], x + 146)
        c = a[:, l:r]
        with torch.no_grad():
            y = net(**prep(c[..., ::-1].copy(), return_tensors='pt')).reconstruction[0]
        y = (y.clamp(0, 1).permute(1, 2, 0).numpy() * 255)[..., ::-1][: c.shape[0] * 4, : c.shape[1] * 4]
        i = np.arange(y.shape[1])
        w = np.minimum(i, i[::-1]).clip(1, 60)[None, :, None].astype('f4')
        out[:, l * 4 : r * 4] += y * w
        share[:, l * 4 : r * 4] += w
    return out / share


def flat(k, photo):
    f = RBFInterpolator(
        np.float64([p[2:] for p in k.same]), np.float64([p[:2] for p in k.same]), kernel='thin_plate_spline', smoothing=1500
    )
    X, Y = np.meshgrid(np.arange(0, W + 40, 20) / S, np.arange(0, H + 40, 20) / S)
    g = f(np.c_[X.ravel(), Y.ravel()]).reshape(*X.shape, 2).astype('f4')
    y, x = np.mgrid[0:H, 0:W].astype('f4')
    mx, my = (cv2.remap(g[..., i], x / 20, y / 20, cv2.INTER_LINEAR) for i in (0, 1))
    return cv2.remap(
        enlarged(k, photo), (mx - k.box[2]) * 4 + 1.5, (my - k.box[0]) * 4 + 1.5, cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE
    )


def normals():
    import torch
    from diffusers import MarigoldNormalsPipeline
    from PIL import Image

    pipe = MarigoldNormalsPipeline.from_pretrained(
        'prs-eth/marigold-normals-v1-1', use_safetensors=True, torch_dtype=torch.float32
    )
    return lambda im, **how: pipe(Image.fromarray(im), **how).prediction[0].astype('f4')


def facing(k, im):
    """Read in three overlapping parts, each about as large as the model likes."""
    import torch

    read, parts = normals(), []
    for x0, x1 in k.parts:
        c = im[: int(588 * S), int(x0 * S) : int(x1 * S), ::-1].copy()
        rng = torch.Generator().manual_seed(3)
        parts.append(read(c, num_inference_steps=4, processing_resolution=768, generator=rng))
    return parts


def joined(k, parts):
    n, share = np.zeros((H, W, 3), 'f4'), np.zeros((1, W, 1), 'f4')
    for part, x0, first, last in zip(parts, (p[0] for p in k.parts), (1, 0, 0), (0, 0, 1)):
        a, h, w = int(x0 * S), part.shape[0], part.shape[1]
        i = np.arange(w)
        near = np.minimum(i + 1000 * first, i[::-1] + 1000 * last).clip(1, 250)[None, :, None].astype('f4') ** 2
        n[:h, a : a + w] += part * near
        n[h:, a : a + w] += part[-1:] * near
        share[:, a : a + w] += near
    n[..., 2] += share[..., 0] == 0
    n /= np.maximum(share, 1)
    return n / np.linalg.norm(n, axis=2, keepdims=True)


def level(k, a):
    """Upper edge and ledge straight; what lies between 45 and 470 stays where it is."""
    y, x = np.mgrid[0:H, 0:W].astype('f4') / S
    top, ledge = (np.interp(x[0], *zip(*p)).astype('f4')[None] for p in (k.top, k.ledge))
    y = np.where(y < 45, top + y * (45 - top) / 45, y)
    y = np.where(y > 470, 470 + (y - 470) * (ledge - 470) / 82.5, y)
    return cv2.remap(a, x * S, y * S, cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)


def body(reading, corner, across, points):
    """Slopes of one figure of the plaster, laid on the panel."""
    n = np.load(reading + '.npy').astype('f4')
    if reading == 'hats':
        # A chip in the plaster at the first dancer's hip.
        chip = cv2.GaussianBlur(cv2.circle(np.zeros(n.shape[:2], 'f4'), (247, 214), 20, 1, -1), (0, 0), 5)[..., None]
        n = n * (1 - chip) + cv2.GaussianBlur(n, (0, 0), 16) * chip
        # The far edge of the standing leg is ragged in the reading.
        edge = np.zeros(n.shape[:2], 'f4')
        edge[305:385, 236:264] = 1
        edge = cv2.GaussianBlur(edge, (0, 0), 4)[..., None]
        n = n * (1 - edge) + cv2.GaussianBlur(n, (0, 0), 1.5, sigmaY=14) * edge
    y, x = np.mgrid[0:H:8, 0:W:8].astype('f4') / S
    if points:
        there, here = (np.float32([p[i] for p in points]) for i in (0, 1))
        off = RBFInterpolator(here, there - here, smoothing=5, kernel='linear')(np.c_[x.ravel(), y.ravel()])
        x, y = x + off[:, 0].reshape(x.shape), y + off[:, 1].reshape(y.shape)
    wide, at, unit = across
    x, y = ((x - unit) / wide + at - corner[0]) * 4, ((y - 185) / 5.24 + 83 - corner[1]) * 4
    x, y = (cv2.warpAffine(a.astype('f4'), np.float32([[8, 0, 0], [0, 8, 0]]), (W, H), borderMode=1) for a in (x, y))
    seen = cv2.remap(np.ones(n.shape[:2], 'f4'), x, y, cv2.INTER_LINEAR)
    n = cv2.remap(n, x, y, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
    return [a * seen for a in slopes(n, seen, 0.1 * W)]


def covered():
    """Where the right panel is not read from the marble."""
    return np.maximum.reduce([0.85 * outer.poly(CROUCH, 4)] + [outer.poly(f[4], f[5]) for f in FIGURES])


def plaster(name):
    """Slopes of the Nantes plaster, for the figures that are faint in the marble. The fair's stand out further, as A46160
    shows, so they swell by what the plaster has, under the marble's own lines."""
    lay, aff, poly = outer.lay, outer.aff, outer.poly
    if name == 'left':
        a, b = lay('s3', 6, 110, aff(5.25, 75, 345, 5.18, 57, 53, 6)), lay('s4', 270, 408, aff(5.39, 287, 655, 5.1, 57, 62, 270))
        couple = [
            (700, 125),
            (1000, 125),
            (985, 200),
            (930, 330),
            (900, 420),
            (880, 552),
            (640, 552),
            (640, 470),
            (715, 330),
            (780, 275),
            (755, 235),
            (700, 215),
        ]
        parts = (a, poly(outer.GROUP, 8), 0.45, 3), (b, poly(couple, 14), 0.5, 3)
    else:
        a, b = (
            lay('s1', 598, 702, aff(5.13, 645, 165, 5.24, 83, 185, 598)),
            lay('s2', 838, 992, aff(5.15, 908, 715, 5.24, 83, 185, 838)),
        )
        dancers = [(-60, -60), (420, -60), (420, 620), (-60, 620)]
        nude = [(450, -60), (665, -60), (665, 200), (640, 330), (690, 620), (450, 620)]
        group = [(665, -60), (1108, -60), (1108, 552), (690, 552), (640, 330), (665, 200)]
        parts = (a, poly(dancers, 14), 0.15, 3), (b, poly(nude, 10), 0.3, 3), (b, poly(group, 10), 0.8, 1.2)
    for (n, _), where, share, soft in parts:
        pair = slopes(n / np.linalg.norm(n, axis=2, keepdims=True), np.ones((H, W), 'f4'), 0.1 * W)
        if name == 'right':
            where = where * (1 - covered())
        else:
            where = where * (1 - poly(DANCERS, 7))
        yield [cv2.GaussianBlur(np.clip(a, -2, 2).astype('f4'), (0, 0), soft) * where * share for a in pair]
    if name == 'right':
        yield from children()
        for f in FIGURES:
            yield [a * poly(f[4], f[5]) * f[6] for a in body(*f[:4])]
    else:
        picture = lay('s4', 270, 408, aff(5.39, 287, 655, 5.1, 57, 62, 270))[1]
        yield [a * poly(DANCERS, 7) * 0.85 for a in again('left-dancers.npy', picture, (640, 1190, 40, 560), 1, 768)]


def carve(name, im, parts):
    k = globals()[name]
    n, im = level(k, joined(k, parts)), level(k, im)
    # Chips in the marble that the plaster does not have.
    for x, y, r in k.chips:
        m = np.zeros((H, W), 'f4')
        cv2.circle(m, (int(x * S), int(y * S)), int(r * S), 1, -1)
        m = cv2.GaussianBlur(m, (0, 0), 5)[..., None]
        n = n * (1 - m) + cv2.GaussianBlur(n, (0, 0), 14) * m
    # Chisel marks along the top, which read as damage from the ground.
    for p in k.calm:
        n[..., :2] *= 1 - 0.65 * outer.poly(p, 12)[..., None]
    # Here the plaster was read again, close up.
    led = 1 - (covered() if name == 'right' else outer.poly(DANCERS, 7))
    n[..., :2] *= 1.45 * led[..., None]
    grey = im.mean(2)
    # The hooks that hold the marble and the wall beyond it are not carving.
    X, Y = np.meshgrid(np.arange(W) / S, np.arange(H) / S)
    ends = (X < k.ends[0]) | (X > k.ends[1] - 6) | (Y < 5)
    away = np.maximum(cv2.GaussianBlur((Y < 14).astype('f4'), (0, 0), 5), np.clip((k.ends[0] + 12 - X) / 26, 0, 1))
    for a, b in k.hooks:
        away = np.maximum(away, cv2.GaussianBlur(((Y < 20) & (X > a) & (X < b)).astype('f4'), (0, 0), 3))
    away = np.maximum(away, np.clip((X - k.ends[1] + 12) / 14, 0, 1))[..., None].astype('f4')
    n = n * (1 - away) + np.float32([0, 0, 1]) * away
    gx, gy = slopes(n, np.ones((H, W), 'f4'), 0.1 * W)
    a, b = fine(cv2.cvtColor(grey.clip(0, 255).astype('u1'), cv2.COLOR_GRAY2BGR), (-0.6, 0.75), 0.5, 9)
    gx += a * led * (1 - away[..., 0])
    gy += b * led * (1 - away[..., 0])
    for a, b in plaster(name):
        gx += a
        gy += b
    cell = 4.57 / W
    down, right = np.gradient(heads(name) / cell)
    gx += right
    gy += down
    h = integrate(gx, gy) * cell
    n = np.dstack([-gx, gy, np.ones_like(gx)])
    n /= np.linalg.norm(n, axis=2, keepdims=True)
    x0, x1, y0, y1 = k.ground
    sky = (Y > y0) & (Y < y1) & (X > x0) & (X < x1)
    # Bare ends lie level with the ground beside them, so that no edge shows where the marble stops.
    beside = [np.median(h[(Y > 15) & (Y < 330) & (abs(X - x) < 8)]) for x in (max(k.ends[0], 0) + 20, k.ends[1] - 12)]
    beside = np.interp(X[:1], (max(k.ends[0], 0), k.ends[1]), beside).astype('f4')
    plain = np.full((H, W, 3), 180, 'u1')
    finish(h, n, plain, ends, (int(y0 * S), int(y1 * S), int(x0 * S), int(x1 * S)), beside, W, H, name, 4.57, rough=0.0006)
    z = np.load(name + '-panel.npz')['h']
    look = (n @ np.float32([-0.5, 0.5, 0.7]) * 200).clip(0, 255)
    deep = (z - z.min()) / np.ptp(z) * 255
    cv2.imwrite(name + '-look.png', np.vstack([look, deep]).astype('u1'))
    print('heights, m:', np.percentile(z, [0, 2, 25, 50, 75, 98, 100]).round(4), 'ground', np.median(h[sky]).round(4))


if __name__ == '__main__':
    name, photo = sys.argv[1:]
    kept = Path(name + '-marble.npz')
    if not kept.exists():
        k = globals()[name]
        im = flat(k, photo)
        a, b, c = facing(k, im.clip(0, 255).astype('u1'))
        np.savez(kept, im=im, a=a, b=b, c=c)
    k = np.load(kept)
    carve(name, k['im'], [k[p].astype('f4') for p in 'abc'])
