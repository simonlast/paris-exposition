"""The outer panels: the Nantes figures laid on the places A46160 gives them. Since 23 December marble.py carves both
panels from the marble and takes only the plaster's depth from here.

python tools/bernard/outer.py left|right, in the folder nantes.py wrote to. The left one also wants
old-left.png, the panel as tools/bernard_court.py lifts it from A46160, for the rock and the second
child, which no other picture shows. Writes <name>-panel.npz for tools/sculpture/panel.py,
<name>-tone.png and <name>-look.png. The panels are packed with --faces 40000 --far 3000 --map 2048
--depth 1.25 --back 0.005."""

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
        # She kneels against it, head bowed over her drawn-up knee.
        child = [
            (
                40,
                [
                    (498, 402),
                    (478, 422),
                    (458, 446),
                    (446, 474),
                    (448, 504),
                    (462, 530),
                    (484, 545),
                    (512, 543),
                    (516, 515),
                    (500, 490),
                    (496, 462),
                    (506, 436),
                ],
            ),
            (46, [(474, 520), (498, 508), (530, 512), (560, 520), (588, 535), (572, 544), (530, 547), (488, 547)]),
            (50, [(496, 520), (508, 496), (528, 470), (541, 466), (548, 478), (540, 502), (526, 528), (506, 536)]),
            (54, [(486, 446), (500, 440), (512, 462), (532, 474), (545, 468), (548, 480), (532, 490), (508, 482), (492, 466)]),
            (58, [(500, 398), (518, 394), (533, 404), (539, 422), (533, 440), (518, 446), (502, 438), (494, 418)]),
        ]
        back = [
            (395, 345),
            (410, 318),
            (440, 304),
            (490, 294),
            (540, 281),
            (580, 266),
            (611, 262),
            (660, 276),
            (751, 287),
            (780, 589),
            (395, 589),
        ]
        front = [
            (541, 352),
            (552, 326),
            (580, 302),
            (612, 291),
            (645, 287),
            (751, 297),
            (780, 589),
            (470, 589),
            (505, 500),
            (536, 420),
        ]
        q = plate('left')
        q = cv2.GaussianBlur(q, (0, 0), 2)
        d = (q - bl(q, 60)) / 255
        stone = np.zeros((H, W), 'f4')
        for height, wide, p in ((28, 45, back), (54, 80, front)):
            m = np.zeros((H, W), 'u1')
            cv2.fillPoly(m, [np.int32(np.float32(p) * S)], 1)
            r = np.clip(cv2.distanceTransform(m, cv2.DIST_L2, 5) / (wide * S), 0, 1)
            r = np.sqrt(1 - (1 - r) ** 2)
            stone = np.maximum(stone, height * (m > 0) * (0.25 + 0.75 * r))
        # The hollows of the rock are the dark places of A46160, evened: round the child and along the dancer.
        # The edge of the eave's shadow (y 340 to 400) is light, not carving.
        Y = np.arange(H)[:, None] / S
        eave = 1 - np.exp(-(((Y - 370) / 28) ** 2))
        stone += 170 * eave * np.clip(cv2.GaussianBlur(d, (0, 0), 5), -0.2, 0.04) * (stone > 0)
        G = cv2.resize(forms.heights((588, 1280), 1, child), (W, H))
        G = np.maximum(G, cv2.GaussianBlur(stone, (0, 0), 3).astype('f4') / 1000)
        R = forms.facing(cv2.GaussianBlur(G, (0, 0), 2), 4.57 / W)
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
