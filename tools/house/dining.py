"""Pictures of the dining room in the Hôtel du Collectionneur.

python3 tools/house/dining.py <folder>

The folder holds tapestry.png, carpet.png and relief.png, squared up from plate
20 of Ruhlmann's album at the Musée des Arts décoratifs. The plate may only be
linked, so nothing of it is copied: the tapestry and the carpet are drawn again in
a few flat dyes, and of the relief only its shallow shape is kept. All colour is
inferred, because every plate of the room is black and white.
"""
import base64
import json
import sys

import cv2
import numpy as np
from scipy.spatial import cKDTree

folder = sys.argv[1] + "/"
rng = np.random.default_rng(25)
read = lambda n: cv2.cvtColor(cv2.imread(folder + n), cv2.COLOR_BGR2GRAY)


def even(g, wide):
    """Take out the light that falls off across the wall."""
    f = g.astype(np.float32)
    base = cv2.GaussianBlur(f, (0, 0), wide)
    return f - base + base.mean()


def save(name, rgb, quality):
    o = np.clip(rgb, 0, 255).astype(np.uint8)[..., ::-1]
    cv2.imwrite(f"public/paintings/{name}.webp", o, [cv2.IMWRITE_WEBP_QUALITY, quality])


def flat(g, dyes, size):
    """Flat fields of a few dyes with clean edges, from the darkest to the lightest."""
    big = cv2.resize(g, size, interpolation=cv2.INTER_CUBIC)
    big = cv2.bilateralFilter(big.astype(np.float32), 9, 9, 3)
    lo, hi = np.percentile(big, [1.5, 99])
    t = np.clip((big - lo) / (hi - lo), 0, 1) * (len(dyes) - 1)
    k = np.floor(t)
    step = np.clip((t - k - 0.5) * 4 + 0.5, 0, 1)
    at = np.clip(k + step, 0, len(dyes) - 1)
    d = np.float32(dyes)
    i = np.floor(at).astype(int)
    j = np.minimum(i + 1, len(dyes) - 1)
    return d[i] + (d[j] - d[i]) * (at - i)[..., None]


# ---- Tapestry after Voguet, 2.69 by 2.86 m. What the sideboard hides stays plain.
g = read("tapestry.png")
h, w = g.shape
hide = np.zeros((h, w), np.uint8)
hide[770:858, 480:645] = 255
g = cv2.inpaint(g, hide, 9, cv2.INPAINT_TELEA)
g[858:, 118:960] = 58
# The left border runs down to the floor, the right one is hidden from here on.
side = g[60:1145, 5:118]
g[905:1140, 960:1070] = side[905 - 60 - 380 : 1140 - 60 - 380, ::-1][:, :110]
size = (int(w * 1.35), int(h * 1.35))
f = even(g, 260)
field = flat(f, [(40, 42, 45), (62, 67, 66), (92, 98, 91), (130, 131, 115), (170, 164, 140), (206, 197, 170)], size)
# Threads: fine ribs across, a little change from hank to hank.
H, W = field.shape[:2]
y = np.arange(H)[:, None]
rib = 1 + 0.05 * np.sin(y * np.pi / 1.5) + rng.normal(0, 0.035, (H, W))
hank = 1 + 0.05 * cv2.GaussianBlur(rng.normal(0, 1, (H, W)).astype(np.float32), (0, 0), sigmaX=22, sigmaY=1.2) * 8
save("house-tapestry", field * (rib * hank)[..., None], 74)

# ---- Carpet, 2.9 by 4.7 m: ribbed middle, band of beaded figures, broken white line.
c = read("carpet.png")
S = 250
piece = c[int(3.34 * S) : int(4.02 * S), int(2.18 * S) : int(2.70 * S)]
piece = cv2.resize(piece, None, fx=1.6, fy=1.6, interpolation=cv2.INTER_CUBIC).astype(np.float32)
base = cv2.GaussianBlur(piece, (0, 0), 28)
line = np.clip((cv2.GaussianBlur(piece, (0, 0), 1.1) - base - 9) / 9, 0, 1)
low = np.clip((base - cv2.GaussianBlur(piece, (0, 0), 4) - 2) / 6, 0, 1)
P = int(S * 1.6)
W, H = int(2.9 * P), int(4.7 * P)
dark, wool, mid, cream = map(np.float32, [(42, 44, 52), (88, 89, 95), (118, 114, 110), (186, 178, 158)])
out = np.ones((H, W, 3), np.float32) * mid
ribs = 1 - 0.1 * (rng.random((H, 1)) < 0.12) * (cv2.GaussianBlur(rng.random((H, W)).astype(np.float32), (0, 0), sigmaX=7, sigmaY=0.6) > 0.5)
out *= ribs[..., None]
tile = wool + (dark - wool) * low[..., None] * 0.45
tile = tile + (cream - tile) * line[..., None]
ph, pw = tile.shape[:2]
edge, dash, band = int(0.1 * P), int(0.06 * P), pw


def strip(length):
    """The piece, turned over at every other repeat, so that its joins meet."""
    n = length // ph + 2
    return np.vstack([tile if i % 2 else tile[::-1] for i in range(n)])[:length]


def frame(o):
    hh = o.shape[0]
    a = edge + dash
    o[:, -a - band : -a] = strip(hh)
    o[:, a : a + band] = strip(hh)[::-1, ::-1]


frame(out)
turned = np.ascontiguousarray(out.transpose(1, 0, 2))
keep = turned.copy()
frame(turned)
# Mitred corners.
Y, X = np.mgrid[:W, :H]
near = np.minimum(Y, W - 1 - Y) >= np.minimum(X, H - 1 - X)
turned = np.where(near[..., None], turned, keep)
out = np.ascontiguousarray(turned.transpose(1, 0, 2))
Y, X = np.mgrid[:H, :W]
d = np.minimum(np.minimum(Y, H - 1 - Y), np.minimum(X, W - 1 - X))
along = np.where(np.minimum(Y, H - 1 - Y) < np.minimum(X, W - 1 - X), X, Y) / P
# White lengths of 12 to 4 cm with dark gaps, as counted along the near right edge.
beat = (along * 100) % 36
white = (beat < 12) | ((beat > 15) & (beat < 19)) | ((beat > 22) & (beat < 26)) | ((beat > 29) & (beat < 33))
out[d < edge + dash] = dark
out[(d >= edge) & (d < edge + dash - 4) & white] = cream
out *= 1 + rng.normal(0, 0.05, (H, W, 1)).astype(np.float32)
save("house-dining-carpet", out, 72)

# ---- Janniot's stone panel over the mantel, 1.35 by 1.4 m, as shallow depths of 2 cm.
r = read("relief.png").astype(np.uint8)
scratch = np.zeros_like(r)
cv2.line(scratch, (0, 432), (115, 490), 255, 7)
cv2.line(scratch, (132, 408), (275, 426), 255, 9)
cv2.line(scratch, (315, 402), (332, 414), 255, 7)
r = cv2.inpaint(r, scratch, 7, cv2.INPAINT_TELEA)[8:692, 8:664]
r = cv2.fastNlMeansDenoising(r, None, 5, 7, 31).astype(np.float32)
# The window lies straight in front of the panel, so its hollows are the dark places.
v = r - cv2.GaussianBlur(r, (0, 0), 60)
v = v / v.std()
# Shadows in the folds are finer than its shape can hold, so the stone carries them.
shadow = np.clip(cv2.GaussianBlur(v, (0, 0), 0.9), -3.2, 1.6)
even = cv2.resize(shadow, None, fx=1.5, fy=1.5, interpolation=cv2.INTER_CUBIC)[..., None]
tone = np.float32([214, 207, 192]) * (1 + 0.075 * even * np.float32([0.94, 1, 1.12]))
save("house-relief", tone, 84)
v = 0.6 * cv2.GaussianBlur(np.maximum(v, -2.6), (0, 0), 1.6) + 0.4 * cv2.GaussianBlur(v, (0, 0), 6)
rows, columns = 183, 176
v = np.tanh(cv2.resize(v, (columns, rows), interpolation=cv2.INTER_AREA) / 2.4)
data = np.uint8(np.clip(128 + 127 * v, 0, 255))
with open("src/places/south/janniotPanel.json", "w") as o:
    json.dump({"columns": columns, "rows": rows, "depths": base64.b64encode(data.tobytes()).decode()}, o)

# ---- Portor marble of the mantel and the sideboard, 1 by 1 m: black, with a net of
# thin pale and golden veins that swell where they meet. Drawn, not copied.
N = 1024
Y, X = np.mgrid[:N, :N].astype(np.float32)


def cloud(size):
    n = rng.normal(0, 1, (N, N)).astype(np.float32)
    n = np.tile(n, (3, 3))
    n = cv2.GaussianBlur(n, (0, 0), size)[N : 2 * N, N : 2 * N]
    return n / n.std()


warp = (cloud(38) * 16 + cloud(11) * 5, cloud(38) * 16 + cloud(11) * 5)
px, py = X + warp[0], (Y + warp[1]) * 0.62
spots = np.column_stack([rng.random(150) * N, rng.random(150) * N * 0.62])
spots = np.vstack([spots + [ox, oy] for ox in (-N, 0, N) for oy in (-N * 0.62, 0, N * 0.62)])
near = cKDTree(spots).query(np.column_stack([px.ravel(), py.ravel()]), k=2)[0].T.reshape(2, N, N)
gap = near[1] - near[0]
width = 1.2 + 3.2 * np.clip(cloud(24) * 0.6, 0, 0.85) ** 2
vein = np.clip(1 - gap / (width * 2.2), 0, 1) ** 1.3 * np.clip(cloud(45) * 0.9 + 0.75, 0.05, 1)
hair = np.clip(1 - np.abs(cloud(9)) / 0.03, 0, 1) * np.clip(cloud(30) - 0.6, 0, 1) * 0.5
gold = np.clip(cloud(60) * 0.5 + 0.5, 0, 1)[..., None]
black = np.float32([19, 18, 19]) * (1 + 0.16 * cloud(16))[..., None]
pale = np.float32([206, 198, 182]) * (1 - gold) + np.float32([170, 132, 78]) * gold
save("house-portor", black + (pale - black) * np.clip(vein + hair, 0, 1)[..., None], 80)
