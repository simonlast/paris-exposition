"""Copy the painted flowers and the cast frame over the doors of the
Horticulture hall from A46205, the 2000 px plate of 7 September 1925.

The frame is laid flat by its own five corners, whose sizes come from the
camera solved on the official plan. Only film grain is taken out. The flowers
stay a picture. The frame and the blocks beside it become heights: the sun
came down from the upper right, so each point is as bright as its slope
towards that sun, and adding up those slopes gives the form.

python3 tools/horticulture.py PLATE OUT    write public/paintings/horticulture.webp
                                           and OUT/frame.npz, OUT/block.npz
python3 tools/sculpture/panel.py OUT/frame.npz public/sculpture/horticulture-frame ...

Needs bm3d and opencv.
"""
import sys
from pathlib import Path

import bm3d
import cv2
import numpy as np

root = Path(__file__).resolve().parent.parent
fine = 200  # pixels per metre
# Corners in the plate, and in metres from the middle of the front.
frame = [(704, 386, 0, 7.57), (549, 622, -2.28, 6.02), (884, 519, 2.28, 6.02), (553, 960, -2.28, 2.89), (886, 924, 2.28, 2.89)]
block = [(888, 573, 2.33, 5.6), (965, 550, 3.13, 5.6), (965, 641, 3.13, 4.91), (887, 666, 2.33, 4.91)]
half, foot, side, peak = 2.28, 2.89, 6.02, 7.57  # of the frame
light = np.float32([0.42, 0.91])  # towards the sun, along the wall: right, up


linear = lambda a: ((np.float32(a) / 255 + 0.055) / 1.055) ** 2.4
screen = lambda a: 1.055 * a ** (1 / 2.4) - 0.055


def flat(plate, marks, x0, x1, y0, y1):
    m = np.float64(marks)
    to = np.c_[(m[:, 2] - x0) * fine, (y1 - m[:, 3]) * fine]
    h, _ = cv2.findHomography(m[:, :2], to)
    miss = cv2.perspectiveTransform(m[None, :, :2], h)[0] - to
    print('corners within', np.abs(miss).max().round(1), 'px of', fine, 'to the metre')
    return cv2.warpPerspective(plate, h, (round((x1 - x0) * fine), round((y1 - y0) * fine)), flags=cv2.INTER_CUBIC)


def quiet(a, amount):
    """The plate without its grain, worked at its own resolution."""
    lab = cv2.cvtColor(np.float32(a) / 255, cv2.COLOR_BGR2LAB)
    out = [bm3d.bm3d(lab[..., 0] / 100, 0.035 * amount) * 100]
    for i in (1, 2):
        less = cv2.resize(lab[..., i], None, fx=0.5, fy=0.5, interpolation=cv2.INTER_AREA)
        out.append(cv2.resize(np.float32(bm3d.bm3d(less / 100, 0.09 * amount) * 100), lab.shape[1::-1], interpolation=cv2.INTER_CUBIC))
    return np.float32(np.dstack(out))


def heights(tone, mask):
    """Sum the slopes towards the light, keeping the surface level across it."""
    blur = lambda a, s: cv2.GaussianBlur(a, (0, 0), s)
    log = np.log(np.maximum(tone, 1))
    broad = 0.16 * fine
    log = (log - blur(log * mask, broad) / np.maximum(blur(mask, broad), 0.02)) * mask
    # A face turned to the sun is brighter, one turned away darker.
    slope = np.clip(log * 8, -3.6, 2.8)
    # Least squares in waves: |dh/ds + slope|^2 along the light, a little
    # stiffness across it, and no broad swell. The sun shines down the wall, so
    # a rise towards it turns the face away.
    pad = 2 * round(broad)
    t = np.pad(slope, pad)
    v, u = (2j * np.pi * np.fft.fftfreq(n) for n in t.shape)
    lx, ly = light / np.hypot(*light)
    along, across = lx * u[None] - ly * v[:, None], ly * u[None] + lx * v[:, None]
    wave = np.fft.fft2(-t) * np.conj(along) / (abs(along) ** 2 + 0.12 * abs(across) ** 2 + 0.0012)
    return np.float32(np.fft.ifft2(wave).real[pad:-pad, pad:-pad] * mask / fine)


def local(tone, mask):
    """The plate's own light and shade without its broad changes."""
    blur = lambda a: cv2.GaussianBlur(a, (0, 0), 0.1 * fine)
    return np.float32(np.where(mask > 0, tone / np.maximum(blur(tone * mask) / np.maximum(blur(mask), 0.02), 1), 1))


def save(name, h, metres, out, **more):
    gy, gx = np.gradient(h * fine)
    n = np.dstack([-gx, gy, np.ones_like(h)])
    n /= np.linalg.norm(n, axis=2, keepdims=True)
    np.savez(out / f'{name}.npz', h=h, n=np.float32(n), metres=metres, **more)
    side = np.clip(n @ np.array([0.38, 0.62, 0.68]), 0, 1) ** (1 / 2.2) * 230
    cv2.imwrite(str(out / f'{name}-check.png'), side)
    print(name, 'mm, 2nd to 98th', np.percentile(h[h != 0], [2, 98]).round(4) * 1000)


def outline(points, shape, x0, y1):
    a = np.zeros(shape, np.uint8)
    cv2.fillPoly(a, [np.int32(np.round([((x - x0) * fine, (y1 - y) * fine) for x, y in points]))], 1)
    return np.float32(a)


if __name__ == '__main__':
    plate, out = cv2.imread(sys.argv[1]), Path(sys.argv[2])
    left, top, right, low = 480, 330, 1010, 1000  # the part of the plate with the frame
    clean = np.zeros_like(plate, np.float32)
    lab = quiet(plate[top:low, left:right], 1)
    clean[top:low, left:right] = np.clip(cv2.cvtColor(lab, cv2.COLOR_LAB2BGR), 0, 1) * 255

    # The frame lies 8 cm behind the front, so it shows 95 mm further right and
    # 30 mm lower than the corners it is laid flat by.
    x0, y1 = -half, 7.6
    f = flat(clean, frame, x0 + 0.095, half + 0.095, foot - 0.03, y1 - 0.03)
    wide = f.shape[1]
    grey = lambda a: cv2.cvtColor(np.float32(a), cv2.COLOR_BGR2GRAY)
    whole = [(-half, foot), (half, foot), (half, side), (0, peak), (-half, side)]
    inner = [(-1.97, 3.58), (1.97, 3.58), (1.97, 5.86), (0, 7.15), (-1.97, 5.86)]
    body = outline(whole, f.shape[:2], x0, y1)
    hole = outline(inner, f.shape[:2], x0, y1)
    hole = cv2.dilate(hole, np.ones((5, 5)))
    # Not solved: the strip shaded by the front, and the words, which are cut
    # as letters in the scene.
    seen = outline([(x * 0.94, y - 0.13 if y > 5 else y) for x, y in whole], f.shape[:2], x0, y1) * (1 - hole)
    rows = lambda a, b: slice(round((y1 - b) * fine), round((y1 - a) * fine))
    tone = grey(f)
    seen[rows(foot, 3.2)] = 0
    # Five roses under the picture come from one mould: average them.
    band, step = rows(3.2, 3.56), 0.822 * fine
    strip = tone[band]
    x = np.arange(wide, dtype=np.float32)
    turns = []
    for k in range(-4, 5):
        at = x + k * step
        q = cv2.remap(strip, np.float32(np.tile(at, (len(strip), 1))), np.float32(np.tile(np.arange(len(strip))[:, None], (1, wide))),
                      cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
        q[:, (at < 0.31 * fine) | (at > wide - 0.32 * fine)] = np.nan
        turns.append(q / np.nanmean(q))
    middle = slice(round(0.33 * fine), wide - round(0.33 * fine))
    mean = np.nanmean(turns, 0)
    tone[band, middle] = mean[:, middle] * strip.mean()
    h = heights(tone, seen)
    ground = np.percentile(h[seen > 0], 12)
    h = np.where(seen > 0, h - ground, 0)
    # The front hides the outer strip on the right. The left one is turned over.
    cut = round(0.11 * fine)
    ramp = np.clip((x - (wide - cut)) / 8, 0, 1)
    h = np.where((body > 0) & (hole == 0), h * (1 - ramp) + h[:, ::-1] * ramp, 0)
    save('frame', np.float32(np.maximum(h, 0)), 2 * half, out, mask=body * (1 - hole), tone=local(tone, seen))

    b = grey(flat(clean, block, 2.38, 3.1, 4.95, 5.55))
    h = heights(b, np.ones_like(b))
    save('block', np.maximum(h - np.percentile(h, 10), 0), 0.72, out, tone=local(b, np.ones_like(b)))

    # The picture, with its name taken out. The scene sets the letters.
    p = flat(clean, frame, -1.97 + 0.095, 1.97 + 0.095, 3.58 - 0.03, 7.15 - 0.03)
    at = lambda x, y: (round((x + 1.97) * fine), round((7.15 - y) * fine))
    words = np.zeros(p.shape[:2], np.uint8)
    (a, c), (b, d) = at(-1.7, 4.53), at(1.7, 3.95)
    g = grey(p)
    words[c:d, a:b] = g[c:d, a:b] < 172
    words = cv2.dilate(words, np.ones((11, 11)))
    p = cv2.inpaint(np.uint8(np.clip(p, 0, 255)), words, 9, cv2.INPAINT_TELEA)
    plain = cv2.GaussianBlur(p, (0, 0), 16)
    m = cv2.GaussianBlur(np.float32(words), (0, 0), 3)[..., None]
    p = np.uint8(p * (1 - m) + plain * m)
    # Paint is darker than sunlit paint on a plate: white at 0.78, a thin haze off.
    q = np.clip((linear(p) / linear(np.float32(238)) - 0.02) / 0.98, 0, 1) ** 1.18 * 0.78
    p = np.uint8(np.clip(screen(q), 0, 1) * 255)
    p = cv2.resize(p, None, fx=1.3, fy=1.3, interpolation=cv2.INTER_CUBIC)
    cv2.imwrite(str(root / 'public/paintings/horticulture.webp'), p, [cv2.IMWRITE_WEBP_QUALITY, 88])
    cv2.imwrite(str(out / 'picture.png'), p)
