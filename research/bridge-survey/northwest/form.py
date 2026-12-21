"""Metric sculpt construction in bridge axes. Origin at the centre of the NW seat."""

import numpy as np
from scipy.interpolate import PchipInterpolator
from skimage.measure import marching_cubes
from pathlib import Path
import os, json, sys
from numpy import sin, cos, pi

pitch = float(os.getenv("STEP", ".029"))
vec = np.asarray


def unit(v):
    return v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-10)


def curve(points, k):
    a = np.array(points, float)
    return (
        PchipInterpolator(np.arange(len(a)), a)(np.linspace(0, len(a) - 1, (len(a) - 1) * k + 1)) if k > 1 else a
    )


V = []
F = []
names = {}


def emit(v, f, name):
    v = np.array(v).reshape(-1, 3)
    f = np.array(f, np.int32).reshape(-1, 3)
    a, b, c = v[f].transpose(1, 0, 2)
    vol = np.sum(np.cross(b - a, c - a) * a) / 6
    if vol < 0:
        f = f[:, ::-1]
    names.setdefault(name, []).append([sum(len(j) for j in V), len(v), sum(len(j) for j in F), len(f)])
    F.append(f + sum(len(j) for j in V))
    V.append(v)


def save(path):
    v = np.vstack(V)
    f = np.vstack(F)
    print(path, len(v), len(f), "bounds", v.min(axis=0), v.max(axis=0))
    area = np.linalg.norm(np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]]), axis=-1)
    print("min area", area.min() / 2, "tiny", sum(area < 1e-9))
    with open(path + ".bin", "wb") as target:
        for ar in [np.array([len(v), len(f)], dtype="u4"), v.astype("f4"), f.astype("u4")]:
            ar.tofile(target)
    Path(path + ".json").write_text(json.dumps(names, indent=1))


class Clay:
    def __init__(self, low, high, h=pitch):
        self.o = np.array(low)
        self.h = h
        self.s = np.full(np.ceil((np.array(high) - self.o) / h).astype(int), 0.5, np.float32)

    def tile(self, lo, hi):
        fr = np.maximum(0, np.floor((lo - self.o) / self.h).astype(int))
        to = np.minimum(self.s.shape, np.ceil((hi - self.o) / self.h).astype(int) + 1)
        ix = tuple(slice(a, b) for a, b in zip(fr, to))
        return self.s[ix], np.moveaxis(
            np.indices(to - fr, dtype=np.float32), 0, -1
        ) * self.h + self.o + fr * self.h

    def blend(self, g, d, k):
        inv = -1 if k < 0 else 1
        k = abs(k)
        g[:] = inv * (np.minimum(inv * g, d) - (0.25 / k) * np.maximum(k - np.abs(inv * g - d), 0) ** 2)

    def oval(self, center, r, axis=(0, 1, 0), guide=(1, 0, 0), k=0.06):
        p = vec(center)
        h = unit(vec(axis))
        w = unit(np.cross(guide, h))
        a = np.cross(h, w)
        M = np.stack([a, h, w])
        ext = np.sqrt((M.T**2) @ (np.asarray(r) ** 2)) + abs(k) * 1.4 + self.h * 2
        g, v = self.tile(p - ext, p + ext)
        q = (v - p) @ M.T / r
        self.blend(g, (np.linalg.norm(q, axis=-1) - 1) * min(r), k)

    def sweep(self, path, k=0.04, s=3):
        pts = curve(path, s)
        for a, b in zip(pts, pts[1:]):
            x, y = a[:3], b[:3]
            d = y - x
            r = max(a[3], b[3]) + abs(k) * 1.25 + self.h * 2
            g, v = self.tile(np.minimum(x, y) - r, np.maximum(x, y) + r)
            u = v - x
            t = np.clip((u @ d) / np.dot(d, d), 0, 1)
            f = np.linalg.norm(u - t[..., None] * d, axis=-1) - a[3] - t * (b[3] - a[3])
            self.blend(g, f, k)

    def mesh(self, name):
        for j in range(3):
            assert self.s.take([0, -1], axis=j).min() > 0, (name, j)
        v, f, _, _ = marching_cubes(self.s, level=0, allow_degenerate=False)
        # Small Taubin correction to even out lattice tessellation without thinning creases.
        f = f.astype(int)
        a, b = f.ravel(), np.roll(f, 1, axis=1).ravel()
        counts = np.bincount(a)
        for r in [0.45, -0.465, 0.43, -0.44]:
            linked = np.stack([np.bincount(a, weights=coord[b]) for coord in v.T], axis=1)
            v = v + r * (linked / counts[:, None] - v)
        emit(v * self.h + self.o, f, name)


def rows(name, v):
    n, s, _ = v.shape
    a = np.arange((n - 1) * s)
    b = a // s * s + (a + 1) % s
    f = np.concatenate([np.stack(t, axis=-1) for t in [(a, b, b + s), (a, b + s, a + s)]])
    i = np.arange(s)
    j = (i + 1) % s
    k = s * (n - 1)
    f = np.vstack(
        [f, np.stack([j, i, i * 0 + n * s], axis=1), np.stack([k + i, k + j, i * 0 + n * s + 1], axis=1)]
    )
    emit(np.vstack([v.reshape(-1, 3), v[[0, -1]].mean(axis=1)]), f, name)


def tube(name, controls, sides=9, samples=3, guide=(1, 0, 0), flute=0, count=5, twist=0):
    a = curve(controls, samples)
    centers = a[:, :3]
    tangent = unit(np.gradient(centers, axis=0))
    h = vec(guide)
    C = []
    D = []
    for t in tangent:
        d = unit(np.cross(t, h))
        if np.linalg.norm(d) < 0.9:
            d = unit(np.cross(t, np.eye(3)[np.argmin(abs(t))]))
        h = unit(np.cross(d, t))
        C.append(h)
        D.append(d)
    r = a[:, 3, None, None]
    s = a[:, -1, None, None]
    theta = (2 * pi / sides) * np.arange(sides)[None, :, None]
    tau = np.linspace(0, 1, len(a))[:, None, None] * twist
    relief = 1 + flute * cos(count * theta + tau)
    v = centers[:, None, :] + relief * (
        r * cos(theta) * np.array(C)[:, None, :] + s * sin(theta) * np.array(D)[:, None, :]
    )
    rows(name, v)


def bead(name, c, r, axis=(0, 1, 0), guide=(1, 0, 0), sides=10, n=7):
    a = np.linspace(-1.525, 1.525, n)
    h = unit(np.array(axis))
    tube(name, [(*(np.array(c) + h * r[1] * sin(t)), r[0] * cos(t), r[2] * cos(t)) for t in a], sides, 1, guide)
