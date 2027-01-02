"""Light and dark of the three carvings over the main gate, as name-tone.webp beside their casts.

Their hollows were rubbed with a dark wash (print PH1985:0163), so the bodies stand pale and rounded in the shade
of the hood too, where light alone leaves them flat. The wash follows the depth of our own casts. The first two
panels also take the soft tones that Albert Kahn's plates show on them, all views laid flat and averaged.

PLATES=(folder of the museum's plates) python tools/honour/tone.py"""
import os
import cv2
import numpy as np
from PIL import Image

casts = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../public/sculpture/honour-')
plates = os.environ['PLATES'] + '/'
blur = lambda v, s: cv2.GaussianBlur(v.astype('f4'), (0, 0), s)
W, H = 1392, 700
load = lambda name: np.asarray(Image.open(casts + name + '.webp').convert('RGB')).astype('f4') / 255


def depth(name):
    """The cast's height, summed up from its slopes. Mirrored, so that its edges meet."""
    n = load(name + '-normal') * 2 - 1
    up = np.clip(n[..., 2], 0.12, 1)
    a, b = -n[..., 0] / up, n[..., 1] / up
    h, w = a.shape
    a = np.block([[a, -a[:, ::-1]], [a[::-1], -a[::-1, ::-1]]])
    b = np.block([[b, b[:, ::-1]], [-b[::-1], -b[::-1, ::-1]]])
    u = np.fft.fftfreq(2 * w)[None] * 2 * np.pi
    v = np.fft.fftfreq(2 * h)[:, None] * 2 * np.pi
    d = u * u + v * v
    d[0, 0] = 1
    z = np.real(np.fft.ifft2((-1j * u * np.fft.fft2(a) - 1j * v * np.fft.fft2(b)) / d))[:h, :w]
    return (z - z.min()).astype('f4')


def wash(z):
    part = lambda s: np.tanh((z - blur(z, s)) / (1.2 * np.std(z - blur(z, s))))
    rise = 0.5 + 0.5 * (0.5 * part(60) + 0.3 * part(16) + 0.2 * part(4))
    t = np.clip((rise - 0.25) / 0.75, 0, 1)
    crown = z / np.maximum(blur(cv2.dilate(z, np.ones((61, 61))), 30), 1e-3)
    return (0.55 + 0.75 * t * t * (3 - 2 * t)) * (0.55 + 0.45 * crown**1.5)


def flat(name, corners):
    a = cv2.imread(plates + name + '.jpg').mean(2).astype('f4')
    square = np.float32([(0, 0), (W, 0), (W, H), (0, H)])
    M = cv2.getPerspectiveTransform(np.float32(corners(a.shape[0])), square)
    return cv2.warpPerspective(a, M, (W, H), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)


def even(v, s):
    v = blur(v, 3)
    m = blur(v, s)
    return (v - m) / (np.sqrt(blur((v - m) ** 2, s)) + 3)


def onto(v, target, start=None):
    M = np.eye(3, dtype='f4')
    fit, M = cv2.findTransformECC(even(target, 60), even(v, 60), M, cv2.MOTION_HOMOGRAPHY, (3, 200, 1e-6), None, 9)
    print(f'{fit:.2f}', end=' ')
    how = cv2.INTER_CUBIC | cv2.WARP_INVERSE_MAP
    return cv2.warpPerspective(v, M, (W, H), flags=how, borderMode=cv2.BORDER_REPLICATE)


def trades(x0, y0, x1, y1, c):
    def corners(high):
        k = 1.415 * high / 700
        s = (int(x1 * k) - int(x0 * k)) / 1000
        return [(int(x0 * k) + x * s, int(y0 * k) + y * s) for x, y in c]

    return corners


def dance(x0, y0, q, c):
    return lambda high: [(x0 + x * q, y0 + y * q) for x, y in c]


views = {
    'trades': [
        ('A46338S', trades(108, 230, 180, 272, [(72, 82), (908, 80), (908, 495), (76, 492)])),
        ('A46338S', trades(462, 230, 536, 272, [(108, 84), (912, 95), (912, 487), (112, 480)])),
        ('A46339S', trades(108, 222, 178, 264, [(100, 92), (967, 95), (968, 522), (105, 520)])),
        ('A46339S', trades(464, 224, 536, 266, [(124, 85), (952, 85), (948, 490), (124, 485)])),
    ],
    'dance': [
        ('A46138S', dance(724, 804, 0.191, [(106, 172), (878, 232), (878, 692), (108, 652)])),
        ('A46137S', dance(728, 817, 0.190, [(108, 210), (882, 272), (882, 728), (110, 688)])),
    ],
    'seven': [],
}
for name, shots in views.items():
    z = depth(name)
    tone = wash(z)
    if shots:
        flats = [flat(*s) for s in shots]
        # Every view on the first, then all of them on the cast. A wide mean takes sun and shade out.
        flats = [flats[0], *(onto(v, flats[0]) for v in flats[1:])]
        seen = np.mean([even(v, 110) for v in flats], 0).astype('f4')
        seen = onto(seen * 40 + 128, cv2.resize(wash(z), (W, H)) * 160)
        seen = blur((seen - 128) / 40, 2)
        seen = cv2.resize(seen, (z.shape[1], z.shape[0]))
        tone = tone**0.6 * np.exp(0.26 * np.clip(seen, -1.6, 1.8))
    # Middle of the figures at .8, which the shader takes as their own colour.
    tone *= 0.8 / np.percentile(tone, 70)
    # The lines are deep already in the shade map: here they only stay a little darker, or they turn black.
    tone = np.where(tone < 0.8, 0.8 * (np.clip(tone, 0, 0.8) / 0.8) ** 0.42, tone)
    small = cv2.resize(tone, (768, 768 * z.shape[0] // z.shape[1]), interpolation=cv2.INTER_AREA)
    picture = Image.fromarray(np.uint8(np.clip(small, 0.3, 1) * 255)).convert('RGB')
    picture.save(casts + name + '-tone.webp', quality=84, method=6)
    print(name, picture.size)
