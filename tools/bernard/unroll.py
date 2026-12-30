"""The frieze of the round salon, unrolled from the photographs of 1925 with every degree marked.

  python tools/bernard/unroll.py out-folder

`points` pairs angles round the salon (0 in the middle, west positive) with columns of the plate: jambs
of the windows at 11.4 degrees each side of 0 and 44, strips between the panels at 24.1. `top` and
`foot` follow the frieze's edges. tools/rotunda_frieze.py takes its places from these pictures.
"""
import sys
from pathlib import Path

import cv2
import numpy as np
from scipy.optimize import least_squares

photos = Path(__file__).resolve().parent.parent.parent / 'public/photos/full'
radius, scale, tall = 4.179, 320, 608
plates = {
    # Name: metres from the lens to the middle of the salon, contrast, points, top, foot
    'A45579S': (27, 5, [(-55.4, 840), (-32.6, 957), (-11.4, 1072), (11.4, 1190), (32.6, 1267), (-24.1, 994.5), (24.1, 1236)],
                [(805, 545), (850, 539), (900, 534), (990, 530), (1100, 532), (1236, 547), (1290, 565)],
                [(815, 696), (850, 692), (900, 688), (990, 679), (1100, 682), (1236, 693), (1290, 702)]),
    # The top of the frieze lies outside this plate: its height is taken from the other.
    'A46723S': (12, 4, [(-24.1, 371.8), (24.1, 1201.5), (-11.4, 578.7), (11.4, 988.4)],
                [(102.4, 0), (371.8, -104.5), (783.6, -138.3), (1201.5, -99.4), (1423.7, -43)],
                [(102.4, 491.7), (371.8, 387.2), (783.6, 353.4), (1201.5, 392.3), (1423.7, 448.6)]),
}


def column(far, points):
    at = lambda p, a: p[0] + p[1] * np.sin(np.radians(a - p[2])) / (far - radius * np.cos(np.radians(a - p[2])))
    a, x = np.array(points).T
    tries = (least_squares(lambda p: at(p, a) - x, [x.mean(), np.ptp(x) * far / 1.6, turn], x_scale=[100, 1000, 10])
             for turn in (-40, -20, 0, 20, 40))
    best = min(tries, key=lambda t: t.cost).x
    print('off by', np.round(at(best, a) - x, 1), 'pixels')
    return lambda q: at(best, q)


if __name__ == '__main__':
    for name, (far, gain, points, top, foot) in plates.items():
        print(name, end=' ')
        wide = int(np.radians(142) * radius * scale)
        x = column(far, points)(-71 + 142 * np.arange(wide) / wide)
        a, b = (np.polyval(np.polyfit(*np.array(line).T, 4), x) for line in (top, foot))
        y = a + (b - a) * np.linspace(0, 1, tall)[:, None]
        flat = cv2.remap(cv2.imread(str(photos / f'{name}.jpg'), 0), np.float32(np.tile(x, (tall, 1))), np.float32(y), cv2.INTER_CUBIC)
        flat = cv2.GaussianBlur(flat.astype('f4'), (0, 0), 5)
        flat = np.uint8(np.clip(128 + (flat - cv2.GaussianBlur(flat, (0, 0), 90)) * gain, 0, 255))
        for q in range(-70, 71, 10):
            at = int((q + 71) / 142 * wide)
            flat[:14, at - 1 : at + 2] = 255
            cv2.putText(flat, str(q), (at + 4, 24), 0, 0.7, 255, 2)
        cv2.imwrite(str(Path(sys.argv[1]) / f'{name}.png'), flat)
