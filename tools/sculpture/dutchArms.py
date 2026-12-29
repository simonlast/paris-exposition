"""The eleven provinces and the two painted heads on the back of the Dutch pavilion, taken from the
museum's 2,000 pixel scan of A45414S: colour and relief of each block on a small grid.

    python3 tools/sculpture/dutchArms.py <scan of A45414S> > src/places/cours/netherlandsArmsPlate.ts
"""
import base64, sys
import cv2, numpy as np

W, H = 30, 48
scan = cv2.imread(sys.argv[1])
# Corners of each block, outer left, outer right, inner right, inner left, on two enlarged crops.
top = [
    [(75, 668), (125, 572), (258, 640), (205, 715)], [(148, 535), (208, 448), (312, 548), (262, 612)],
    [(238, 405), (312, 335), (388, 478), (345, 520)], [(345, 300), (420, 228), (467, 385), (410, 432)],
    [(462, 215), (543, 150), (578, 345), (510, 378)], [(590, 140), (680, 100), (665, 305), (592, 322)],
    [(718, 120), (812, 78), (768, 290), (693, 305)], [(842, 120), (945, 88), (860, 292), (795, 295)],
    [(965, 130), (1060, 128), (945, 330), (885, 305)], [(1075, 165), (1180, 195), (1030, 380), (970, 340)],
    [(1165, 235), (1255, 290), (1105, 440), (1045, 400)],
]
blocks = [[(420 + x / 2.586, 180 + y / 2.586) for x, y in q] for q in top]
heads = [
    [(40 + x / 2.083, 1100 + y / 2.083) for x, y in ((472, 390), (513, 385), (513, 490), (470, 492))],
    [(740 + x / 2.083, 1050 + y / 2.083) for x, y in ((338, 378), (392, 372), (388, 490), (336, 480))],
]


def read(corners, w, h, up=0.0, side=0.0):
    # Moved outwards to take in the crown, and narrowed to leave out the gaps between the blocks.
    a, b, c, d = (np.array(p, float) for p in corners)
    a, b, c, d = a + up * (a - d), b + up * (b - c), c + up * (b - c), d + up * (a - d)
    corners = [a + side * (b - a), b - side * (b - a), c - side * (c - d), d + side * (c - d)]
    k = 6
    to = np.float32([(0, 0), (w * k, 0), (w * k, h * k), (0, h * k)])
    m = cv2.getPerspectiveTransform(np.float32(corners), to)
    flat = cv2.warpPerspective(scan, m, (w * k, h * k), flags=cv2.INTER_CUBIC)
    small = cv2.resize(flat, (w, h), interpolation=cv2.INTER_AREA).astype(np.float32)
    # Sharpened a little: the scan is softer than the carving.
    small += 0.7 * (small - cv2.GaussianBlur(small, (0, 0), 1.6))
    return np.clip(small, 0, 255)[:, :, ::-1]


def line(name, sheets):
    data = base64.b64encode(np.concatenate([s.ravel() for s in sheets]).astype(np.uint8).tobytes()).decode()
    print(f"export const {name} =\n  '{data}'")


print('// Made by tools/sculpture/dutchArms.py from the scan of A45414S. Rows from the top, red, green, blue.')
print(f'export const plate = {{ wide: {W}, high: {H} }}')
line('provinces', [read(q, W, H, 0.08, 0.05) for q in blocks])
line('masks', [read(q, W, H) for q in heads])
