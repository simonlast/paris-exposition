"""Pack one splayed side of the church portal: glazed ware on a stepped wall, seen by two plates.

  python splay.py side.json public/sculpture/name

side.json holds the plan of the wall behind the ware as [along, out] pairs in metres, an
outline for each figure, and the plates. The broad form comes from that plan and from the
outlines, and everything finer from the plates. Each point of the form is looked up in every
plate where its camera saw it, and the plate that faces it most squarely counts most. So the
angels keep their faces from both sides. `marks` are points seen in both plates. `near` is a photograph taken square to the splay and
already drawn out flat on the bare wall. `front` is one taken square to the whole portal.
Writes the files of panel.py and name-colour.webp, the evened colour of the plates.
"""
import argparse, json
import cv2, fast_simplification, numpy as np
from PIL import Image
from scipy import ndimage
from scipy.interpolate import RBFInterpolator
from pack import caster, log, normals, shade, write
from relief import integrate, slopes

p = argparse.ArgumentParser()
p.add_argument('plan'), p.add_argument('out')
p.add_argument('--faces', type=int, default=40000), p.add_argument('--far', type=int, default=3000)
p.add_argument('--map', type=int, default=1920), p.add_argument('--broad', type=float, default=0.09)
p.add_argument('--depth', type=float, default=1.4)
a = p.parse_args()
plan = json.load(open(a.plan))
turn = -1 if plan['turned'] else 1
blur = lambda q, s: cv2.GaussianBlur(q, (0, 0), s)


def fine(facing, cell):
    """Carving finer than `broad`, in metres, from the way each point of a plate faces."""
    H, W = facing.shape[:2]
    gx, gy = slopes(facing.astype(np.float32), np.ones((H, W), np.float32), a.broad / cell)
    h = integrate(gx, gy) * cell
    h -= blur(h, a.broad / cell)
    return (0.035 * np.tanh(a.depth * h / 0.035)).astype(np.float32)


near, front = plan['near'], plan['front']
(u0, u1), (y0, y1) = near['along'], near['up']
sheet_picture = cv2.imread(near['picture'])
cell = (u1 - u0) / sheet_picture.shape[1]
W, H = [round((e - s) / cell) for s, e in (plan['keep'], plan['tall'])]
along = plan['keep'][0] + (np.arange(W) + 0.5) * cell
up = (plan['tall'][1] - (np.arange(H) + 0.5) * cell)[:, None]
corners = np.array(plan['wall'])
bare = lambda u: np.interp(u, corners[:, 0], corners[:, 1])
wall = np.broadcast_to(bare(along), (H, W)).astype(np.float32)
soft = blur(wall, 0.035 / cell)


def in_near(w):
    """Where the near camera saw a point, on the sheet that was drawn for the bare wall."""
    eye = near['eye']
    k = lambda out: eye['away'] / (eye['away'] - out)
    u = np.linspace(u0, u1, 4000)
    seen = np.interp((along[None] - eye['along']) * k(w), (u - eye['along']) * k(bare(u)), u)
    y = eye['up'] + (up - eye['up']) * k(w) / k(bare(seen))
    return ((seen - u0) / cell - 0.5).astype(np.float32), ((y1 - y) / cell - 0.5).astype(np.float32)


# The splay in the frame of the whole portal: x to the east, z out of the front.
(ax, az), (cu, su) = plan['origin'], plan['way']


def in_front(w):
    x, z = ax + cu * along + turn * -su * w, az + su * along + turn * cu * w
    eye = front['eye']
    s = eye['scale'] * eye['away'] / (eye['away'] - z)
    return (eye['x'] + x * s).astype(np.float32), (eye['row'] - (up - eye['up']) * s).astype(np.float32)


look = lambda q, at: cv2.remap(q, *at, cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)


def stand(at):
    """The wall with its figures rounded out, their outlines read through `at`."""
    body, rest = np.zeros((H, W), np.float32), np.zeros((H, W), np.float32)
    for figure in plan['figures']:
        mask = np.zeros(sheet_picture.shape[:2], np.float32)
        cv2.fillPoly(mask, [np.int32(figure['line'])], 1)
        mask = (look(mask, at) > 0.5).astype(np.uint8)
        k = np.clip(blur(cv2.distanceTransform(mask, cv2.DIST_L2, 5) * cell, 0.004 / cell) / figure['round'], 0, 1)
        body = np.maximum(body, figure['out'] * np.sqrt(1 - (1 - k) ** 2))
        rest = np.maximum(rest, np.clip(k * 2, 0, 1) * figure['smooth'])
    return (wall * (1 - rest) + soft * rest + body).astype(np.float32)


form = stand(in_near(wall))
for _ in range(4):
    form = stand(in_near(form))
l, t, r, b = front['box']
# Its colour grain is coarse, so it is calmed first.
front_picture = cv2.fastNlMeansDenoisingColored(cv2.imread(front['picture']), None, 3, 14, 5, 15)


# Marks: one point of a figure as [column, row] in both plates. The two lines of sight meet in
# its true place, so they set how far each figure stands out, and close the last few
# millimetres between the plates. A mark on a side that only the frontal plate sees gives its
# `place` instead.
def meet(mark):
    """Where the lines of sight cross in plan, and the height by the near plate."""
    if 'place' in mark:
        return mark['place']
    px, py, fx, _ = mark['at']
    u = u0 + px * cell
    ground = lambda u, w: np.array([ax + cu * u + turn * -su * w, az + su * u + turn * cu * w])
    one, two = ground(near['eye']['along'], near['eye']['away']), np.array([0, front['eye']['away']])
    way = ground(u, bare(u)) - one
    other = np.array([(fx - front['eye']['x']) / front['eye']['scale'], 0]) - two
    k = np.linalg.solve(np.stack([way, -other], 1), two - one)[0]
    x, z = one + k * way - [ax, az]
    y = near['eye']['up'] + (y1 - py * cell - near['eye']['up']) * k
    return x * cu + z * su, turn * (z * cu - x * su) - mark['back'], y


places = np.array([meet(m) for m in plan['marks']])


def pick(q):
    rows = (places[:, 0] - plan['keep'][0]) / cell - 0.5, (plan['tall'][1] - places[:, 2]) / cell - 0.5
    return cv2.remap(q.astype(np.float32), *[np.float32(v)[None] for v in rows], cv2.INTER_LINEAR)[0]


def spread(values, limit):
    """The smoothest field through the values at the marks, for one figure at a time."""
    values, out = np.array(values, float), np.zeros((H, W), np.float32)
    middle = sum(plan['keep']) / 2
    gx, gy = np.meshgrid(along[::12], up[::12, 0])
    for own, where in ((places[:, 0] < middle, along < middle), (places[:, 0] >= middle, along >= middle)):
        fit = RBFInterpolator(places[own][:, [0, 2]], values[own], smoothing=1e-5)
        q = fit(np.stack([gx.ravel(), gy.ravel()], 1)).reshape(gx.shape).astype(np.float32)
        q = np.clip(q, *np.percentile(values[own], [0, 100]) + [-limit, limit])
        out[:, where] = cv2.resize(q, (W, H), interpolation=cv2.INTER_LINEAR)[:, where]
    return out


body = np.zeros((H, W), np.float32)
for figure in plan['figures'][:2]:
    mask = np.zeros(sheet_picture.shape[:2], np.float32)
    cv2.fillPoly(mask, [np.int32(figure['line'])], 1)
    mask = (look(mask, in_near(form)) > 0.5).astype(np.uint8)
    body = np.maximum(body, mask)
# `hidden` outlines, along and up in metres, are parts that the near plate cannot see.
for part in plan['hidden']:
    line = [((u - plan['keep'][0]) / cell, (plan['tall'][1] - y) / cell) for u, y in part]
    cv2.fillPoly(body, [np.int32(line)], 1)
body = cv2.distanceTransform((blur(body, 0.006 / cell) > 0.5).astype(np.uint8), cv2.DIST_L2, 5) * cell
body = np.sqrt(1 - (1 - np.clip(blur(body, 0.003 / cell) / 0.022, 0, 1)) ** 2)
form = (form + body * spread(places[:, 1] - pick(form), 0.01)).astype(np.float32)
seen = np.array([m['at'][2:] for m in plan['marks']], float)
gap = seen - np.stack([pick(q) for q in in_front(form)], 1)
log('plates apart, pixels', np.abs(gap).mean(0).round(1), 'depth left, mm', np.abs(places[:, 1] - pick(form)).mean() * 1000)
wide = np.clip(blur(cv2.dilate(body, np.ones((25, 25))), 0.01 / cell), 0, 1)
drift = [wide * spread(gap[:, i], 2) for i in (0, 1)]
# How squarely each camera faces the form.
broad = blur(form, 0.012 / cell)
gy, gx = np.gradient(broad, cell)
size = np.sqrt(gx**2 + gy**2 + 1)
eye = near['eye']
to = np.stack([eye['along'] - along[None] + 0 * form, eye['away'] - form])
square = (to[0] * -gx + to[1]) / size / np.hypot(*to)
x, z = ax + cu * along + turn * -su * form, az + su * along + turn * cu * form
to = np.stack([-x, front['eye']['away'] - z])
nx, nz = (cu * -gx + turn * -su) / size, (su * -gx + turn * cu) / size
ahead = (to[0] * nx + to[1] * nz) / np.hypot(*to)
# On the bare wall the plate that faces it best counts most. A figure keeps to the near plate,
# which has its whole face, until that one grazes.
wall_share = np.clip((ahead * 0.85 - square) / 0.24 + 0.5, 0, 1)
body_share = np.clip((0.36 - square) / 0.16 + 0.5, 0, 1) * np.clip((ahead - square) / 0.1, 0, 1)
inside = np.clip(body * 2.5, 0, 1)
share = (wall_share * (1 - inside) + body_share * inside).astype(np.float32)
share = blur(share, 0.006 / cell)[..., None]
log('taken from the front plate', round(float(share.mean()), 2))

at, ahead_at = in_near(form), tuple((q + d).astype(np.float32) for q, d in zip(in_front(form), drift))
sheet_fine = fine(np.load(near['facing']), cell)
front_fine = np.zeros(front_picture.shape[:2], np.float32)
front_fine[t:b, l:r] = fine(np.load(front['facing'])[t:b, l:r], 1 / front['eye']['scale'])
detail = look(sheet_fine, at) * (1 - share[..., 0]) + look(front_fine, ahead_at) * share[..., 0]
log('relief mm', np.percentile(detail, [2, 98]) * 1000)
h = form + detail


def tones(q):
    return cv2.cvtColor(q.astype(np.float32) / 255, cv2.COLOR_BGR2LAB)


A, B = tones(look(sheet_picture, at)), tones(look(front_picture, ahead_at))
# Both plates to one light. The frontal plate kept its colours best, so the broad colour is
# taken from it, on the middle panel that both see well.
flat = (along > corners[2, 0] + 0.03) & (along < corners[3, 0] - 0.03)
for c in range(3):
    m, q = A[..., c][:, flat], B[..., c][:, flat]
    if c:
        A[..., c] = (A[..., c] - np.median(m)) * np.clip(q.std() / m.std(), 0.8, 1.35) + np.median(q)
even = lambda L: L * (0.3 + 0.7 * 44 / np.maximum(blur(np.minimum(L, 70), 0.2 / cell), 12))
A[..., 0], B[..., 0] = even(A[..., 0]), even(B[..., 0])
lab = A * (1 - share) + B * share
lab[..., 0] = np.clip(lab[..., 0], 0, 96)
colour = cv2.cvtColor(lab, cv2.COLOR_LAB2RGB)

wide, tall = W * cell, H * cell
left, foot = plan['keep'][0], plan['tall'][0]


def sheet(z):
    r, c = z.shape
    x, y = np.meshgrid(left + (np.arange(c) + 0.5) / c * wide, foot + (1 - (np.arange(r) + 0.5) / r) * tall)
    v = np.stack([turn * x, y, z], -1).reshape(-1, 3)
    i = np.arange(r * c).reshape(r, c)
    A, B, D, E = (q.ravel() for q in (i[:-1, :-1], i[:-1, 1:], i[1:, :-1], i[1:, 1:]))
    f = np.vstack([np.stack([A, D, B], 1), np.stack([B, D, E], 1)])
    return v.astype(np.float32), (f if turn > 0 else f[:, ::-1]).astype(np.int32)


fit = lambda q, w, k: cv2.resize(q.astype(np.float32), (w, k), interpolation=cv2.INTER_AREA)
v, f = sheet(fit(h, W // 2, H // 2))
lv, lf = fast_simplification.simplify(v, f, target_count=a.faces, agg=3)
small = max(1, round((2 * W * H / a.far / 12) ** 0.5))
fv, ff = fast_simplification.simplify(*sheet(fit(h, W // small, H // small)), target_count=a.far, agg=7)
log('reduced', len(f), len(lf), len(ff))
uv = np.clip(np.stack([(turn * lv[:, 0] - left) / wide, 1 - (lv[:, 1] - foot) / tall], 1), 0, 1)
gy, gx = np.gradient(blur(h.astype(np.float32), 0.8), cell)
n = np.dstack([turn * -gx, gy, np.ones_like(gx)]).astype(np.float32)
n /= np.linalg.norm(n, axis=2, keepdims=True)
mh = a.map
mw = round(mh * W / H / 4) * 4
save = lambda q, name, quality: Image.fromarray(np.clip(np.round(q), 0, 255).astype(np.uint8)).save(a.out + name, quality=quality, method=6)
save((fit(n, mw, mh) * 0.5 + 0.5) * 255, '-normal.webp', 90)
save(fit(colour, mw, mh) * 255, '-colour.webp', 88)
sw, sh = mw // 3, mh // 3
x, y = np.meshgrid(left + (np.arange(sw) + 0.5) / sw * wide, foot + (1 - (np.arange(sh) + 0.5) / sh) * tall)
q = np.stack([turn * x, y, fit(h, sw, sh)], -1).reshape(-1, 3)
k = fit(n, sw, sh).reshape(-1, 3)
k /= np.linalg.norm(k, axis=1, keepdims=True)
s = ndimage.gaussian_filter(shade([caster(v, f)], q + k * cell * 3, k, reach=tall).reshape(sh, sw), 0.6)
Image.fromarray(np.round(s * 255).astype(np.uint8)).convert('RGB').save(a.out + '-shade.webp', quality=80, method=6)
write.normals = n[np.clip((uv[:, 1] * H).astype(int), 0, H - 1), np.clip((uv[:, 0] * W).astype(int), 0, W - 1)]
write(a.out + '.bin', lv, uv, lf, (fv, ff))
