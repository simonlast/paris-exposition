"""A hand with real bones, for a figure whose own hand melted.

  from hand import hand
  V, F = hand('L', {1: (.3, .3, .2), 2: (1.2, 1.1, .6), 3: ..., 4: ..., 5: ...}, spread=0.1)

Curl of each finger in radians at its three joints, 1 is the thumb. The hand comes closed at the
wrist, wrist at the origin, middle knuckle along +y, back of the hand toward +z, one unit from
the wrist to the middle knuckle. `place(V, wrist, along, back, size)` puts it on an arm.
"""
import numpy as np
import trimesh
from person import Person, T, bone, turn, up

_who = {}


def _axes(b, s):
    g = lambda n: b[bone[f'{n}.{s}']]
    o = g('wrist')
    y = g('finger3-1') - o
    size = np.linalg.norm(y)
    y = y / size
    x = g('finger2-1') - g('finger5-1')
    x = x - (x @ y) * y
    x /= np.linalg.norm(x)
    z = np.cross(x, y)
    return o, np.array([x, y, z]), size


def hand(side, curl, spread=0.0, kind='woman', fine=2):
    who = _who.setdefault(kind, Person(kind))
    v0, b0 = (a.numpy() for a in who.pose({}, who.p0))
    o, A, size = _axes(b0, side)
    palm = b0[bone[f'finger3-3.{side}']] - b0[bone[f'finger3-1.{side}']]  # at rest the fingers bend a little inward
    if A[2] @ palm > 0:
        A[2] *= -1
    raw = lambda q: np.linalg.lstsq(up(T(np.eye(3))).numpy().T, q, rcond=None)[0]
    turns = {}
    for k, angles in curl.items():
        for j, a in enumerate(angles):
            if k == 1:
                d = b0[bone[f'finger1-3.{side}']] - b0[bone[f'finger1-1.{side}']]
                inward = -0.55 * A[2] - 0.85 * A[0]
                axis = np.cross(d, inward)
            else:
                axis = np.cross(A[1], -A[2])
            r = raw(axis / np.linalg.norm(axis)) * a
            if j == 0 and k > 1:
                r = r + raw(np.cross(A[1], A[0])) * spread * (3.5 - k) / 1.5
            turns[bone[f'finger{k}-{j + 1}.{side}']] = turn(T(r[None]))[0]
    v = who.pose(turns, who.p0)[0].numpy()
    near = np.array([n.endswith('.' + side) and n.startswith(('wrist', 'metacarpal', 'finger')) for n in who.of])
    m = trimesh.Trimesh(v, who.faces[near[who.faces].all(1)], process=False)
    m.merge_vertices()
    m = max(m.split(only_watertight=False), key=lambda q: len(q.faces))
    for _ in range(fine):
        m = m.subdivide_loop(1)
    V, F = np.asarray(m.vertices), np.asarray(m.faces)
    e = np.sort(m.edges, 1)
    once, n = np.unique(e, axis=0, return_counts=True)
    rim = {tuple(q) for q in once[n == 1]}
    open_ = np.array([q for q in m.edges if tuple(sorted(q)) in rim])
    V = np.vstack([V, V[np.unique(open_)].mean(0)])
    F = np.vstack([F, np.c_[open_[:, ::-1], np.full(len(open_), len(V) - 1)]])
    V = (V - o) @ A.T / size
    if np.linalg.det(A) < 0:
        F = F[:, ::-1]
    return V, F


def place(V, wrist, along, back, size):
    y = np.asarray(along, float) / np.linalg.norm(along)
    z = np.asarray(back, float) - (np.asarray(back, float) @ y) * y
    z /= np.linalg.norm(z)
    return V * size @ np.array([np.cross(y, z), y, z]) + wrist
