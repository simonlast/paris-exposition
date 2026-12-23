"""The outer panels: the Nantes figures laid on the places A46160 gives them.

python tools/bernard/outer.py left|right, in the folder nantes.py wrote to. The left one also wants
old-left.png, the panel as tools/bernard_court.py lifts it from A46160, for the rock and the second
child, which no other picture shows. Writes <name>-panel.npz for tools/sculpture/panel.py,
<name>-tone.png and <name>-look.png."""

import sys
from pathlib import Path

import cv2
import numpy as np

sys.path.append(str(Path(__file__).resolve().parent.parent / 'sculpture'))
from relief import slopes, integrate, fine
import forms
from finish import finish

S = 1.62
W, H = round(1280 * S), round(588 * S)


def aff(sx, X, x, sy, Y, y, x0):  # crop of nantes4 whose left edge is x0 and top 43
    return np.float64([[S * sx / 4, 0, S * (x + sx * (x0 - X))], [0, S * sy / 4, S * (y + sy * (43 - Y))], [0, 0, 1]])


A4 = cv2.imread('nantes4.png', 0)


def lay(k, x0, x1, M):
    n = np.load(k + '.npy')
    im = A4[43 * 4 : 154 * 4, x0 * 4 : x1 * 4].astype('f4')
    # The plate's grain reads as shallow ripples all over the ground. Only real slopes stay.
    n = n / np.linalg.norm(n, axis=2, keepdims=True)
    lean = cv2.GaussianBlur(np.hypot(n[..., 0], n[..., 1]), (0, 0), 5)
    keep = np.clip((lean - 0.12) / 0.25, 0, 1)[..., None]
    n[..., :2] *= keep * keep * (3 - 2 * keep)
    w = lambda a: cv2.warpPerspective(a, M, (W, H), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
    return w(n), w(im)


def poly(p, soft=9):
    m = np.zeros((H, W), 'f4')
    cv2.fillPoly(m, [np.int32(np.float32(p) * S)], 1)
    return cv2.GaussianBlur(m, (0, 0), soft)


def bl(a, s):
    return cv2.resize(cv2.GaussianBlur(cv2.resize(a, (W // 4, H // 4), interpolation=cv2.INTER_AREA), (0, 0), s / 4), (W, H))


def tone(im):
    t = im / 255 + 0.12
    t = t / bl(t, 55)
    t = np.clip(t, 0.3, 1.12)
    return np.where(t > 1, 1 + (t - 1) * 0.35, t)


def plate(k):
    q = cv2.imread('old-%s.png' % k, 0)
    return cv2.resize(q, (W, H), interpolation=cv2.INTER_CUBIC).astype('f4')


def lines(im):
    L = np.log(np.minimum(im, 215) + 45)
    b = lambda q: cv2.GaussianBlur(L, (0, 0), q * S)
    return np.exp(np.clip(b(1.8) - b(16), -0.4, 0.2))


def build(name, parts, blank, rest):
    n = np.dstack([np.zeros((H, W), 'f4')] * 2 + [np.ones((H, W), 'f4')])
    t = np.ones((H, W), 'f4')
    if rest:
        n, t = rest
    for (N, I), m in parts:
        n = n * (1 - m[..., None]) + N * m[..., None]
        t = t * (1 - m) + tone(I) * m * (lines(I) if name == 'left' and I is parts[0][0][1] else 1)
    # Only the open ends are pressed to one level. The gaps between groups run on into their ground.
    ends = np.maximum.reduce([poly(b, 4) for b in blank['ends']])
    B = np.maximum(ends, poly(blank['gap'], 9))
    n = n * (1 - B[..., None]) + np.float32([0, 0, 1]) * B[..., None]
    t = t * (1 - B) + B
    n /= np.linalg.norm(n, axis=2, keepdims=True)
    mask = np.ones((H, W), 'f4')
    cell = 4.57 / W
    view = cv2.cvtColor(np.clip(t * 190, 0, 255).astype('u1'), cv2.COLOR_GRAY2BGR)
    gx, gy = slopes(n, mask, 0.1 * W)
    fx, fy = fine(view, (0.75, 0.3), 0.35, 12)
    gx += fx
    gy += fy
    h = integrate(gx, gy) * cell
    nn = np.dstack([-gx, gy, np.ones_like(gx)])
    nn /= np.linalg.norm(nn, axis=2, keepdims=True)
    lv = float(np.median(h[ends > 0.9]))
    X, Y = np.meshgrid(np.arange(W) / S, np.arange(H) / S)
    flat = cv2.cvtColor(np.clip((t ** (1 / 2.2)) * 200, 0, 255).astype('u1'), cv2.COLOR_GRAY2BGR)
    finish(
        h,
        nn,
        flat,
        (ends > 0.5) | (Y < (3 if name == 'left' else 14)) | (X < 14 if name == 'left' else X > 1130),
        (int(20 * S), int(80 * S), int(460 * S), int(640 * S))
        if name == 'left'
        else (int(20 * S), int(90 * S), int(475 * S), int(545 * S)),
        lv,
        W,
        H,
        name,
        4.57,
        0.3,
    )
    l = np.clip((nn @ np.float32([-0.5, 0.5, 0.7])) * 200, 0, 255).astype('u1')
    cv2.imwrite(
        name + '-look.png', cv2.resize(np.vstack([cv2.imread(name + '-tone.png', 0), l]), None, fx=0.75, fy=0.75, interpolation=3)
    )


GROUP = [(94, 20), (178, 12), (296, 12), (390, 14), (406, 60), (400, 120), (434, 190), (434, 250), (418, 305), (446, 282)]
GROUP += [(460, 320), (464, 560), (28, 560), (42, 470), (58, 370), (70, 300), (76, 140), (86, 90)]
DANCERS = [
    (640, 28),
    (668, 62),
    (708, 205),
    (714, 255),
    (690, 340),
    (646, 440),
    (638, 485),
    (652, 560),
    (1236, 560),
    (1236, 0),
    (640, 0),
]

if __name__ == '__main__':
    if 'right' in sys.argv:
        C = lay('s1', 598, 702, aff(5.13, 645, 165, 5.24, 83, 185, 598))
        D = lay('s2', 838, 992, aff(5.15, 908, 715, 5.24, 83, 185, 838))
        build(
            'right',
            [
                (C, poly([(-60, -60), (425, -60), (415, 100), (405, 160), (395, 230), (392, 620), (-60, 620)], 14)),
                (D, poly([(450, -60), (446, 200), (428, 270), (432, 620), (1115, 620), (1115, -60)], 14)),
            ],
            {
                'gap': [(436, 0), (500, 0), (470, 130), (440, 240), (436, 240)],
                'ends': [[(1112, 0), (1300, 0), (1300, 560), (1112, 560)]],
            },
            None,
        )
    if 'left' in sys.argv:
        A = lay('s3', 6, 110, aff(5.25, 75, 345, 5.18, 57, 53, 6))
        B = lay('s4', 270, 408, aff(5.39, 287, 655, 5.1, 57, 62, 270))
        # The rock and the second child stand only in A46160: traced there, in panel units of 1/280 m.
        G = [
            (
                22,
                [
                    (395, 341),
                    (418, 311),
                    (476, 291),
                    (535, 278),
                    (576, 264),
                    (611, 264),
                    (657, 278),
                    (751, 288),
                    (751, 589),
                    (395, 589),
                ],
            ),
            (36, [(532, 361), (548, 321), (581, 300), (634, 286), (751, 294), (751, 589), (552, 589), (567, 449), (536, 396)]),
            (
                48,
                [
                    (487, 408),
                    (505, 399),
                    (523, 408),
                    (517, 431),
                    (501, 444),
                    (493, 461),
                    (498, 490),
                    (508, 519),
                    (505, 540),
                    (479, 540),
                    (460, 519),
                    (441, 490),
                    (445, 469),
                ],
            ),
            (56, [(496, 406), (512, 397), (529, 404), (538, 421), (533, 435), (521, 438), (504, 433), (494, 420)]),
            (54, [(493, 450), (507, 447), (524, 472), (531, 495), (521, 497), (505, 479), (496, 465)]),
            (58, [(523, 448), (536, 449), (542, 465), (536, 477), (526, 468)]),
            (50, [(498, 520), (529, 515), (548, 525), (565, 520), (588, 534), (548, 542), (505, 542)]),
        ]
        R = forms.facing(cv2.GaussianBlur(cv2.resize(forms.heights((588, 1280), 1, G), (W, H)), (0, 0), 2.2), 4.57 / W)
        q = plate('left')
        q = cv2.GaussianBlur(q, (0, 0), 2)
        d = (q - bl(q, 60)) / 255
        T = np.clip(1 + d * 2.2, 0.5, 1.05).astype('f4')
        R = R.astype('f4')
        build(
            'left',
            [
                # Each group is cut along its own outline: beyond it the plate has only grain.
                (A, poly(GROUP, 5)),
                (B, poly(DANCERS, 5)),
            ],
            {
                'gap': [
                    (440, 0),
                    (425, 60),
                    (425, 170),
                    (445, 230),
                    (560, 215),
                    (650, 225),
                    (692, 240),
                    (682, 180),
                    (664, 60),
                    (657, 0),
                ],
                'ends': [[(1226, 0), (1300, 0), (1300, 560), (1226, 560)], [(-20, 0), (16, 0), (16, 560), (-20, 560)]],
            },
            (R, T),
        )
