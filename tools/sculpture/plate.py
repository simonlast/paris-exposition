"""Hold a statue to its photograph: correct its outline, then lay on its tone.

  python plate.py outline clean.npz better.npz VIEW
  python plate.py tone public/sculpture/name VIEW [--strength 1]

VIEW is the same for both:

  --photo sharp.png --mask mask.png --rect x,y,w,h --plate W,H
  --camera view.json --at x,z,height,facing,base

sharp.png is the crop from sharpen.py and mask.png the cut-out, both covering
rect in plate pixels. The camera and place are those used by, and printed by,
fit.py. outline moves the closed skin kept by pack.py --clean sideways, as seen
from the camera, until its edges fall on the photograph's. With --facing it then bends the
visible side to the slopes read from the photograph. tone writes name-tone.webp
for the side the photograph shows, and with --facing also cuts the photograph's
surface directions into name-normal.webp.
"""
import argparse, json
import cv2, numpy as np
from PIL import Image
from scipy import ndimage, sparse
from scipy.sparse import linalg as splinalg
from pack import caster, normals, raster, spread

FULL = 1.25  # The brightest tone a map can hold.


class View:
    def __init__(self, a):
        nums = lambda s: [float(q) for q in s.split(',')]
        self.rect, self.plate = nums(a.rect), nums(a.plate)
        c = json.load(open(a.camera))
        y, q, r = np.radians(-c['yaw']), np.radians(c['pitch']), np.radians(c.get('roll', 0))
        Ry = np.array([[np.cos(y), 0, np.sin(y)], [0, 1, 0], [-np.sin(y), 0, np.cos(y)]])
        Rx = np.array([[1, 0, 0], [0, np.cos(q), -np.sin(q)], [0, np.sin(q), np.cos(q)]])
        Rz = np.array([[np.cos(r), -np.sin(r), 0], [np.sin(r), np.cos(r), 0], [0, 0, 1]])
        self.R, self.shift, self.t = Ry @ Rx @ Rz, c.get('shift', 0), np.tan(np.radians(c['fov']) / 2)
        x, z, height, facing, base = nums(a.at)[:5]
        self.eye = np.array([c['x'], c['eye'] + c.get('ground', 0), c['z']])
        self.facing, s = facing, np.radians(facing)
        self.turn = np.array([[np.cos(s), 0, np.sin(s)], [0, 1, 0], [-np.sin(s), 0, np.cos(s)]])
        self.foot, self.height = np.array([x, base, z]), height

    def world(self, v):
        """From a cast at its true height, foot at the origin."""
        return v @ self.turn.T + self.foot

    def see(self, p, size):
        """Pixels in a picture of rect with this size, and distance."""
        q = (p - self.eye) @ self.R
        d = -q[:, 2]
        W, H = self.plate
        u = q[:, 0] / d / (self.t * W / H)
        w = q[:, 1] / d / self.t - 2 * self.shift
        x, y, rw, rh = self.rect
        return np.stack([((u + 1) / 2 * W - x) / rw * size[0], ((1 - w) / 2 * H - y) / rh * size[1]], 1), d

    def rays(self, size):
        x, y, rw, rh = self.rect
        W, H = self.plate
        i, j = np.meshgrid(np.arange(size[0]) + 0.5, np.arange(size[1]) + 0.5)
        u, w = (x + i / size[0] * rw) / W * 2 - 1, 1 - (y + j / size[1] * rh) / H * 2
        d = np.stack([u * self.t * W / H, (w + 2 * self.shift) * self.t, -np.ones_like(u)], -1).reshape(-1, 3) @ self.R.T
        return d / np.linalg.norm(d, axis=1, keepdims=True)


def seat(v, height):
    """The foot in the middle at the origin, as pack.py and fit.py have it."""
    lo, hi = v.min(0), v.max(0)
    foot = v[v[:, 1] < lo[1] + 0.03 * (hi[1] - lo[1])]
    c = (foot.min(0) + foot.max(0)) / 2
    return (v - [c[0], lo[1], c[2]]) * height / (hi[1] - lo[1])


def picture(v, f, view, size):
    """Which pixels the cast covers, and its normals there, from the camera."""
    r = view.rays(size)
    hit = caster(v, f).intersects_first(np.tile(view.eye, (len(r), 1)), r)
    n = normals(v, f)[f[hit]].mean(1) @ view.R
    n[hit < 0] = 0
    return (hit >= 0).reshape(size[::-1]), n.reshape(*size[::-1], 3)


def sample(t, p):
    return ndimage.map_coordinates(t, [p[:, 1] - 0.5, p[:, 0] - 0.5], order=1, mode='nearest')


def lit(n, mask, grey):
    """The light that best repeats the photograph on these normals."""
    b = np.dstack([n, np.ones(mask.shape), n[..., 1] ** 2, n[..., 0] ** 2])
    k, *_ = np.linalg.lstsq(b[mask], grey[mask], rcond=None)
    return b @ k


def emboss(a, view, v, f, size, want):
    """Bend the side the photograph shows until it has the slopes read from it.

    Broad depth stays the cast's own, and so do the steps between bodies."""
    W, H = size
    r = view.rays(size)
    tri = caster(v, f).intersects_first(np.tile(view.eye, (len(r), 1)), r)
    hit = tri >= 0
    A, n = v[f[tri, 0]], np.cross(v[f[tri, 1]] - v[f[tri, 0]], v[f[tri, 2]] - v[f[tri, 0]])
    along = ((A - view.eye) * n).sum(1) / np.where(abs((r * n).sum(1)) < 1e-12, 1e-12, (r * n).sum(1))
    # Towards the camera, in picture cells.
    far = np.median(along[hit] * -(r[hit] @ view.R[:, 2]))
    cell = 2 * view.t * far / view.plate[1] * view.rect[3] / H
    z = np.where(hit, along * (r @ view.R[:, 2]), 0).reshape(H, W) / cell
    on = hit.reshape(H, W) & want
    m = np.load(a.facing)
    m = np.dstack([cv2.resize(m[..., c], size, interpolation=cv2.INTER_AREA) for c in range(3)])
    m /= np.maximum(np.linalg.norm(m, axis=2, keepdims=True), 1e-6)
    d = np.clip(m[..., 2], 0.25, 1)
    gx, gy = -m[..., 0] / d, m[..., 1] / d
    name = np.full((H, W), -1)
    name[on] = np.arange(on.sum())
    rows, want_step, weight = [], [], []
    for g, i, j in ((gx, np.s_[:, :-1], np.s_[:, 1:]), (gy, np.s_[:-1], np.s_[1:])):
        ok = on[i] & on[j] & (abs(z[j] - z[i]) < 5)
        rows.append(np.stack([name[i][ok], name[j][ok]], 1))
        want_step.append(((g[i] + g[j]) / 2)[ok])
    rows, step = np.vstack(rows), np.concatenate(want_step)
    N, E = int(on.sum()), len(step)
    D = sparse.csr_matrix((np.tile([-1.0, 1.0], E), rows.ravel(), np.arange(0, 2 * E + 1, 2)), (E, N))
    hold = 1 / (a.hold * W) ** 2
    x = z[on]
    for _ in range(4):
        # Slopes that disagree with their neighbours are folds: let them break.
        k = 1 / np.sqrt(1 + ((D @ x - step) / 0.4) ** 2) if _ else np.ones(E)
        M = (D.T @ sparse.diags(k) @ D + hold * sparse.eye(N)).tocsr()
        x = splinalg.cg(M, D.T @ (k * step) + hold * z[on], x0=x, rtol=1e-5, maxiter=600, M=sparse.diags(1 / M.diagonal()))[0]
    rise = np.zeros((H, W), np.float32)
    edge = np.clip(cv2.distanceTransform(np.uint8(on), cv2.DIST_L2, 5) / 5 - 0.2, 0, 1)
    rise[on] = np.clip(x - z[on], -0.03 * W, 0.03 * W)
    # Finer steps than this would crumple the mesh; the normal map holds them.
    soft = lambda t: cv2.GaussianBlur(np.float32(t), (0, 0), W / 200)
    rise = soft(rise * edge) / np.maximum(soft(on), 0.3)
    print('moved, 95th percentile', round(float(np.percentile(abs(rise[on]), 95) * cell * 1000), 1), 'mm')
    p, depth = view.see(v, size)
    # The skin under each cell moves with it, what lies behind less and less.
    behind = sample(np.where(hit.reshape(H, W), z, z[on].min()), p) + depth / cell
    k = np.clip(1.2 - np.maximum(behind, 0) / (0.06 * W), 0, 1)
    return v + (sample(rise, p) * k * cell)[:, None] * view.R[:, 2]


def calm(v, f, rounds=12):
    """Take the crumple out of moved skin without shrinking it (Taubin)."""
    e = np.vstack([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]])
    A = sparse.csr_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), (len(v), len(v)))
    A = A + A.T
    A = sparse.diags(1 / np.maximum(np.asarray(A.sum(1)).ravel(), 1)) @ A
    for _ in range(rounds):
        for k in (0.5, -0.53):
            v = v + k * (A @ v - v)
    return v


def outline(a, view):
    d = np.load(a.source)
    v, f = view.world(seat(d['v'].astype(float), view.height)), d['f']
    photo = cv2.imread(a.photo)
    size = (a.width, round(a.width * photo.shape[0] / photo.shape[1]))
    grey = cv2.cvtColor(cv2.resize(photo, size, interpolation=cv2.INTER_AREA), cv2.COLOR_BGR2GRAY) / 255.0
    want = cv2.resize(cv2.imread(a.mask, 0), size, interpolation=cv2.INTER_AREA) > 127
    ink = lambda m: np.uint8(cv2.GaussianBlur(np.float32(m), (0, 0), 2) * 255)
    flow = cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM)
    flow.setVariationalRefinementAlpha(40)
    for k in range(a.rounds):
        have, _ = picture(v, f, view, size)
        print('round', k, 'overlap', round((have & want).sum() / (have | want).sum(), 4), flush=True)
        # Only edges say which way to move. Shading would tear the forms, so the
        # inside follows the nearest edges, smoothly.
        go = flow.calc(ink(have), ink(want), None)
        s = a.width / 24 * (1 - 0.6 * k / max(a.rounds - 1, 1))
        rim = have & (cv2.distanceTransform(np.uint8(have), cv2.DIST_L2, 5) < a.width / 90)
        w = np.where(rim, 1, 0.03 * have).astype(np.float32)
        go = cv2.GaussianBlur(go * w[..., None], (0, 0), s) / np.maximum(cv2.GaussianBlur(w, (0, 0), s), 1e-3)[..., None]
        p, far = view.see(v, size)
        m = np.stack([sample(go[..., c], p) for c in (0, 1)], 1)
        step = 2 * view.t * far[:, None] / view.plate[1] * view.rect[3] / size[1]
        v = v + (m * [1, -1] * step * 0.8) @ view.R[:, :2].T
    if a.facing:
        seen = want
        if a.behind:
            front = cv2.resize(cv2.imread(a.behind, 0), size, interpolation=cv2.INTER_AREA)
            seen = want & (cv2.dilate(front, np.ones((25, 25))) < 20)
        v = emboss(a, view, v, f, size, seen)
    v = calm(v, f)
    have, n = picture(v, f, view, size)
    print('overlap', round((have & want).sum() / (have | want).sum(), 4))
    q = (v - view.foot) @ view.turn
    low = q[q[:, 1] < q[:, 1].min() + 0.03 * np.ptp(q[:, 1])]
    x, _, z = view.world(((low.min(0) + low.max(0)) / 2)[None])[0]
    print('--at', ','.join(f'{k:.4f}' for k in (x, z, np.ptp(q[:, 1]), view.facing, view.foot[1] + q[:, 1].min())))
    np.savez(a.out, v=((v - view.foot) @ view.turn).astype(np.float32), f=f, up=1)
    show = np.clip(lit(n, have & want, grey), 0, 1) * have
    cv2.imwrite(a.out.replace('.npz', '-check.png'), np.hstack([grey * 255, show * 255, np.where(have ^ want, 255, grey * 90)]))


def tone(a, view):
    raw = open(a.source + '.bin', 'rb').read()
    unit = np.frombuffer(raw, '<f4', 1, 4)[0]
    count, corners = np.frombuffer(raw, '<u4', 2, 8).tolist()
    at = 24
    take = lambda kind, n: np.frombuffer(raw, kind, n, at)
    p = take('<i2', count * 3).reshape(-1, 3) / 32767 * unit
    at += count * 6 + (-(at + count * 6) % 4)
    uv = take('<u2', count * 2).reshape(-1, 2) / 65535
    at += count * 4
    ln = take('i1', count * 3).reshape(-1, 3) / 127
    at += count * 3 + (-(at + count * 3) % 4)
    idx = take('<u2' if count < 65536 else '<u4', corners).reshape(-1, 3).astype(int)
    own, bary = raster(uv, idx, a.map)
    on = own >= 0
    at_texel = lambda q: (q[idx[own[on]]] * bary[on][..., None]).sum(1)
    q, n = view.world(at_texel(p)), at_texel(ln) @ view.turn.T
    n /= np.linalg.norm(n, axis=1, keepdims=True)
    photo = cv2.imread(a.photo)
    H, W = photo.shape[:2]
    mask = np.float32(cv2.resize(cv2.imread(a.mask, 0), (W, H)) > 127)
    flat = np.float32((cv2.cvtColor(photo, cv2.COLOR_BGR2GRAY) / 255) ** 2.2)
    # Broad light belongs to the scene. Edges, creases and small forms stay.
    blur = lambda t: cv2.GaussianBlur(t, (0, 0), a.broad * W)
    keep = np.clip(flat / np.maximum(blur(flat * mask) / np.maximum(blur(mask), 0.05), 0.01), 0.15, FULL)
    # The background must not leak in at the outline.
    inner = cv2.erode(mask, np.ones((7, 7)))
    if a.behind:
        # Nor may one body's light leak over the edge of the body in front.
        front = np.float32(cv2.resize(cv2.imread(a.behind, 0), (W, H)) > 127)
        inner *= 1 - cv2.dilate(front, np.ones((9, 9))) + cv2.erode(front, np.ones((9, 9)))
    near = cv2.distanceTransformWithLabels(np.uint8(inner < 0.5), cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL)[1]

    def fill(t):
        table = np.zeros(near.max() + 1, np.float32)
        table[near[inner > 0.5]] = t[inner > 0.5]
        return table[near]

    keep = fill(keep)
    px, far = view.see(q, (W, H))
    away = view.eye - q
    away /= np.linalg.norm(away, axis=1, keepdims=True)
    face = (n * away).sum(1)
    free = caster(view.world(p), idx).intersects_first(q + n * 0.004, away) < 0
    w = np.clip((face - 0.2) / 0.4, 0, 1) * free
    T, S = np.ones((a.map, a.map), np.float32), np.zeros((a.map, a.map), np.float32)
    T[on], S[on] = sample(keep, px) ** a.strength, w
    # Soften within the charts only, or their seams show as cracks.
    inside = cv2.GaussianBlur(np.float32(on), (0, 0), 1.5)
    S = np.minimum(S, cv2.GaussianBlur(S, (0, 0), 1.5) / np.maximum(inside, 0.1)) * on
    T = spread(on, T * S + 1 - S)[0]
    Image.fromarray(np.uint8(np.round(np.clip(T / FULL, 0, 1) * 255))).convert('RGB').save(a.source + '-tone.webp', quality=88, method=6)
    if a.facing:
        # Surface directions read from the photograph, sharper than any mesh.
        cam = np.load(a.facing)
        cam = np.dstack([cv2.resize(cam[..., c], (W, H)) for c in range(3)])
        cam = np.dstack([fill(cam[..., c]) for c in range(3)])
        m = np.stack([sample(cam[..., c], px) for c in range(3)], 1) @ view.R.T @ view.turn
        m /= np.maximum(np.linalg.norm(m, axis=1, keepdims=True), 1e-6)
        path = a.source + '-normal.webp'
        N = np.asarray(Image.open(path).convert('RGB'), np.float32) / 127.5 - 1
        k = S[on][:, None]
        N[on] = N[on] * (1 - k) + m * k
        N = spread(on, N / np.maximum(np.linalg.norm(N, axis=2, keepdims=True), 1e-6))[0]
        Image.fromarray(np.uint8(np.round((N * 0.5 + 0.5) * 255))).save(path, quality=92, method=6)
    print('seen', round(float((w > 0.5).mean()), 3))


if __name__ == '__main__':
    p = argparse.ArgumentParser()
    p.add_argument('job', choices=('outline', 'tone')), p.add_argument('source'), p.add_argument('out', nargs='?')
    for k in ('photo', 'mask', 'rect', 'plate', 'camera', 'at'):
        p.add_argument('--' + k, required=True)
    p.add_argument('--facing', help='normals of sharp.png from relief.facing')
    p.add_argument('--behind', help='mask of a body standing in front of this one')
    p.add_argument('--hold', type=float, default=0.08, help='forms wider than this share of the crop keep the depth they have')
    p.add_argument('--rounds', type=int, default=8), p.add_argument('--width', type=int, default=480)
    p.add_argument('--map', type=int, default=2048), p.add_argument('--strength', type=float, default=1)
    p.add_argument('--broad', type=float, default=0.12, help='forms wider than this share of the crop keep the scene light')
    a = p.parse_args()
    globals()[a.job](a, View(a))
