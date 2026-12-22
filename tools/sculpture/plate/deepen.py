"""deepen.py in.npz out.npz gain x,y,z,r[,share] ... : makes folds that are there deeper and their edges tighter, inside balls that fade out.

The shaping model gives pleats and locks in the right place but melted. The shape minus its own smooth version is what stands out or lies
in at the scale of a fold; that difference is added again `gain` times, ridges less than grooves, since cut folds are flat with narrow grooves."""
import sys

import numpy as np
import scipy.sparse as sp
import trimesh

d = np.load(sys.argv[1])
gain = float(sys.argv[3])
t = trimesh.Trimesh(d['v'].astype(float), d['f'], process=True)
v, e = np.asarray(t.vertices).copy(), t.edges_unique
A = sp.coo_matrix((np.ones(2 * len(e), 'f4'), (np.r_[e[:, 0], e[:, 1]], np.r_[e[:, 1], e[:, 0]])), shape=(len(v),) * 2).tocsr()
A = sp.diags((1 / np.maximum(np.asarray(A.sum(1)).ravel(), 1)).astype('f4')) @ A
w = np.zeros(len(v))
for a in sys.argv[4:]:
    q = [float(x) for x in a.split(',')]
    s = np.clip((q[3] - np.linalg.norm(v - q[:3], axis=1)) / (q[3] * 0.35), 0, 1)
    w = np.maximum(w, s * s * (3 - 2 * s) * (q[4] if len(q) > 4 else 1))
edge = t.edges_unique_length.mean()


def smooth(x, sigma):
    for _ in range(int((sigma / edge) ** 2 * 2)):
        x = A @ x
    return x


n = smooth(np.asarray(t.vertex_normals), 0.002)  # steady directions, or the skin chatters
n /= np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9)
for sigma, share in ((0.0085, 1.0), (0.0045, 0.8)):
    h = ((v - smooth(v, sigma)) * n).sum(1)
    h = np.where(h > 0, 0.006 * np.tanh(h / 0.006) * 0.7, 0.008 * np.tanh(h / 0.008) * 1.25)
    v += n * smooth(h * w * gain * share, 0.0021)[:, None]
np.savez(sys.argv[2], v=v.astype('f4'), f=np.asarray(t.faces).astype('i4'), up=1)
print('deepened', int((w > 0).sum()), 'edge', round(float(edge), 5))
