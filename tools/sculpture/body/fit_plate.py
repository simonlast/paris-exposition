"""Find the body behind a figure in a plate, and what the artist made longer or shorter.

  python fit_plate.py figure.json out.npz        about two minutes

figure.json (pixels of the whole plate, y down):
  "plate": "A45678S.jpg", "kind": "woman" or "man",
  "camera": {"fov": 32.6, "pitch": 0.1, "roll": -0.4, "shift": -0.03}   the survey's own camera, degrees
             fov is upright, for the whole plate. No survey: "fov" near 35 and "free": true
  "turn": 75        first guess: how far she is turned to the picture's right, degrees
  "points": {"crown": [x, y], "chin": [..], "elbow.L": [..], "knee.R": [x, null] ...}
             L is the figure's own left. null means that only the other number is known
  "edges": {"head": {"top": 498, "left": 1128}, "calf.R": {"left": 1119}, "chest": {...}}
  "loose": {"elbow.L": 8}       pixels of doubt where it is more than 1 percent of the height
  "bend": {"upperarm01.L": [-0.6, -0.6, 0]}   a first guess for a strongly bent joint, radians
  "stands": true    soles level, weight over the feet (false for a seated or flying figure)
  "crop": [x0, y0, x1, y1]

It writes the posed body (metres, y up, front +z, own scale), out.jpg (the body's outline
over the plate, and the body from the front, 45 degrees and the side) and out.ratios.json: lengths in percent of the
standing height, so two plates, or a plate and our own render, can be compared whatever
the camera. Marks on our render of the same view go through the same script.
"""
import json
import math
import sys

import cv2
import numpy as np
import torch
from person import BENDS, STIFF, Person, T, bone, build, turn

torch.set_num_threads(2)
job, out = sys.argv[1:3]
q = json.load(open(job))
plate = cv2.imread(q['plate'])
H, W = plate.shape[:2]
who = Person(q.get('kind', 'woman'))
cam = {'pitch': 0, 'roll': 0, 'shift': 0, 'free': False} | q['camera']
points, edges, loose = q.get('points', {}), q.get('edges', {}), q.get('loose', {})
ys = [p[1] for p in points.values() if p[1] is not None]
high = q.get('high') or max(ys) - min(ys)
doubt = 0.01 * high

used = np.unique(np.r_[list(who.point.values()), np.concatenate(list(who.edge.values()))])
at = {int(v): i for i, v in enumerate(used)}
part = {k: torch.tensor([at[int(v)] for v in ix]) for k, ix in who.edge.items()}
spot = {k: at[v] for k, v in who.point.items()}
used = torch.tensor(used)
above = torch.sigmoid((T(who.rest[:, 1]) - float(who.rest[who.point['chin'], 1])) / 0.02)
of_head = above * T(np.isin(np.arange(len(who.rest)), who.part('head', 'eye', 'neck03')))

par = {
    'pose': torch.zeros(len(BENDS), 3),
    'build': who.p0.clone(),
    'head': T([0.0]),
    'turn': T([0, math.radians(q.get('turn', 0)), 0]),
    'fov': T([math.radians(cam['fov'])]),
    'pitch': T([math.radians(cam['pitch'])]),
}
rest = torch.zeros(len(BENDS), 3)  # what a joint does when the plate says nothing: the arms hang
for n, a in {'upperarm01.L': [0, 0.45, 0], 'upperarm01.R': [0, -0.45, 0], **q.get('bend', {})}.items():
    rest[BENDS.index(n)] = T(a)
par['pose'] = rest.clone()
tall0 = who.tall
far = tall0 * (H / high) / 2 / math.tan(math.radians(cam['fov']) / 2)
xs = [p[0] for p in points.values() if p[0] is not None]
f0 = 1 / math.tan(math.radians(cam['fov']) / 2)
midx, midy = np.mean(xs), (max(ys) + min(ys)) / 2
par['place'] = T([(midx / W * 2 - 1) * W / H / f0 * far, (1 - midy / H * 2 + 2 * cam['shift']) / f0 * far, -far])
for v in par.values():
    v.requires_grad_(True)
roll = math.radians(cam['roll'])
ROLL = T([[math.cos(roll), -math.sin(roll), 0], [math.sin(roll), math.cos(roll), 0], [0, 0, 1]])


def body(p, at=used):
    r = turn(p['pose'])
    v, b = who.pose({bone[n]: r[i] for i, n in enumerate(BENDS)}, p['build'].clamp(0, 1), at)
    c = b[bone['neck03']]
    v = v + (v - c) * of_head[at][:, None] * (torch.exp(p['head']) - 1)
    mid = b[bone['root']]
    y = turn(p['turn'][None])[0]
    return (v - mid) @ y.T, (b - mid) @ y.T


def see(v, p):
    """points standing upright in front of the camera, in pixels of the plate"""
    a = p['pitch'][0]
    c, s = torch.cos(a), torch.sin(a)
    x, y, z = (v + p['place']).unbind(-1)
    y, z = y * c + z * s, z * c - y * s
    u = torch.stack([x, y, z], -1) @ ROLL
    f = 1 / torch.tan(p['fov'][0] / 2)
    sx = u[:, 0] / -u[:, 2] * f * H / W
    sy = u[:, 1] / -u[:, 2] * f - 2 * cam['shift']
    return torch.stack([(sx + 1) / 2 * W, (1 - sy) / 2 * H], -1)


def most(p, way):
    s = p @ T(way)
    return (torch.softmax(s / (0.004 * high), 0) * s).sum()


WAYS = {'left': [-1, 0], 'right': [1, 0], 'top': [0, -1], 'bottom': [0, 1]}


def misses(p):
    v, b = body(p)
    pv, pb = see(v, p), see(b, p)
    m = []
    for n, xy in points.items():
        got = pv[spot[n]] if n in spot else pb[bone[who.joint[n]]]
        for k in (0, 1):
            if xy[k] is not None:
                m.append((n + (' x', ' y')[k], (got[k] - xy[k]) / loose.get(n, doubt)))
    for n, sides in edges.items():
        for side, x in sides.items():
            sg = -1 if side in ('left', 'top') else 1
            m.append((f'{n} {side}', (most(pv[part[n]], WAYS[side]) - sg * x) / loose.get(n, doubt)))
    return m, v, b


def loss(p):
    m, v, b = misses(p)
    l = sum(9 * torch.log1p(e**2 / 9) for _, e in m)
    l = l + 0.5 * (((p['pose'] - rest) / STIFF[:, None]) ** 2).sum()
    l = l + (((p['build'] - who.p0) / T([0.03, 0.1, 0.25, 0.25, 0.2, 0.25])) ** 2).sum()
    l = l + ((p['head'] / 0.12) ** 2).sum() + ((p['turn'][[0, 2]] / 0.06) ** 2).sum()
    if cam['free']:
        l = l + ((p['fov'] - math.radians(cam['fov'])) / 0.15).square().sum() + (p['pitch'] / 0.12).square().sum()
    knee = p['pose'][[BENDS.index('lowerleg01.L'), BENDS.index('lowerleg01.R')]]
    l = l + ((torch.relu(-knee[:, 0]) * 20) ** 2).sum() + ((knee[:, 1:] / 0.12) ** 2).sum()
    if q.get('stands', True):
        hl, hr, tl, tr = (v[spot[k], 1] for k in ('heel.L', 'heel.R', 'toe.L', 'toe.R'))
        # depth the plate can't show: nothing twists or crosses without a reason
        own = lambda a, c: (b[bone[who.joint[a]]] - b[bone[who.joint[c]]]) @ turn(p['turn'][None])[0]
        l = l + ((own('ankle.L', 'ankle.R')[0] - 0.13) / 0.04).square() + (own('ankle.L', 'ankle.R')[2] / 0.12).square()
        l = l + (own('hip.L', 'hip.R')[1:] / 0.05).square().sum() + (own('shoulder.L', 'shoulder.R')[2] / 0.10).square()
        l = l + ((own('knee.L', 'knee.R')[0] - 0.15) / 0.06).square()
        for s in 'LR':
            e = (v[spot['toe.' + s]] - v[spot['heel.' + s]]) @ turn(p['turn'][None])[0]
            l = l + ((e[0] / e.norm() - (0.12 if s == 'L' else -0.12)) / 0.15).square()
        l = l + (torch.stack([hl - tl, hr - tr, hl - hr]) / 0.03).square().sum()
        feet = (b[bone['foot.L']] + b[bone['foot.R']]) / 2
        lean = torch.cat([(b[bone['root']] - feet)[[0, 2]], (b[bone['neck01']] - feet)[[0, 2]]])
        l = l + (lean / 0.07).square().sum()
    return l


if __name__ == '__main__':
    slow = [par['fov'], par['pitch']] if cam['free'] else []
    if not cam['free']:
        par['fov'].requires_grad_(False)
        par['pitch'].requires_grad_(False)
    groups = [
        {'params': [par['pose'], par['head'], par['turn'], par['place']], 'lr': 0.03},
        {'params': [par['build'], *slow], 'lr': 0.015},
    ]
    opt = torch.optim.Adam(groups)
    first = [g['lr'] for g in groups]
    N = 480
    for k in range(N):
        for g, a in zip(opt.param_groups, first):
            g['lr'] = a * (1 if k < 330 else 0.3 if k < 430 else 0.1)
        opt.zero_grad()
        l = loss(par)
        l.backward()
        opt.step()
        if k % 120 == 0:
            print(k, round(l.item(), 1), flush=True)
    m, _, _ = misses(par)
    m = sorted(((abs(e.item()), n) for n, e in m), reverse=True)
    print('worst marks, in doubts:', [(n, round(e, 1)) for e, n in m[:8]])
    with torch.no_grad():
        v, b = body(par, slice(None))
        pv = see(v, par).numpy()
        v, b = v.numpy(), b.numpy()

    # lengths along the body, so that a bow, a bent knee or the camera do not count
    j = lambda n: b[bone[who.joint[n]]]
    d = lambda *n: sum(float(np.linalg.norm(j(a) - j(c))) for a, c in zip(n[:-1], n[1:]))
    with torch.no_grad():
        flat = {k: x.clone() for k, x in par.items()}
        flat['pose'][:] = 0
        flat['turn'][:] = 0
        s, sj = body(flat, slice(None))
        s, sj = s.numpy(), sj.numpy()
    tall = float(np.ptp(s[:, 1]))
    skull = s[who.part('head', 'eye')]
    chin = s[who.point['chin'], 1]
    skull = skull[skull[:, 1] > chin]
    parts = {
        'head': s[:, 1].max() - chin,
        'headWidth': float(np.ptp(skull[:, 0])),
        'shoulders': d('shoulder.L', 'shoulder.R'),
        'upperArm': (d('shoulder.L', 'elbow.L') + d('shoulder.R', 'elbow.R')) / 2,
        'forearm': (d('elbow.L', 'wrist.L') + d('elbow.R', 'wrist.R')) / 2,
        'thigh': (d('hip.L', 'knee.L') + d('hip.R', 'knee.R')) / 2,
        'shin': (d('knee.L', 'ankle.L') + d('knee.R', 'ankle.R')) / 2,
    }
    ratios = {k: round(100 * float(x) / tall, 1) for k, x in parts.items()}
    ratios['headsTall'] = round(100 / ratios['head'], 2)
    a = par['turn'][1].item()
    seen = {
        'turn': round(math.degrees(a), 1),
        'pitch': round(math.degrees(par['pitch'].item()), 2),
        'fov': round(math.degrees(par['fov'].item()), 2),
        'distance': round(float(-par['place'][2]) / tall, 2),
        'headAgainstBody': round(math.exp(par['head'].item()), 3),
    }
    json.dump({'ratios': ratios, 'camera': seen}, open(out.replace('.npz', '.ratios.json'), 'w'), indent=1)
    print(ratios, seen)
    f = who.faces
    f = np.vstack([f[:, [0, 1, 2]], f[:, [0, 2, 3]]]) if f.shape[1] == 4 else f
    y = turn(par['turn'][None])[0].detach().numpy()
    np.savez(out, v=v @ y, b=b @ y, f=f, turn=y, place=par['place'].detach().numpy(), of=who.of)

    x0, y0, x1, y1 = q.get('crop') or [
        int(min(pv[:, 0].min(), min(xs)) - 0.1 * high), int(min(ys) - 0.1 * high),
        int(max(pv[:, 0].max(), max(xs)) + 0.1 * high), int(max(ys) + 0.1 * high),
    ]
    x0, y0, x1, y1 = max(x0, 0), max(y0, 0), min(x1, W), min(y1, H)
    k = 900 / (y1 - y0)
    pic = cv2.resize(plate[y0:y1, x0:x1], None, fx=k, fy=k, interpolation=cv2.INTER_CUBIC)

    def paint(pts, w, h, depth, normal):
        im = np.full((h, w, 3), 40, 'u1')
        for i in np.argsort(-depth[f].mean(1)):
            c = 60 + 180 * max(0, float(normal[i]))
            cv2.fillConvexPoly(im, (pts[f[i]] * 16).astype('i4'), (c, c, c), cv2.LINE_AA, 4)
        return im

    light = np.array([-0.45, 0.5, 0.74])

    def norm(u):
        n = np.cross(u[f[:, 1]] - u[f[:, 0]], u[f[:, 2]] - u[f[:, 0]])
        return n / np.linalg.norm(n, axis=1)[:, None] @ light

    here = (pv - [x0, y0]) * k
    mask = np.zeros(pic.shape[:2], 'u1')
    for t in here[f].astype('i4'):
        cv2.fillConvexPoly(mask, t, 1)
    line, _ = cv2.findContours(mask, 0, 2)
    over = pic.copy()
    cv2.drawContours(over, line, -1, (0, 0, 255), 1, cv2.LINE_AA)
    for n, (x, t) in points.items():
        if x is not None and t is not None:
            cv2.circle(over, (int((x - x0) * k), int((t - y0) * k)), 4, (0, 200, 255), 1, cv2.LINE_AA)
    row = [pic, over]
    for deg in (0, 45, 90):
        c, s_ = math.cos(math.radians(-deg)), math.sin(math.radians(-deg))
        u = v @ y @ np.array([[c, 0, s_], [0, 1, 0], [-s_, 0, c]]).T
        g = 800 / np.ptp(u[:, 1])
        pts = np.c_[230 + (u[:, 0] - u[:, 0].mean()) * g, 850 - (u[:, 1] - u[:, 1].min()) * g]
        row.append(paint(pts, 460, 900, -u[:, 2], norm(u)))
    cv2.imwrite(out.replace('.npz', '.jpg'), np.hstack(row))
