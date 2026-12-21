from PIL import Image
import numpy as np
import sys

# Left and right fields of the 12× keyWest comparison, in display space.
frame = Image.open(sys.argv[1])
if frame.size != (1260, 810):
    sys.exit("Expected the keyWest snapshot at 1260 × 810")
a = np.array(frame)[:, :, :3] @ [0.213, 0.715, 0.072]


def m(x, y, u, v, w, h):
    b = [a[Y : Y + h, X : X + w] for X, Y in [(x, y), (u, v)]]
    return np.array([np.median(q) for q in b])


iron = m(453, 473, 1094, 471, 25, 9)
print("iron", iron)
for name, q in [
    ("n exposed knee", m(206, 448, 819, 463, 32, 12)),
    ("n under knee", m(214, 468, 830, 480, 16, 6)),
    ("s shoulder", m(377, 367, 990, 388, 18, 10)),
    ("s shin", m(369, 520, 988, 536, 9, 13)),
    ("n hair", m(239, 346, 851, 351, 18, 17)),
    ("baluster", m(541, 411, 1160, 421, 15, 18)),
    ("lamp shaft", m(108, 315, 726, 314, 13, 29)),
    ("lamp base", m(97, 371, 711, 372, 28, 20)),
]:
    print(name, q, (q / iron).round(2))
