import numpy as np, trimesh, cv2


class Scan:
    def __init__(s, v, f, uv=None, tex=None, n=None):
        s.v = np.asarray(v, float)
        s.f = np.asarray(f)
        s.uv = uv
        s.tex = tex
        s.m = trimesh.Trimesh(s.v, s.f, process=False)
        s.I = trimesh.ray.ray_pyembree.RayMeshIntersector(s.m, scale_to_box=False)
        s.n = n if n is not None else np.asarray(s.m.vertex_normals)

    def cast(s, o, d):
        """tri id, bary, hit point"""
        t = s.I.intersects_first(o, d)
        h = t >= 0
        T = s.v[s.f[t[h]]]
        e1, e2 = T[:, 1] - T[:, 0], T[:, 2] - T[:, 0]
        p = np.cross(d[h], e2)
        q = o[h] - T[:, 0]
        det = (e1 * p).sum(1)
        det = np.where(abs(det) < 1e-14, 1e-14, det)
        u = (q * p).sum(1) / det
        r = np.cross(q, e1)
        w = (d[h] * r).sum(1) / det
        B = np.zeros((len(o), 3))
        B[h] = np.stack([1 - u - w, u, w], 1)
        P = np.zeros((len(o), 3))
        P[h] = (T * B[h][:, :, None]).sum(1)
        return t, B, P

    def at(s, a, t, B):
        h = t >= 0
        o = np.zeros((len(t), a.shape[1]))
        o[h] = (a[s.f[t[h]]] * B[h][:, :, None]).sum(1)
        return o

    def colour(s, t, B):
        q = s.at(s.uv, t, B)
        H, W = s.tex.shape[:2]
        c = (
            cv2.remap(
                s.tex,
                (q[:, 0] * W - 0.5).astype('f4').reshape(-1, 1)[:, :1].reshape(1, -1)[:, :].reshape(-1, 1),
                ((1 - q[:, 1]) * H - 0.5).astype('f4').reshape(-1, 1),
                cv2.INTER_LINEAR,
            )
            if len(q) < 32000
            else np.vstack(
                [
                    cv2.remap(
                        s.tex,
                        (q[i : i + 30000, 0] * W - 0.5).astype('f4').reshape(-1, 1),
                        ((1 - q[i : i + 30000, 1]) * H - 0.5).astype('f4').reshape(-1, 1),
                        cv2.INTER_LINEAR,
                    )
                    for i in range(0, len(q), 30000)
                ]
            )
        )
        c = c.reshape(-1, 3).astype(float)
        c[t < 0] = 0
        return c


def ortho(az, el, c, half, N):
    """orthographic square view: rays, and R rows = right, up, back"""
    a, e = np.radians([az, el])
    b = np.array([np.sin(a) * np.cos(e), np.sin(e), np.cos(a) * np.cos(e)])
    r = np.array([np.cos(a), 0, -np.sin(a)])
    u = np.cross(b, r)
    R = np.stack([r, u, b])
    x = ((np.arange(N) + 0.5) / N * 2 - 1) * half
    X, Y = np.meshgrid(x, -x)
    o = np.asarray(c) + X.ravel()[:, None] * r + Y.ravel()[:, None] * u + 4 * b
    return o, np.tile(-b, (N * N, 1)), R


def clay(n, R, h, L=(-0.5, 0.6, 0.6)):
    q = n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9) @ R.T
    L = np.array(L) / np.linalg.norm(L)
    return np.where(h, np.clip(0.22 + 0.12 * q[:, 1] + 0.78 * np.clip(q @ L, 0, 1), 0, 1) ** 0.8 * 235, 40)
