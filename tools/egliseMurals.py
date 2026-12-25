"""Lay the paintings of the village church flat, from plate CNAM-II-25.

  python tools/egliseMurals.py

The camera of the plate was solved on the plan and the windows of the choir. Each wall is read
straight through it. The plate is a coarse half-tone, so the dots are taken out first and nothing
is sharpened beyond them. It has no colours: the tones are laid between a dark and a pale earth,
and research/atlas/eglise.md says so. What a jamb or a candlestick hides is filled from the same
painting, and listed there too. Metres are in the frame of src/places/albert/eglisePlan.ts.
"""
import cv2, numpy as np
from PIL import Image

plate = cv2.imread('public/photos/cnum/CNAM-II-25.jpg', 0)
out = 'public/paintings/eglise-'
S = 200
eye, yaw, focal = np.array([5.2, 2.56, -2.14]), np.radians(-28.85), 1186
# Pixels of the plate against those the camera was solved in.
part, left, top = 0.806, 132, 108
ahead = np.array([np.sin(yaw), 0, -np.cos(yaw)])
right = np.array([np.cos(yaw), 0, np.sin(yaw)])


def quiet(q):
    """Take out the dots, keep the drawing."""
    a = cv2.fastNlMeansDenoising(q, None, 34, 5, 17)
    b = cv2.bilateralFilter(cv2.GaussianBlur(q, (0, 0), 1.1), 9, 38, 2.2)
    return (0.55 * a.astype(np.float32) + 0.45 * b).astype(np.float32)


calm = quiet(plate)


def read(x, y, z):
    d = np.stack(np.broadcast_arrays(x, y, z), -1) - eye
    deep = d @ ahead
    u, v = 547.5 + focal * (d @ right) / deep, 878 - focal * d[..., 1] / deep
    return cv2.remap(calm, (u * part - left).astype(np.float32), (v * part - top).astype(np.float32), cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)


span = lambda a, b: np.arange(a, b, 1 / S)
blur = lambda q, s: cv2.GaussianBlur(q.astype(np.float32), (0, 0), s)


def grain(shape, seed, size=1.4):
    q = blur(np.random.default_rng(seed).standard_normal(shape), size)
    return q / q.std()


def save(name, q, dark, pale, low=40, high=235):
    t = np.clip((q - low) / (high - low), 0, 1)[..., None]
    middle = (np.array(dark) * 0.45 + np.array(pale) * 0.55) * [1.02, 1.0, 0.95]
    c = np.where(t < 0.5, dark + (middle - dark) * t * 2, middle + (pale - middle) * (t * 2 - 1))
    c = c * (1 + 0.012 * grain(q.shape, len(name)))[..., None]
    im = Image.fromarray(np.clip(c, 0, 255).astype(np.uint8))
    im.save(out + name + '.webp', quality=88, method=6)
    print(name, im.size, 'mean #%02x%02x%02x' % tuple(int(k) for k in c.reshape(-1, 3).mean(0)))


# The wall behind the altar: Christ of the Sacred Heart by Maurice Denis in a round arch, in a
# border of chevrons. The jamb hides it from x 1.4 and a candlestick stands before its left foot.
xs, ys = span(-2.42, 2.42), span(3.95, 8.2)[::-1]
X, Y = np.meshgrid(xs, ys)
wall = read(X, Y, -13.76)
W = wall.shape[1]
flip = wall[:, ::-1]
inside = (np.hypot(X, Y - 5.55) < 2.2) & (Y > 5.55) | (np.abs(X) < 2.2) & (Y <= 5.55)
hidden = np.clip((X - 1.36) / 0.08, 0, 1)
# Outside the arch the chevrons are the same on both sides. Inside, sky and hills run on.
run = wall.copy()
edge = int(np.searchsorted(xs, 1.27))
strip = blur(wall[:, edge - 60 : edge], 5).mean(1, keepdims=True)
run[:, edge:] = blur(np.broadcast_to(strip, wall[:, edge:].shape), 3)
run[:, edge:] += (4 * grain(wall.shape, 3, 7) + 2.5 * grain(wall.shape, 4, 1.6))[:, edge:]
fill = np.where(inside, run, flip)
wall = wall * (1 - hidden) + fill * hidden
stand = np.clip((-1.12 - X) / 0.35, 0, 1) * np.clip((5.42 - Y) / 0.2, 0, 1) * np.clip((X + 2.2) / 0.03, 0, 1)
low = blur(np.broadcast_to(np.median(wall[:, (xs > -1.1) & (xs < -0.35)], 1, keepdims=True), wall.shape), 4)
wall = wall * (1 - stand) + (low + 9 * grain(wall.shape, 6, 5)) * stand
rim = np.clip((-2.2 - X) / 0.02, 0, 1) * np.clip((5.2 - Y) / 0.05, 0, 1)
rows = wall[(ys > 5.3) & (ys < 5.95)][:, xs < -2.18]
tall = np.tile(np.vstack([rows, rows[::-1]]), (8, 1))[: len(ys), :]
k = xs < -2.18
wall[:, k] = wall[:, k] * (1 - rim[:, k]) + tall * rim[:, k]
wall[:, xs > 2.18] = np.where(Y[:, xs > 2.18] < 5.55, wall[:, ::-1][:, xs > 2.18], wall[:, xs > 2.18])
save('denis', wall, (52, 44, 40), (226, 212, 186))

# The Holy Face by Georges Desvallieres, three panels between posts of plain wood.
X, Y = np.meshgrid(span(-1.4, 1.3), span(2.02, 3.9)[::-1])
save('face', read(X, Y, -13.6), (38, 32, 34), (216, 198, 168), 30, 240)

# Side of the choir, from the back wall forward: chevrons over the windows, and a mosaic medallion
# in a burst of rays.
Z, Y = np.meshgrid(span(-13.76, -10.9), span(3.02, 7.95)[::-1])
side = read(-2.38 + 0 * Z, Y, Z)
save('side', side, (50, 44, 44), (214, 200, 174))
# The far side is only seen at a slant. Its medallion is left plain.
r = np.hypot((Z + 12.22) / 1.0, (Y - 4.24) / 0.98)
plain = side.copy()
ground = side[(r < 0.97) & (np.abs(Z + 12.22) > 0.55)]
m = np.clip((0.93 - r) / 0.03, 0, 1)
plain = plain * (1 - m) + (np.median(ground) + 5 * grain(side.shape, 5, 2)) * m
save('side-east', plain[:, ::-1], (50, 44, 44), (214, 200, 174))

# Two frescoes by Marret on the plaster beside the arch: the angel, and Mary with the dove. The
# plaster round them keeps the colour of the wall, so that no edge shows.
lime = np.array((240, 232, 217))


def fresco(name, left, right, low, high, lit):
    X, Y = np.meshgrid(span(left, right), span(low, high)[::-1])
    q = read(X, Y, -10.56)
    t = np.clip(q / lit, 0, 1.04)
    h, w = t.shape
    v, u = np.mgrid[0:h, 0:w] / S
    edge = np.clip(np.minimum(v, h / S - v) / 0.35, 0, 1) * np.clip(np.minimum(u, w / S - u) / 0.05, 0, 1)
    t = 1 + (t - 1) * edge
    warm = np.array((0.9, 1.0, 1.12))
    c = lime * (t[..., None] ** warm) * (1 + 0.012 * grain(q.shape, len(name)))[..., None]
    Image.fromarray(np.clip(c, 0, 255).astype(np.uint8)).save(out + name + '.webp', quality=88, method=6)
    print(name, np.percentile(q, [5, 50, 75, 95]))


fresco('angel', -3.63, -2.69, 3.1, 6.6, 222)
fresco('mary', 2.48, 3.36, 3.4, 6.9, 228)

# Angels on the ceiling, whose curve is inferred. Away from them the ground goes on.
t, Z = np.meshgrid(np.linspace(0, np.pi, 1080), span(-13.76, -10.9))
# It lies almost flat at the end wall and rises to meet the arch.
q = read(-2.4 * np.cos(t), 7.94 + (0.25 + 0.8 * (Z + 13.76) / 2.86) * np.sin(t), Z)
column = np.arange(1080)[None] / 900 * 900 / 1080
known = np.zeros(q.shape, np.uint8)
w, h = q.shape[1], q.shape[0]
cv2.fillPoly(known, [np.int32([(0.06 * w, 0.02 * h), (0.68 * w, 0.02 * h), (0.76 * w, 0.52 * h), (0.76 * w, 0.72 * h), (0.6 * w, 0.76 * h), (0.5 * w, 0.92 * h), (0.36 * w, 0.93 * h), (0.24 * w, 0.84 * h), (0.06 * w, 0.8 * h)])], 1)
known = np.clip(blur(known, 26) * 2 - 1, 0, 1)
dark = np.percentile(q[known > 0.9], 22)
q = q * known + (dark + 4 * grain(q.shape, 9, 6) + 3 * grain(q.shape, 8, 2)) * (1 - known)
save('ceiling', q, (50, 44, 48), (210, 196, 172))

# The two rows of small figures by Dubos on the front of the altar.
X, Y = np.meshgrid(span(-0.62, 0.84), span(0.77, 1.21)[::-1])
save('altar', read(X, Y, -12.6), (62, 52, 42), (214, 198, 168), 30, 240)
