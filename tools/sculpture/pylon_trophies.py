"""The carved trophies on the pylons of the Pont Alexandre III, read from a street photograph of today.

  python tools/sculpture/pylon_trophies.py <work folder>

The stone still stands, so an open photograph of 2024 (Panoramax 0aefc123-8781-499f-a638-2d5396671289, Immergis,
Licence Ouverte 2.0) shows the same carving as Rol 753 of 1925, and more of it. Eight corners of the pylon, whose
measures come from the laser survey, fix the camera. A side is then laid flat, enlarged four times, and Marigold reads
the way its surface faces. The outline is traced on the flat picture. Which way things stand out is read, how far is
estimated. Writes <name>.npz for tools/sculpture/panel.py: --depth 1 --cut --whole --back 0 --faces 16000 --far 1500."""

import json
import math
import sys
import urllib.request
from pathlib import Path

import cv2
import numpy as np
from relief import blur, integrate
from slope import settle, slopes

PHOTO = '0aefc123-8781-499f-a638-2d5396671289'
# The drive's camera: 95 degrees across 4096 pixels, looking level.
FOCAL = 2048 / math.tan(math.radians(47.5))
# Turned towards the pylon, in degrees, and where its corners then lie in a picture of 1100 x 1700.
TURN, LIFT, WIDE = 34, 15, 24
COPING, CORNICE, BED, FRIEZE = (3.02, 17.44), (2.69, 4.35), (2.07, 15.5), (2.2, 3.6)
SEEN = [
    (CORNICE, -1, 1, 441, 1288),
    (CORNICE, 1, 1, 752, 1328),
    (CORNICE, -1, -1, 193, 1300),
    (COPING, -1, -1, 235, 348),
    (BED, -1, 1, 484, 398),
    (BED, 1, 1, 697, 470),
    (BED, -1, -1, 313, 460),
    (FRIEZE, -1, 1, 438, 1345),
]
S = 360  # points to the metre
# x from, to, y from, to, distance of the plane from the axis; outlines in points of the flat picture, with how far each
# part swells and over what width, in metres.
PIECES = {
    'pylon-trophy': (
        (-1, 1, 9.9, 14.5, 1.4),
        [
            (0.17, 0.2, [(205, 147), (250, 97), (330, 78), (430, 80), (495, 117), (500, 182), (485, 257), (470, 307), (425, 340), (370, 318), (300, 296), (235, 307), (215, 262), (200, 202)]),
            (0.1, 0.26, [(100, 307), (180, 307), (240, 318), (340, 312), (400, 357), (480, 342), (590, 332), (580, 372), (560, 432), (510, 457), (520, 492), (480, 522), (440, 547), (455, 592), (420, 622), (365, 624), (285, 592), (290, 562), (240, 527), (150, 512), (95, 492), (120, 422), (90, 382)]),
            (0.06, 0.12, [(88, 632), (150, 622), (215, 652), (240, 712), (232, 725), (180, 712), (120, 700), (92, 672)]),
            (0.035, 0.03, [(232, 716), (246, 600), (290, 535), (302, 546), (262, 606), (248, 722)]),
            (0.045, 0.04, [(112, 690), (118, 800), (118, 880), (168, 1010), (140, 1015), (100, 900), (92, 830), (98, 690)]),
            (0.035, 0.03, [(478, 500), (494, 500), (522, 600), (536, 680), (518, 680), (504, 604)]),
            (0.06, 0.12, [(500, 672), (580, 657), (640, 692), (652, 745), (620, 742), (560, 760), (520, 735)]),
            (0.04, 0.035, [(632, 720), (664, 772), (660, 832), (640, 892), (608, 940), (580, 1010), (562, 1006), (590, 930), (624, 880), (644, 822), (644, 772), (626, 740)]),
            (0.15, 0.3, [(100, 1072), (150, 1125), (240, 1082), (290, 1130), (360, 1072), (400, 1022), (460, 1062), (500, 1102), (550, 1162), (600, 1122), (560, 1202), (510, 1232), (520, 1272), (600, 1342), (560, 1372), (500, 1402), (470, 1427), (430, 1442), (440, 1482), (535, 1512), (440, 1522), (370, 1542), (380, 1617), (340, 1630), (280, 1572), (285, 1522), (210, 1512), (180, 1457), (240, 1452), (200, 1402), (110, 1342), (110, 1292), (200, 1262), (215, 1182), (130, 1132)]),
        ],
    ),
    'pylon-prow': (
        (-1.5, 1.5, 1.3, 3.75, 2.2),
        [
            # What they all lie on, so that no wall shows between them.
            (0.055, 0.12, [(292, 216), (518, 184), (605, 178), (697, 194), (726, 313), (810, 251), (896, 270), (972, 283), (977, 432), (956, 475), (931, 605), (821, 691), (718, 783), (648, 756), (518, 648), (356, 605), (324, 464)]),
            # The scroll that holds it, and the band down from it.
            (0.24, 0.13, [(531, 78), (562, 65), (734, 78), (743, 99), (741, 173), (691, 179), (670, 199), (626, 194), (589, 175), (545, 151), (529, 119)]),
            (0.13, 0.12, [(589, 184), (683, 192), (693, 259), (721, 315), (691, 335), (648, 330), (610, 294), (589, 243)]),
            # Leaves and coral at the left.
            (0.07, 0.25, [(235, 283), (297, 194), (454, 194), (518, 173), (589, 184), (605, 292), (540, 324), (464, 356), (356, 454), (356, 508), (367, 637), (248, 637), (140, 572), (184, 475), (281, 464), (243, 367)]),
            # The roll of cloth.
            (0.2, 0.1, [(324, 313), (373, 302), (432, 308), (486, 326), (605, 320), (691, 335), (739, 320), (745, 378), (713, 421), (616, 438), (529, 428), (464, 391), (378, 367), (329, 348)]),
            # The woman: cloth at her shoulder, body, arms, head.
            (0.17, 0.14, [(726, 324), (810, 265), (837, 324), (832, 378), (864, 432), (745, 434), (721, 410)]),
            (0.22, 0.14, [(812, 324), (832, 289), (918, 292), (985, 283), (991, 324), (957, 367), (972, 432), (1004, 475), (918, 464), (799, 445), (834, 378)]),
            (0.3, 0.08, [(825, 221), (842, 201), (880, 199), (903, 216), (909, 254), (894, 285), (864, 292), (840, 275)], 'whole'),
            (0.24, 0.07, [(914, 265), (937, 231), (964, 233), (985, 259), (1017, 308), (1015, 341), (977, 356), (948, 324)]),
            # The hull.
            (0.34, 0.24, [(459, 454), (605, 445), (745, 441), (918, 459), (950, 491), (931, 540), (880, 589), (799, 659), (745, 713), (707, 745), (659, 702), (562, 675), (508, 626), (486, 562), (356, 605), (351, 508)]),
            # Shells and foam under it.
            (0.15, 0.27, [(491, 616), (562, 637), (648, 691), (713, 734), (778, 680), (864, 605), (918, 545), (977, 529), (1004, 605), (940, 659), (864, 670), (799, 724), (745, 756), (734, 783), (691, 801), (653, 783), (637, 751), (572, 713), (518, 680)]),
        ],
    ),
}

# How much is used of the traced swelling, of Marigold's reading and of the light. The prow stands half a metre out, and
# Marigold reads its forms well but far too shallow. Where the parts of the trophy are leaves, the light says more.
MASS = {'pylon-trophy': (0.6, 1.4, 1.2, 0.27), 'pylon-prow': (0.9, 3.6, 0.35, 0.27)}


def photo(folder):
    path = folder / 'pylon.jpg'
    if not path.exists():
        ask = {'headers': {'User-Agent': 'photo-catalogue/0.1'}}
        item = f'https://api.panoramax.xyz/api/search?ids={PHOTO}'
        found = json.load(urllib.request.urlopen(urllib.request.Request(item, **ask), timeout=60))
        link = found['features'][0]['assets']['hd']['href']
        path.write_bytes(urllib.request.urlopen(urllib.request.Request(link, **ask), timeout=60).read())
    return cv2.imread(str(path))


def flat(im, box, s):
    """The plane z of the pylon's side, seen square on, at s points to the metre."""
    f = 550 / math.tan(math.radians(WIDE / 2))
    eye = np.array([[f, 0, 550], [0, f, 850], [0, 0, 1]])
    world = np.array([(i * p[0], p[1], j * p[0]) for p, i, j, _, _ in SEEN], float)
    seen = np.array([q[3:] for q in SEEN], float)
    _, r, t = cv2.solvePnP(world, seen, eye, None, flags=cv2.SOLVEPNP_EPNP)
    _, r, t = cv2.solvePnP(world, seen, eye, None, r, t, True, flags=cv2.SOLVEPNP_ITERATIVE)
    x0, x1, y0, y1, z = box
    x, y = np.meshgrid(np.linspace(x0, x1, round((x1 - x0) * s)), np.linspace(y1, y0, round((y1 - y0) * s)))
    at = cv2.projectPoints(np.stack([x, y, 0 * x + z], -1).reshape(-1, 3), r, t, eye, None)[0].reshape(*x.shape, 2)
    # Back from the turned picture to the photograph.
    u, v, w = (at[..., 0] + 0.5 - 550) / f, -(at[..., 1] + 0.5 - 850) / f, 1
    p, a = math.radians(LIFT), math.radians(TURN)
    up, on = v * math.cos(p) + w * math.sin(p), w * math.cos(p) - v * math.sin(p)
    side, ahead = u * math.cos(a) + on * math.sin(a), on * math.cos(a) - u * math.sin(a)
    h, w = im.shape[:2]
    return cv2.remap(
        im,
        (w / 2 + FOCAL * side / ahead - 0.5).astype('f4'),
        (h / 2 - FOCAL * up / ahead - 0.5).astype('f4'),
        cv2.INTER_CUBIC,
    )


def enlarged(a):
    import torch
    from transformers import Swin2SRForImageSuperResolution, Swin2SRImageProcessor

    name = 'caidas/swin2SR-realworld-sr-x4-64-bsrgan-psnr'
    net, prep = Swin2SRForImageSuperResolution.from_pretrained(name).eval(), Swin2SRImageProcessor.from_pretrained(name)
    h, w = a.shape[:2]
    out, share = np.zeros((h * 4, w * 4, 3), 'f4'), np.zeros((h * 4, 1, 1), 'f4')
    for y in range(0, h, 130):
        t, b = max(0, y - 16), min(h, y + 146)
        with torch.no_grad():
            u = net(**prep(a[t:b, :, ::-1].copy(), return_tensors='pt')).reconstruction[0]
        u = (u.clamp(0, 1).permute(1, 2, 0).numpy() * 255)[..., ::-1][: (b - t) * 4, : w * 4]
        i = np.arange(len(u))
        near = np.minimum(i, i[::-1]).clip(1, 60)[:, None, None].astype('f4')
        out[t * 4 : b * 4] += u * near
        share[t * 4 : b * 4] += near
    return np.clip(out / share, 0, 255).astype('u1')


def facing(im, seeds=(1, 2, 3)):
    """Marigold's normals, the mean of several readings, so that what only one of them sees goes."""
    import torch
    from diffusers import MarigoldNormalsPipeline
    from PIL import Image

    pipe = MarigoldNormalsPipeline.from_pretrained('prs-eth/marigold-normals-v1-1', use_safetensors=True)
    pipe.set_progress_bar_config(disable=True)
    total, h = 0, im.shape[0]
    for seed in seeds:
        n, share = np.zeros((*im.shape[:2], 3), 'f4'), np.zeros((h, 1, 1), 'f4')
        parts = [(0, h)] if h < 1100 else [(0, 900), (h - 900, h)]
        for a, b in parts:
            rng = torch.Generator().manual_seed(seed)
            q = pipe(Image.fromarray(im[a:b, :, ::-1].copy()), num_inference_steps=4, processing_resolution=768, generator=rng)
            i = np.arange(b - a)
            near = np.minimum(i + 900 * (a == 0), i[::-1] + 900 * (b == h)).clip(1, 200)[:, None, None].astype('f4')
            n[a:b] += cv2.resize(np.asarray(q.prediction[0], 'f4'), (im.shape[1], b - a)) * near
            share[a:b] += near
        total = total + n / share
    return total / np.linalg.norm(total, axis=2, keepdims=True)


def wall(y):
    """How far the pedestal's foot stands out before its face, by height (src/places/bridge/pylon.ts)."""
    return np.interp(y, [1.51, 1.6, 1.74, 1.86, 2, 2.12, 2.24, 2.32], [0.53, 0.46, 0.34, 0.24, 0.16, 0.1, 0.06, 0]).astype('f4')


def smooth(m, s):
    """A traced outline without its corners."""
    return (blur(m.astype('f4'), s) > 0.5).astype('u1')


def carve(view, n, box, parts, mass):
    R, C = n.shape[:2]
    whole, swell, leafy = np.zeros((R, C), 'u1'), np.zeros((R, C), 'f4'), np.zeros((R, C), 'f4')
    floor = np.full((R, C), -1, 'f4')
    for high, wide, line, *kind in parts:
        m = np.zeros((R, C), 'u1')
        cv2.fillPoly(m, [np.int32(line)], 1, cv2.LINE_8)
        if m.sum() > 9000:
            m = smooth(m, 9)
        whole |= m
        r = np.clip(cv2.distanceTransform(m, cv2.DIST_L2, 5) / (wide * S), 0, 1)
        # A limb is round. Leaves, coral and cloth rise slowly from the wall.
        limb = high > 0.6 * wide
        rise = high * (np.sqrt(1 - (1 - r) ** 2) if limb else r * r * (3 - 2 * r))
        leafy = np.where((m > 0) & (rise >= swell), 0 if limb else 1, leafy)
        swell = np.maximum(swell, rise)
        if kind:
            # The woman's face is black with soot, which is not a hole.
            floor = np.where(m > 0, mass[0] * rise - 0.02, floor)
    m = blur(whole.astype('f4'), 2)

    def level(q, wide):
        return q - blur(q * m, wide) / np.maximum(blur(m, wide), 0.05)

    # The whole limbs and the face, as Marigold faces them. What the camera's slant adds is taken out.
    z = np.clip(n[..., 2], 0.3, 1)
    soft = (0.16 if mass[1] < 2 else 0.3) * S
    gx, gy = (level(g, soft) * m for g in (-n[..., 0] / z, n[..., 1] / z))
    read = level(integrate(gx, gy) / S, soft)
    # Marigold sees leaves and ribbons as marks on a flat wall. Those come from the light of that grey day, which fell
    # from above: a face turned up is pale, one turned down is dark, and a deep cut is dark whichever way it runs.
    tone = blur(cv2.cvtColor(view, cv2.COLOR_BGR2GRAY), 1.5) + 4
    near = blur(tone * m, 0.12 * S) / np.maximum(blur(m, 0.12 * S), 0.02)
    tone = np.where(m > 0.02, tone / np.maximum(near, 1), 1)
    lit = 0
    for reach in (22, 60):
        lit = lit + settle(slopes(1 + 4 * (tone - 1), angle=100, reach=reach), 24, 24) / S
    cut = blur(np.clip(0.93 - tone, 0, 0.45), 2) * mass[3]
    leafy = np.maximum(blur(leafy.astype('f4'), 4), mass[2])
    h = mass[0] * blur(swell, 4) + np.maximum(mass[1] * read, -0.05) + leafy * lit - (0.4 + 0.6 * leafy) * cut
    h = np.maximum(h, floor)
    # Only what stands clear of the wall is carving, so the outline is the light's and not the pencil's.
    h = blur(h, 1.6) - 0.004
    h = np.where(whole > 0, h, -0.03)
    kept = cv2.morphologyEx(((h > 0) & (whole > 0)).astype('u1'), cv2.MORPH_OPEN, np.ones((5, 5), 'u1'))
    # Between leaves that nearly meet one sees the ground of the piece, never a hole.
    disc = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (23, 23))
    kept = cv2.morphologyEx(cv2.copyMakeBorder(kept, 40, 40, 40, 40, cv2.BORDER_CONSTANT), cv2.MORPH_CLOSE, disc)[40:-40, 40:-40]
    count, label, stats, _ = cv2.connectedComponentsWithStats(kept)
    for i in range(1, count):
        if stats[i, 4] < 1500:
            kept[label == i] = 0
    h = blur(np.where(kept > 0, np.maximum(h, 0.01), -0.02), 1)
    y = np.linspace(box[3], box[2], R)
    foot = wall(y)[:, None] if box[4] > 2 else 0 * y[:, None].astype('f4')
    gy, gx = np.gradient(h, 1 / S)
    tilt = np.dstack([-gx, gy, np.ones_like(h)]).astype('f4')
    tilt /= np.linalg.norm(tilt, axis=2, keepdims=True)
    edge = cv2.dilate(kept, np.ones((5, 5), 'u1'))
    return dict(h=h + foot, n=tilt, mask=edge, behind=np.broadcast_to(0.03 - foot, h.shape).astype('f4'), metres=box[1] - box[0])


if __name__ == '__main__':
    folder = Path(sys.argv[1])
    folder.mkdir(parents=True, exist_ok=True)
    for name, (box, parts) in PIECES.items():
        view, read = folder / f'{name}-flat.png', folder / f'{name}-facing.npy'
        if not view.exists() and len(sys.argv) < 3:
            cv2.imwrite(str(view), enlarged(flat(photo(folder), box, S / 4)))
        if not read.exists():
            np.save(read, facing(cv2.imread(str(view))))
        d = carve(cv2.imread(str(view)), np.load(read), box, parts, MASS[name])
        np.savez(folder / f'{name}.npz', **d)
        lit = np.clip(d['n'] @ np.float32([-0.45, 0.6, 0.66]), 0, 1) ** (1 / 2.2) * 230
        cv2.imwrite(str(folder / f'{name}-check.png'), np.hstack([cv2.cvtColor(cv2.imread(str(view)), cv2.COLOR_BGR2GRAY), lit.astype('u1')]))
        print(name, d['h'].shape, 'stands out', round(float(d['h'].max()), 2), 'm', flush=True)
