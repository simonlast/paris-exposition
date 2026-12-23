"""A jointed human body (Anny, Apache 2.0, pip install anny) with named points on it.

Numbers are metres, y up, her front at +z, her left at +x. `pose` bends it about a
hundred times faster than the library: the rest shape is made linear around one build,
and only the points asked for are moved.
"""
import pathlib

import anny
import numpy as np
import torch

T = lambda a: torch.tensor(np.asarray(a), dtype=torch.float32)
model = anny.Anny(local_changes='default').to(torch.float32)
bones = list(model.bone_labels)
bone = {n: i for i, n in enumerate(bones)}
build = list(model.phenotype_labels)  # gender, age, muscle, weight, height, proportions
adult = {'woman': T([1.0, 0.62, 0.5, 0.5, 0.6, 0.6]), 'man': T([0.0, 0.62, 0.6, 0.5, 0.6, 0.6])}
NB = len(bones)


def up(v):
    return torch.stack([v[..., 0], v[..., 2], -v[..., 1]], -1)


def turn(a):
    t = (a * a).sum(-1, keepdim=True).add(1e-12).sqrt()
    k = a / t
    z = torch.zeros_like(k[..., 0])
    x = torch.stack([z, -k[..., 2], k[..., 1], k[..., 2], z, -k[..., 0], -k[..., 1], k[..., 0], z], -1)
    x = x.reshape(*a.shape[:-1], 3, 3)
    return torch.eye(3) + torch.sin(t)[..., None] * x + (1 - torch.cos(t)[..., None]) * x @ x


def _rest(p):
    out = model(
        pose_parameters=torch.eye(4)[None, None].repeat(1, NB, 1, 1),
        phenotype_kwargs={k: p[i : i + 1] for i, k in enumerate(build)},
    )
    return out['rest_vertices'][0].detach(), out['rest_bone_poses'][0].detach()


class Person:
    def __init__(self, kind='woman'):
        self.p0 = adult[kind]
        store = pathlib.Path.home() / f'.cache/person-{kind}.npz'
        if not store.exists():
            v0, b0 = _rest(self.p0)
            dv, db = [], []
            for k in range(len(build)):
                q, s = self.p0.clone(), -0.15 if self.p0[k] > 0.8 else 0.2
                q[k] += s
                v1, b1 = _rest(q)
                dv.append((v1 - v0) / s)
                db.append((b1[:, :3, 3] - b0[:, :3, 3]) / s)
            store.parent.mkdir(exist_ok=True)
            np.savez(store, v0=v0, b0=b0, dv=torch.stack(dv), db=torch.stack(db))
        z = np.load(store)
        self.v0, self.b0, self.dv, self.db = (T(z[k]) for k in ('v0', 'b0', 'dv', 'db'))
        self.parent = [int(x) for x in model.bone_parents]
        ref = model.reference_bone_orientations.to(torch.float32)
        self.set = torch.einsum('jab,jcb->jac', ref, self.b0[:, :3, :3])
        self.set[0] = torch.eye(3)
        self.w = model.vertex_bone_weights.to(torch.float32)
        self.i = torch.tensor(np.asarray(model.vertex_bone_indices)).long()
        self.faces = model.get_triangular_faces()
        self.faces = np.asarray(self.faces if self.faces is not None else model.faces)
        self.rest = up(self.v0).numpy()
        i, w = self.i.numpy(), self.w.numpy()
        self.of = np.array([bones[k] for k in i[np.arange(len(i)), w.argmax(1)]])
        self.ground = self.rest[:, 1].min()
        self.tall = self.rest[:, 1].max() - self.ground
        self._name()

    def pose(self, turns, p, at=slice(None)):
        """turns: {bone number: 3x3}; returns points and joints, y up."""
        d = p - self.p0
        rest = self.v0[at] + torch.einsum('k,kvc->vc', d, self.dv[:, at])
        h = self.b0[:, :3, 3] + torch.einsum('k,kvc->vc', d, self.db)
        x, g, o = [None] * NB, [None] * NB, [None] * NB
        for j in range(NB):
            q = self.parent[j]
            x[j] = turns.get(j, torch.eye(3)) if q < 0 else (x[q] @ turns[j] if j in turns else x[q])
            g[j] = x[j] @ self.set[j]
            o[j] = h[j] if q < 0 else o[q] + g[q] @ (h[j] - h[q])
        g, o = torch.stack(g), torch.stack(o)
        t = o - torch.einsum('jab,jb->ja', g, h)
        w, i = self.w[at], self.i[at]
        v = torch.einsum('vk,vkab,vb->va', w, g[i], rest) + torch.einsum('vk,vka->va', w, t[i])
        return up(v), up(o)

    def part(self, *names):
        return np.where([any(d.startswith(n) for n in names) for d in self.of])[0]

    def level(self, names, a, b, side=0):
        """Points of these bones between two heights (parts of the whole height)."""
        i = self.part(*names)
        y = (self.rest[i, 1] - self.ground) / self.tall
        i = i[(y > a) & (y < b)]
        return i[side * self.rest[i, 0] > 0] if side else i

    def _name(self):
        r, tall, ground = self.rest, self.tall, self.ground
        best = lambda i, f: int(i[np.argmax(f(r[i]))])
        head = self.part('head', 'eye', 'neck03')
        mid = head[np.abs(r[head, 0]) < 0.02]
        n = self.point = {}
        n['nose'] = best(mid, lambda q: q[:, 2])
        nose = r[n['nose']]
        low = mid[(r[mid, 1] < nose[1] - 0.045) & (r[mid, 2] > nose[2] - 0.05)]
        n['chin'] = best(low, lambda q: q[:, 2] - 1.2 * q[:, 1])
        n['crown'] = best(head, lambda q: q[:, 1])
        body = self.part('spine', 'breast', 'root', 'pelvis', 'clavicle', 'shoulder')
        y = (r[body, 1] - ground) / tall
        for s, g in (('L', 1), ('R', -1)):
            b = body[(g * r[body, 0] > 0.04) & (g * r[body, 0] < 0.16) & (y > 0.64) & (y < 0.80)]
            n['breast.' + s] = best(b, lambda q: q[:, 2])
            f = self.part('foot.' + s, 'toe')
            f = f[g * r[f, 0] > 0]
            n['heel.' + s], n['toe.' + s] = best(f, lambda q: -q[:, 2]), best(f, lambda q: q[:, 2])
        c = body[np.abs(r[body, 0]) < 0.02]
        y = (r[c, 1] - ground) / tall
        n['navel'] = best(c[(y > 0.595) & (y < 0.61)], lambda q: q[:, 2])
        n['pubis'] = best(c[(y > 0.46) & (y < 0.52)], lambda q: q[:, 2])
        # joints go by plain names
        self.joint = {'neck': 'neck01', 'skull': 'head', 'pelvis': 'root'}
        for s in 'LR':
            for k, b in (
                ('shoulder', 'upperarm01'), ('elbow', 'lowerarm01'), ('wrist', 'wrist'), ('knuckles', 'finger3-1'),
                ('hip', 'upperleg01'), ('knee', 'lowerleg01'), ('ankle', 'foot'),
            ):
                self.joint[f'{k}.{s}'] = f'{b}.{s}'
        # outlines: the outermost point of a part toward one side of the picture
        limb = lambda *q: ['upperleg', 'lowerleg'] if 'k' in q else ['upperleg'] if 't' in q else ['lowerleg']
        self.edge = {
            'head': head,
            'chest': self.level(['spine', 'breast', 'clavicle', 'shoulder'], 0.62, 0.80),
            'belly': self.level(['spine', 'root', 'pelvis'], 0.48, 0.62),
        }
        for s, g in (('L', 1), ('R', -1)):
            self.edge['thigh.' + s] = self.level(limb('t'), 0.36, 0.44, g)
            self.edge['knee.' + s] = self.level(limb('k'), 0.25, 0.31, g)
            self.edge['calf.' + s] = self.level(limb('c'), 0.13, 0.22, g)
        self.fingers = np.array([d.startswith(('finger', 'metac', 'toe')) for d in self.of])


# what may bend, and how stiff each joint is
SOFT = dict.fromkeys([f'{b}.{s}' for s in 'LR' for b in ('lowerleg01', 'foot', 'wrist')], 3) | dict.fromkeys(
    [f'upperleg01.{s}' for s in 'LR'], 3
) | dict.fromkeys([f'upperarm01.{s}' for s in 'LR'], 0.5) | dict.fromkeys([f'lowerarm01.{s}' for s in 'LR'], 0.5) | dict.fromkeys(
    [f'clavicle.{s}' for s in 'LR'] + [f'pelvis.{s}' for s in 'LR'], 8
) | dict.fromkeys(['spine05', 'spine04', 'spine03', 'spine02', 'spine01'], 7) | dict.fromkeys(['neck01', 'neck02', 'neck03'], 4) | {'head': 2.5}
BENDS = list(SOFT)
STIFF = 2.2 / T([SOFT[n] for n in BENDS])
