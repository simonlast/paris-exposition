"""mend.py in.npz out.npz: replace what the scan could not hold (two thin horns, one fingertip).
Horn centre lines are the scan's own, from its black vertices; rings and taper from the museum close-up."""

import sys

sys.path.insert(0, str(__import__('pathlib').Path(__file__).resolve().parents[1]))
from rays import *
from scipy.interpolate import make_splprep
from scipy.spatial import cKDTree

d = np.load(sys.argv[1])
v, f = d['v'].astype(float), d['f']
n = d['n'].astype(float) if 'n' in d else np.asarray(trimesh.Trimesh(v, f, process=False).vertex_normals)


def tube(P, rad, M=2, seg=40, ring=None):
    P = np.array(P, float)
    s, _ = make_splprep(P.T, s=len(P) * 2e-6, k=3)
    u = np.linspace(0, 1, 2000)
    C = s(u).T
    L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(C, axis=0), axis=1))]
    K = int(L[-1] / 0.0009)
    t = np.linspace(0, L[-1], K)
    C = np.stack([np.interp(t, L, C[:, i]) for i in range(3)], 1)
    T = np.gradient(C, axis=0)
    T /= np.linalg.norm(T, axis=1, keepdims=True)
    a = np.zeros_like(C)
    b = np.array([1.0, 0, 0])
    for i in range(K):
        b = b - T[i] * (b @ T[i])
        b /= np.linalg.norm(b)
        a[i] = b
    c = np.cross(T, a)
    th = np.linspace(0, 2 * np.pi, seg, endpoint=False)
    r = rad(t, L[-1], th)
    V = C[:, None] + r[:, :, None] * (
        np.cos(th)[None, :, None] * a[:, None] + np.sin(th)[None, :, None] * c[:, None]
    )
    i = np.arange(K - 1)[:, None] * seg
    j = np.arange(seg)
    j2 = (j + 1) % seg
    F = np.concatenate(
        [
            np.stack([i + j, i + j2, i + seg + j], -1).reshape(-1, 3),
            np.stack([i + j2, i + seg + j2, i + seg + j], -1).reshape(-1, 3),
        ]
    )
    V = V.reshape(-1, 3)
    F = np.vstack(
        [
            F,
            [[len(V), (q + 1) % seg, q] for q in range(seg)],
            [[len(V) + 1, (K - 1) * seg + q, (K - 1) * seg + (q + 1) % seg] for q in range(seg)],
        ]
    )
    V = np.vstack([V, C[0], C[-1]])
    m = trimesh.Trimesh(V, F, process=False)
    if m.volume < 0:
        F = F[:, ::-1]
        m = trimesh.Trimesh(V, F, process=False)
    return V, F, np.asarray(m.vertex_normals), C


def horn(t, L, th):
    q = t / L
    r = 0.0185 * (1 - q) ** 0.8 * 0.86 + 0.0027 * (1 - q**8)
    # rings: close and strong at the foot, fading to a smooth tip; each leans a little, sharp above and sloped below
    pitch = 0.0095 - 0.0025 * q
    ph = np.cumsum(np.gradient(t) / pitch)[:, None] + 0.13 * np.sin(th)[None]
    w = ph % 1
    saw = np.where(w < 0.7, w / 0.7, (1 - w) / 0.3)
    saw = saw * saw * (3 - 2 * saw)
    a = 0.0021 * np.clip((0.86 - q) / 0.2, 0, 1) * (r / 0.0185 + 0.25)
    return (
        np.maximum(r[:, None] + a[:, None] * (saw - 0.5), 2e-4)
        * np.where(q > 0.985, np.sqrt(np.clip((1 - q) / 0.015, 0, 1)), 1)[:, None]
    )


A = [
    (0.25, 1.195, 0.474),
    (0.243, 1.21, 0.479),
    (0.232, 1.25, 0.485),
    (0.224, 1.275, 0.488),
    (0.219, 1.3, 0.4915),
    (0.212, 1.325, 0.493),
    (0.209, 1.35, 0.4925),
    (0.209, 1.375, 0.493),
    (0.2105, 1.4, 0.4945),
    (0.210, 1.425, 0.493),
    (0.212, 1.45, 0.491),
    (0.216, 1.475, 0.488),
    (0.222, 1.5, 0.486),
    (0.2285, 1.525, 0.4815),
    (0.2335, 1.55, 0.479),
    (0.2365, 1.575, 0.478),
    (0.236, 1.6, 0.478),
    (0.235, 1.63, 0.478),
    (0.234, 1.655, 0.479),
]
B = [
    (0.130, 1.255, 0.348),
    (0.126, 1.275, 0.352),
    (0.121, 1.3, 0.362),
    (0.1155, 1.325, 0.369),
    (0.114, 1.35, 0.3735),
    (0.115, 1.375, 0.3765),
    (0.116, 1.4, 0.378),
    (0.1185, 1.425, 0.379),
    (0.12, 1.45, 0.380),
    (0.1235, 1.475, 0.3785),
    (0.128, 1.5, 0.377),
    (0.133, 1.525, 0.3755),
    (0.138, 1.55, 0.373),
    (0.142, 1.575, 0.3705),
    (0.1425, 1.6, 0.371),
    (0.142, 1.63, 0.371),
    (0.141, 1.66, 0.372),
]


def finger(t, L, th):
    q = t / L
    r = np.interp(
        q, [0, 0.3, 0.5, 0.62, 0.8, 0.92, 1], [0.0082, 0.0089, 0.0093, 0.0091, 0.0092, 0.0088, 0.008]
    )
    x = np.clip((t - (L - 0.008)) / 0.008, 0, 1)
    r = r * np.sqrt(np.clip(1 - x * x, 0.0004, 1))
    # flattened a little above and below, as the photograph shows
    return r[:, None] * (1 + 0.05 * np.cos(2 * th))[None]


I = [
    (-0.374, 1.472, 0.634),
    (-0.3815, 1.4675, 0.6465),
    (-0.3885, 1.4640, 0.6575),
    (-0.3965, 1.4625, 0.667),
    (-0.4025, 1.4622, 0.674),
    (-0.4075, 1.4621, 0.680),
    (-0.4112, 1.4620, 0.6845),
]
parts = [tube(A, horn), tube(B, horn), tube(I, finger)]
tag = [1, 1, 0]
kill = np.zeros(len(v), bool)
for V, F, N_, C in parts[:2]:
    dd, i = cKDTree(C).query(v, distance_upper_bound=0.034)
    y0 = C[0, 1] + 0.03
    rr = 0.0185 * (1 - np.minimum(i, len(C) - 1) / len(C)) ** 0.8 + 0.004
    kill |= (
        np.isfinite(dd)
        & (dd < np.where(v[:, 1] > y0 + 0.075, np.maximum(rr * 1.35, 0.012), rr * 0.72))
        & (v[:, 1] > y0)
    )
# The scan closed the slot of daylight between the raised arm and the face. Cut it through and line it.
from skimage.measure import points_in_poly

AZ, EL, CE, HF = -10, -5, np.array([-0.68, 1.98, 0.1]), 0.16
px = np.array(
    [
        (284, 45),
        (298, 110),
        (313, 190),
        (321, 290),
        (326, 372),
        (336, 388),
        (345, 370),
        (351, 300),
        (344, 210),
        (334, 120),
        (328, 62),
        (308, 38),
    ],
    float,
)
a_, e_ = np.radians([AZ, EL])
bk = np.array([np.sin(a_) * np.cos(e_), np.sin(e_), np.cos(a_) * np.cos(e_)])
ri = np.array([np.cos(a_), 0, -np.sin(a_)])
up = np.cross(bk, ri)
XY = np.c_[(px[:, 0] + 0.5) / 350 - 1, 1 - (px[:, 1] + 0.5) / 350] * HF
from scipy.interpolate import splprep, splev

tck, _ = splprep(np.vstack([XY, XY[:1]]).T, s=1e-7, per=1)
XY = np.array(splev(np.linspace(0, 1, 601)[:-1], tck)).T
# A little wider than drawn, so that daylight reads through it.
XY = XY.mean(0) + (XY - XY.mean(0)) * [1.45, 1.03]
xv = v - CE
q2 = np.c_[xv @ ri, xv @ up]
dep = xv @ bk
near_ = (abs(q2 - XY.mean(0)) < 0.12).all(1) & (abs(dep) < 0.3)
ins = np.zeros(len(v), bool)
ins[near_] = points_in_poly(q2[near_], XY)
S = Scan(v, f, n=n)
mid = XY.mean(0)
wide = mid + (XY - mid) * (1 + 0.0002 / np.maximum(np.linalg.norm(XY - mid, axis=1, keepdims=True), 1e-6))
O = CE + wide[:, :1] * ri + wide[:, 1:] * up


def hit(sgn):
    t, B, P = S.cast(O + sgn * 0.3 * bk, np.tile(-sgn * bk, (len(O), 1)))
    return np.where(t >= 0, (P - CE) @ bk, np.nan)


fr, ba = hit(1), hit(-1)
fill = lambda a: np.interp(np.arange(len(a)), np.where(np.isfinite(a))[0], a[np.isfinite(a)])
from scipy.ndimage import median_filter, gaussian_filter1d

fr, ba = [gaussian_filter1d(median_filter(fill(a), 81, mode='wrap'), 20, mode='wrap') for a in (fr, ba)]
print('slot depth mm', ((fr - ba) * 1000).round()[::20], 'cut', ins.sum())
cutv = ins & (dep < np.nanmax(fr) + 0.02) & (dep > np.nanmin(ba) - 0.02)
RN = 40
w_ = np.linspace(0, 1, RN)[:, None]
D_ = fr[None] * (1 - w_) + ba[None] * w_
wv = (O[None] + D_[:, :, None] * bk).reshape(-1, 3)
mm = len(O)
i = np.arange(RN - 1)[:, None] * mm
j = np.arange(mm)
j2 = (j + 1) % mm
wf = np.concatenate(
    [
        np.stack([i + j, i + j2, i + mm + j], -1).reshape(-1, 3),
        np.stack([i + j2, i + mm + j2, i + mm + j], -1).reshape(-1, 3),
    ]
)
wm = trimesh.Trimesh(wv, wf, process=False)
if (
    wm.face_normals
    * (
        (CE + mid[0] * ri + mid[1] * up + ((wm.triangles_center - CE) @ bk)[:, None] * bk)
        - wm.triangles_center
    )
).sum(1).mean() < 0:
    wf = wf[:, ::-1]
    wm = trimesh.Trimesh(wv, wf, process=False)
parts.append((wv, wf, np.asarray(wm.vertex_normals), None))
tag.append(0)
f = f[~kill[f].any(1) & ~cutv[f].all(1)]
# bring the last ring of points onto the cut's edge, so that it runs clean
k_ = np.where(cutv)[0]
t_ = cKDTree(XY).query(q2[k_])[1]
v[k_] = CE + XY[t_, :1] * ri + XY[t_, 1:] * up + dep[k_, None] * bk
m = trimesh.Trimesh(v, f, process=False)
cc = trimesh.graph.connected_components(m.face_adjacency, min_len=3000)
k = np.zeros(len(f), bool)
for q in cc:
    k[q] = True
f = f[k]
print('kept parts', [len(q) for q in cc][:8])
kind = np.zeros(len(v), 'u1')
o = len(v)
Vs, Fs, Ns, Ks = [v], [f], [n], [kind]
for (V, F, N_, C), g in zip(parts, tag):
    Vs.append(V)
    Fs.append(F + o)
    Ns.append(N_)
    Ks.append(np.full(len(V), g, 'u1'))
    o += len(V)
v, f, n, kind = np.vstack(Vs), np.vstack(Fs), np.vstack(Ns), np.concatenate(Ks)
u = np.unique(f)
r = np.full(len(v), -1)
r[u] = np.arange(len(u))
np.savez(sys.argv[2], v=v[u].astype('f4'), f=r[f].astype('i4'), n=n[u].astype('f4'), kind=kind[u], up=1)
print(len(u), len(f))
