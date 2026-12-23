import cv2, numpy as np

o = cv2.imread('in.png', 0)
H, W = o.shape
seat = np.array(
    [
        (1690, 150),
        (1650, 400),
        (1490, 560),
        (1535, 640),
        (1545, 1012),
        (2070, 1012),
        (2000, 895),
        (2025, 870),
        (2012, 800),
        (1972, 620),
        (1945, 500),
        (1900, 380),
        (1890, 150),
    ]
)
lean = np.array(
    [
        (1010, 535),
        (1200, 395),
        (1330, 360),
        (1340, 200),
        (1520, 200),
        (1560, 460),
        (1500, 600),
        (1545, 640),
        (1545, 1012),
        (890, 1012),
        (890, 960),
        (1000, 880),
        (1060, 800),
        (1100, 745),
        (1020, 762),
        (1000, 600),
    ]
)
right = np.array([(2700, 200), (2600, 560), (2575, 760), (2545, 870), (2640, 1012), (3476, 1012), (3476, 200)])


def m(*P):
    a = np.zeros((H, W), 'u1')
    for p in P:
        cv2.fillPoly(a, [p], 1)
    return a > 0


def put(k, x, w, keep=None, drop=None):
    a = o.copy()
    if keep is not None:
        a[~keep] = 30
    if drop is not None:
        a[drop] = 30
    c, l, s, _ = cv2.connectedComponentsWithStats(
        cv2.morphologyEx((a > 60).astype('u1'), cv2.MORPH_OPEN, np.ones((15, 15), 'u1'))
    )
    big = np.isin(l, [i for i in range(1, c) if s[i, 4] > 20000])
    a[~cv2.dilate(big.astype('u1'), np.ones((13, 13), 'u1')).astype(bool)] = 30
    a = cv2.GaussianBlur(a, (0, 0), 1.2)
    cv2.imwrite(k + '0.png', a[2:1010, x : x + w])
    cv2.imwrite(k + 'm.png', np.full((1008, w), 255, 'u1'))


if __name__ == '__main__':
    put('S', 1450, 704, keep=m(seat))
    put('A', 0, 1104, drop=m(lean))
    put('C', 1870, 848, drop=m(seat, right))
    cv2.imwrite('v.jpg', np.hstack([cv2.imread(k + '0.png') for k in 'SAC']))
