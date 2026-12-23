"""The veined yellow marble of the Pavillon de la Ville de Paris, from the colour plates themselves.

One slab is the end of the back wall, which A45409S and A45410S both show in even shade: the
second is laid over the first and averaged, which halves the grain of the autochrome. The other is
the field over the portal in A47657S, whose upper edge lies in the shade of the cornice. That
strip, and the place of the arms, which are carved in the scene, are filled with the stone beside them.
Nothing is sharpened or drawn in.

  python3 tools/ville.py folder   folder with the three plates, 2000 pixels wide
"""
import sys
from pathlib import Path
import cv2
import numpy as np
from PIL import Image


def straight(image, corners, w, h):
    to = cv2.getPerspectiveTransform(np.float32(corners), np.float32([[0, 0], [w, 0], [w, h], [0, h]]))
    return cv2.warpPerspective(image, to, (w, h), flags=cv2.INTER_CUBIC)


def calm(image, strength):
    # The grain is coloured, so colour is smoothed far more than light and dark.
    grey = image.mean(-1, keepdims=True)
    return cv2.GaussianBlur(image - grey, (0, 0), 4 * strength) + cv2.GaussianBlur(grey, (0, 0), strength)[..., None]


def level(image, sigma, mean):
    # Light falls off across the slab. The stone alone should stay.
    tone = cv2.GaussianBlur(image.mean(-1), (0, 0), sigma)
    return image * (mean / tone)[..., None]


def save(image, name):
    Image.fromarray(np.uint8(np.clip(image, 0, 255))[..., ::-1]).save(f'public/paintings/{name}.webp', quality=90, method=6)


def main(folder):
    read = lambda n: cv2.imread(str(Path(folder) / f'{n}.jpg'))
    # The end of the back wall: 1.9 m wide, 1.6 m high.
    w, h = 608, 512
    a = straight(read('A45409S'), [(1318, 467), (1419, 472), (1419, 612), (1318, 610)], w, h).astype(np.float32)
    b = straight(read('A45410S'), [(1308, 474), (1410, 481), (1410, 618), (1308, 616)], w, h).astype(np.float32)
    grey = [cv2.GaussianBlur(i.mean(-1), (0, 0), 6) for i in (a, b)]
    warp = np.eye(2, 3, dtype=np.float32)
    _, warp = cv2.findTransformECC(grey[0], grey[1], warp, cv2.MOTION_AFFINE, (3, 200, 1e-6))
    b = cv2.warpAffine(b, warp, (w, h), flags=cv2.INTER_CUBIC | cv2.WARP_INVERSE_MAP, borderMode=cv2.BORDER_REFLECT)
    b *= a.mean((0, 1)) / b.mean((0, 1))
    # White stone in the same shade, just below, gives the colour of the light.
    stone = read('A45409S')[640:705, 1325:1415].reshape(-1, 3).mean(0)
    slab = calm((a + b) / 2, 2.4) * (np.array([196, 209, 216]) / stone)
    slab = level(slab.astype(np.float32), 200, 190)
    save(slab[10:-10, 10:-10], 'ville-marble')

    # The field over the portal: 5.9 m wide, 3.3 m high.
    w, h = 1180, 660
    p = straight(read('A47657S'), [(858, 335), (1250, 330), (1252, 571), (857, 575)], w, h).astype(np.float32)
    p = calm(p, 2.6) * np.array([0.93, 0.99, 1.04], np.float32)
    # The arms hide the middle, so the stone to their left runs on behind them.
    hide = np.zeros((h, w), np.float32)
    hide[190:466, 432:752] = 1
    hide = cv2.GaussianBlur(hide, (0, 0), 9)[..., None]
    p = p * (1 - hide) + np.roll(p, 345, 1) * hide
    # The upper edge lies in shade. The part below is turned over to fill it.
    top = 184
    p[:top] = p[top : 2 * top][::-1]
    # Beside the white wall of the same plate the stone gives back 0.97, 0.93 and 0.82 of its light.
    p = level(p, 260, 200) * np.array([0.845, 0.909, 0.924], np.float32)
    save(p[6:-6, 6:-14], 'ville-marble-portal')


main(sys.argv[1])
