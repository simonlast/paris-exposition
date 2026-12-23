import cv2, numpy as np

a = cv2.imread('clear.png', 0)
H, W = a.shape
b = cv2.GaussianBlur(a, (0, 0), 3)
fig = (b > 112).astype('u1')
Y, X = np.mgrid[:H, :W]
# lintel, left and right walls, loose boards and a rope
arm = np.zeros_like(fig)
cv2.fillPoly(
    arm,
    [
        np.array(
            [
                (1960, 330),
                (1990, 215),
                (2050, 140),
                (2160, 90),
                (2200, 20),
                (2280, 10),
                (2275, 90),
                (2200, 150),
                (2130, 215),
                (2130, 330),
            ]
        )
    ],
    1,
)
hd = ((X > 1690) & (X < 1880) & (Y > 165) & (Y < 240)) | ((X > 1340) & (X < 1510) & (Y > 208) & (Y < 240))
fig[(Y < 235) & (arm == 0) & ~hd] = 0
fig[(Y < 235) & (arm > 0) & (b < 128)] = 0
fig[((X < 44) | (X > 3432)) & (Y < 840)] = 0
fig[:, :26] = np.where(Y[:, :26] > 850, fig[:, :26], 0)
for q in (
    [(1525, 415), (1635, 405), (1600, 480), (1530, 480)],
    [(2205, 395), (2310, 400), (2335, 480), (2300, 470)],
    [(2440, 405), (2650, 390), (2790, 335), (2850, 345), (2745, 420), (2700, 480), (2600, 520), (2520, 470)],
    [(3050, 340), (3105, 330), (3100, 360), (3040, 360)],
    [(470, 420), (560, 400), (560, 480), (480, 480)],
):
    m = np.zeros_like(fig)
    cv2.fillPoly(m, [np.array(q)], 1)
    fig[(m > 0) & (b < (175 if q[0][0] != 2440 else 165))] = 0
add = np.zeros_like(fig)
for q in (
    [(700, 560), (990, 560), (1015, 700), (1005, 830), (950, 890), (900, 915), (720, 800)],
    [(1385, 225), (1440, 225), (1440, 370), (1350, 370)],
    [(1430, 600), (1545, 600), (1545, 985), (1430, 985)],
    [(1760, 740), (1860, 740), (1860, 860), (1760, 860)],
    [(2350, 600), (2470, 600), (2470, 700), (2380, 690)],
    [(3090, 400), (3200, 400), (3200, 620), (3080, 600)],
    [(1950, 840), (2050, 840), (2050, 985), (1950, 985)],
):
    cv2.fillPoly(add, [np.array(q)], 1)
fig[add > 0] = 1
a = np.where((add > 0) & (a < 105), 105, a).astype('u1')
c, l, s, _ = cv2.connectedComponentsWithStats(fig)
for i in range(1, c):
    if s[i, 4] < 2500:
        fig[l == i] = 0
c, l, s, _ = cv2.connectedComponentsWithStats(1 - fig)
for i in range(1, c):
    if s[i, 4] < 900:
        fig[l == i] = 1
fig = (cv2.GaussianBlur(fig.astype('f4'), (0, 0), 3) > 0.5).astype('u1')
np.save('fig.npy', fig)
w = cv2.GaussianBlur(fig.astype('f4'), (0, 0), 2)
o = a * w + 30 * (1 - w)
cv2.imwrite('in.png', o)
T = dict(A=(0, 1136), B=(840, 1056), C=(1870, 848), D=(2500, 976))
for k, (x, w_) in T.items():
    cv2.imwrite(k + '0.png', o[2:1010, x : x + w_])
    cv2.imwrite(k + 'm.png', np.full((1008, w_), 255, 'u1'))
    print(k, w_)
