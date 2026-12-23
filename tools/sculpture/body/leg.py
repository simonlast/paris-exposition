"""A lower leg and foot with real bones, for a figure whose own foot melted. It works like `hand.py`.

  from leg import leg, stand
  V, F = leg('R', flex=20, toes=0)            flex: degrees the toes point down from standing
  V = stand(V, knee, ankle, toward, wide)     knee and ankle on the figure, `toward`: where the toes point

The leg comes closed below the knee, ankle at the origin, knee one unit up along +y, toes toward +z.
"""
import numpy as np
import trimesh
from person import Person, T, bone, turn, up

_who = {}


def leg(side, flex=0, toes=0, kind='woman', fine=2):
    who = _who.setdefault(kind, Person(kind))
    b0 = who.pose({}, who.p0)[1].numpy()
    g = lambda n, b: b[bone[f'{n}.{side}']]
    raw = lambda q: np.linalg.lstsq(up(T(np.eye(3))).numpy().T, q, rcond=None)[0]
    ahead = g('toe1-1', b0) * 0.5 + g('toe4-1', b0) * 0.5 - g('foot', b0)
    ahead[1] = 0
    across = np.cross([0, 1, 0], ahead / np.linalg.norm(ahead))
    turns = {bone[f'foot.{side}']: turn(T(raw(across * np.radians(flex))[None]))[0]}
    for k in range(1, 6):
        turns[bone[f'toe{k}-1.{side}']] = turn(T(raw(across * np.radians(toes))[None]))[0]
    v, b = (a.numpy() for a in who.pose(turns, who.p0))
    near = np.array([n.endswith('.' + side) and n.startswith(('lowerleg', 'foot', 'toe')) for n in who.of])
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
    o, y = g('foot', b), g('lowerleg01', b) - g('foot', b)
    size = np.linalg.norm(y)
    y = y / size
    z = ahead - (ahead @ y) * y
    z /= np.linalg.norm(z)
    A = np.array([np.cross(y, z), y, z])
    return (V - o) @ A.T / size, F


def stand(V, knee, ankle, toward, wide=1.0):
    y = np.asarray(knee, float) - ankle
    size = np.linalg.norm(y)
    y = y / size
    z = np.asarray(toward, float) - (np.asarray(toward, float) @ y) * y
    z /= np.linalg.norm(z)
    return V * [size * wide, size, size * wide] @ np.array([np.cross(y, z), y, z]) + ankle
