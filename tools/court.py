"""Glazes of the flower court, unrolled from the photographs.
Usage: python3 tools/court.py <folder of plates> <folder for the checks>"""
import sys
from pathlib import Path

import cv2
import numpy as np

folder, out = Path(sys.argv[1]), Path(sys.argv[2])
to = Path(__file__).parents[1] / 'public/paintings'


def unroll(plate, rows, middle, sag, size, share=0.98, seen=(-66, 66)):
    """Lay the seen half of a jar flat. `rows` are y and half width in pixels of
    the 2000 wide plate. `sag` is how far the rows bend towards the viewer."""
    a = cv2.imread(str(folder / f'{plate}.jpg'))
    y, r = np.array(rows, float).T
    H, W = size
    v = np.linspace(y[0], y[-1], H)
    turn = np.radians(np.linspace(*seen, W))
    girth = np.interp(v, y, r)[:, None] * share
    mx = np.float32(np.interp(v, *middle)[:, None] + girth * np.sin(turn)[None])
    my = np.float32(v[:, None] - np.interp(v, *sag)[:, None] * (1 - np.cos(turn)[None]))
    return np.float32(cv2.remap(a, mx, my, cv2.INTER_CUBIC))


def finish(name, flat):
    flat = cv2.fastNlMeansDenoisingColored(np.uint8(np.clip(flat, 0, 255)), None, 4, 9, 5, 15).astype(np.float32)
    # Take out the light round the body, keep the runs of the glaze.
    light = cv2.GaussianBlur(flat.mean(0).mean(1)[None], (0, 0), 90, borderType=cv2.BORDER_REPLICATE)
    flat *= (light.mean() / light)[..., None]
    # The strip goes round the jar three or four times. Its ends melt into each other.
    H, W = flat.shape[:2]
    n = W // 11
    t = np.linspace(0, 1, n)[None, :, None]
    t = t * t * (3 - 2 * t)
    join = flat[:, W - n :] * (1 - t) + flat[:, :n] * t
    strip = np.concatenate([join, flat[:, n : W - n]], 1)
    strip = np.uint8(np.clip(strip, 0, 255))
    print(name, strip.shape, strip.reshape(-1, 3).mean(0)[::-1].round())
    cv2.imwrite(str(out / f'{name}.png'), np.hstack([strip] * 3))
    cv2.imwrite(str(to / f'{name}.webp'), strip, [cv2.IMWRITE_WEBP_QUALITY, 90])


k = 2000 / 1500
vase = lambda: unroll(
    'A46203S',
    [((p + 17) * k, w * k) for p, w in [(343, 30), (362, 31), (367, 44), (377, 51), (402, 57), (430, 58), (462, 55.5), (500, 48), (540, 37), (566, 31)]],
    ([0, 2000], [773.5 * k] * 2),
    ([343 * k, 460 * k, 566 * k], [-3, 6, 12]),
    (1100, 760),
)


def runs(flat):
    """Settle the grain of the plate along the glaze, which ran straight down."""
    lab = cv2.cvtColor(np.uint8(np.clip(flat, 0, 255)), cv2.COLOR_BGR2LAB).astype(np.float32)
    # Its light: smooth, with every run and drop of the dark glaze kept.
    fine = cv2.GaussianBlur(lab[..., 0], (0, 0), sigmaX=2.2, sigmaY=7)
    wide = cv2.GaussianBlur(lab[..., 0], (0, 0), sigmaX=7, sigmaY=22)
    row = cv2.blur(lab[..., 0].mean(1)[:, None], (1, 161)).ravel()
    light = wide + 1.5 * (fine - wide)
    # The body turns away from the sky towards its foot. Two thirds of that go.
    light += 0.66 * (row.mean() - row)[:, None]
    lab[..., 0] = 178 + 1.25 * (light - light.mean())
    for i, tone in ((1, -3), (2, 4)):
        lab[..., i] = cv2.GaussianBlur(lab[..., i], (0, 0), sigmaX=9, sigmaY=26) + tone
    return cv2.cvtColor(np.uint8(np.clip(lab, 0, 255)), cv2.COLOR_LAB2BGR).astype(np.float32)


if __name__ == '__main__':
    # The plate is a little blue in the shade.
    finish('court-vase', runs(vase()))

    # The big jar by the road. A48001S has it blue and A45446S green, so the
    # colour is the middle of the two.
    rows = [(140, 91), (148, 90), (165, 122), (200, 143), (235, 155), (262, 157.5), (300, 155), (350, 145), (400, 127), (450, 108), (500, 90), (513, 87)]
    jar = unroll('A48001S', [(y + 1229, w) for y, w in rows], ([0, 2048], [45 + 213] * 2), ([1369, 1491, 1742], [2, 12, 10]), (900, 800), seen=(-30, 58))
    lab = cv2.cvtColor(np.uint8(np.clip(jar, 0, 255)), cv2.COLOR_BGR2LAB).astype(np.float32)
    row = cv2.blur(lab[..., 0].mean(1)[:, None], (1, 121)).ravel()
    # The sky shines on the shoulder. Half of that is taken out.
    lab[..., 0] += 0.5 * (row.mean() - row)[:, None]
    lab[..., 1] -= 7
    lab[..., 2] += 9
    finish('court-jar', cv2.cvtColor(np.uint8(np.clip(lab, 0, 255)), cv2.COLOR_LAB2BGR).astype(np.float32))
