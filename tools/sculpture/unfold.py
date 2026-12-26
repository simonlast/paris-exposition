"""Open the folded triangles that heavy reduction leaves behind.

A fold shows as a fine black crack, because its shading belongs to the other side. Each folded
triangle is repaired by the best of a swapped edge, a merged edge or a moved point, judged by
how well the triangles around it then face the way the full surface does.
"""

import numpy as np
from scipy.spatial import cKDTree


def unfold(v, f, hv, hn, passes=8, steep=0.5):
    """v, f: reduced mesh. hv, hn: points and normals of the full one."""
    v = np.asarray(v, float).copy()
    faces = [tuple(int(i) for i in t) for t in f]
    alive = [True] * len(faces)
    ring = [set() for _ in v]
    for k, t in enumerate(faces):
        for i in t:
            ring[i].add(k)
    tree = cKDTree(hv)

    def agree(p):
        """How far each triangle (n, 3, 3) turns from the full surface, 1 the same, -1 opposite."""
        g = np.cross(p[:, 1] - p[:, 0], p[:, 2] - p[:, 0])
        size = np.linalg.norm(g, axis=1)
        d = (g * hn[tree.query(p.mean(1))[1]]).sum(1) / np.maximum(size, 1e-15)
        return np.where(size < 1e-11, -1, d)

    def cost(p):
        return np.maximum(0, 0.7 - agree(p)).sum() if len(p) else 0.0

    def corners(tris, moved=None):
        p = np.array([[v[i] for i in t] for t in tris])
        if moved:
            for i, at in moved.items():
                p[np.array(tris) == i] = at
        return p

    def near(p):
        return hv[tree.query(p)[1]]

    for turn in range(passes):
        live = np.flatnonzero(alive)
        d = agree(v[np.array([faces[k] for k in live])])
        bad = live[d < steep]
        print('folded', int((d < 0).sum()), 'steep', len(bad), 'of', len(live), flush=True)
        done = 0
        for k in bad:
            if not alive[k]:
                continue
            best = (-0.05, None)
            t = faces[k]
            for a, b, c in (t, t[1:] + t[:1], t[2:] + t[:2]):
                shared = ring[a] & ring[b]
                if len(shared) != 2:
                    continue
                other = next(q for q in shared if q != k)
                e = next(i for i in faces[other] if i not in (a, b))
                # Swap the edge a-b for c-e.
                if e != c and not ring[c] & ring[e]:
                    new = [(a, e, c), (e, b, c)]
                    gain = cost(corners(new)) - cost(corners([t, faces[other]]))
                    if gain < best[0]:
                        best = (gain, ('swap', [k, other], new))
                # Merge a and b, if that keeps one closed skin.
                about = lambda i: {j for q in ring[i] for j in faces[q]} - {i}
                if about(a) & about(b) == {c, e} and len(ring[a] | ring[b]) > 4:
                    keep = sorted((ring[a] | ring[b]) - shared)
                    was = cost(corners([faces[q] for q in sorted(ring[a] | ring[b])]))
                    new = [tuple(a if i == b else i for i in faces[q]) for q in keep]
                    for at in (v[a], v[b], near((v[a] + v[b]) / 2)):
                        gain = cost(corners(new, {a: at})) - was
                        if gain < best[0]:
                            best = (gain, ('merge', shared, keep, new, a, b, at))
                # Move a to the middle of its neighbours.
                around = sorted(ring[a])
                old = [faces[q] for q in around]
                at = near(np.mean([v[i] for i in about(a)], 0))
                gain = cost(corners(old, {a: at})) - cost(corners(old))
                if gain < best[0]:
                    best = (gain, ('move', a, at))
            how = best[1]
            if how is None:
                continue
            done += 1
            if how[0] == 'move':
                v[how[1]] = how[2]
                continue
            if how[0] == 'merge':
                _, gone, keep, new, a, b, at = how
                for q in gone:
                    alive[q] = False
                    for i in faces[q]:
                        ring[i].discard(q)
                v[a] = at
            else:
                _, keep, new = how
            for q, n in zip(keep, new):
                for i in faces[q]:
                    ring[i].discard(q)
                faces[q] = n
                for i in n:
                    ring[i].add(q)
        if not done:
            break

    # What is left is a knot. Cut it out with its surroundings and close the hole again, best corner first.
    def rim(patch):
        """The patch's border as one loop, or nothing."""
        out = {}
        sides = {(t[i], t[(i + 1) % 3]) for t in (faces[k] for k in patch) for i in range(3)}
        for a, b in sides:
            if (b, a) not in sides:
                if a in out:
                    return None
                out[a] = b
        if not out:
            return None
        loop = [next(iter(out))]
        while out.get(loop[-1]) != loop[0]:
            if loop[-1] not in out:
                return None
            loop.append(out[loop[-1]])
            if len(loop) > len(out):
                return None
        return loop if len(loop) == len(out) else None

    def close(loop, patch):
        loop, new = list(loop), []
        # A flat map of the border, so that no corner is cut over a point that still has to be joined.
        n = hn[tree.query(v[loop])[1]].mean(0)
        n /= np.linalg.norm(n) + 1e-12
        x = np.cross(n, [1.0, 0, 0] if abs(n[0]) < 0.7 else [0, 1.0, 0])
        x /= np.linalg.norm(x)
        flat = {i: np.array([v[i] @ x, v[i] @ np.cross(n, x)]) for i in loop}
        turn = lambda a, b, c: (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])
        while len(loop) > 2:
            n = len(loop)
            ears = [(loop[i - 1], loop[i], loop[(i + 1) % n]) for i in range(n)]
            p = corners(ears)
            long = np.linalg.norm(p[:, 0] - p[:, 2], axis=1)
            score = agree(p) - 0.3 * long / long.max()
            if n > 3:
                for i, (a, b, c) in enumerate(ears):
                    A, B, C = flat[a], flat[b], flat[c]
                    if (ring[a] & ring[c]) - patch or turn(A, B, C) <= 0:
                        score[i] = -9
                    elif any(
                        min(turn(A, B, flat[q]), turn(B, C, flat[q]), turn(C, A, flat[q])) >= 0
                        for q in loop
                        if q not in (a, b, c)
                    ):
                        score[i] = -9
            i = int(score.argmax())
            if score[i] < -5:
                return None
            new.append(ears[i])
            loop.pop(i)
        return new

    knots = 0
    for k in np.flatnonzero(alive):
        if not alive[k] or agree(corners([faces[k]]))[0] >= 0.2:
            continue
        patch = {k}
        for _ in range(3):
            patch = {q for j in patch for i in faces[j] for q in ring[i]}
            loop = rim(patch)
            new = close(loop, patch) if loop else None
            if not new or agree(corners(new)).min() < 0.2:
                continue
            for q in patch:
                alive[q] = False
                for i in faces[q]:
                    ring[i].discard(q)
            for t in new:
                for i in t:
                    ring[i].add(len(faces))
                faces.append(t)
                alive.append(True)
            knots += 1
            break
    # The last ones have sound edges and only badly placed points: spread those evenly, as a net held at its border.
    for k in np.flatnonzero(alive):
        if not alive[k] or agree(corners([faces[k]]))[0] >= 0.2:
            continue
        patch = {k}
        for _ in range(4):
            patch = {q for j in patch for i in faces[j] for q in ring[i]}
            points = sorted({i for q in patch for i in faces[q]})
            inner = [i for i in points if ring[i] <= patch]
            tris = [faces[q] for q in sorted(patch)]
            before = agree(corners(tris))
            was = v[inner].copy()
            links = [sorted({j for q in ring[i] for j in faces[q]} - {i}) for i in inner]
            for _ in range(300):
                for i, l in zip(inner, links):
                    v[i] = v[l].mean(0)
            v[inner] = near(v[inner])
            after = agree(corners(tris))
            if (after < 0.2).sum() < (before < 0.2).sum() and np.maximum(0, 0.7 - after).sum() < np.maximum(0, 0.7 - before).sum():
                knots += 1
                if (after < 0.2).sum() == 0:
                    break
                continue
            v[inner] = was
    left = agree(corners([faces[k] for k in np.flatnonzero(alive)]))
    print('knots', knots, 'folded', int((left < 0).sum()), flush=True)
    f = np.array([faces[k] for k in np.flatnonzero(alive)])
    used, f = np.unique(f, return_inverse=True)
    return v[used].astype(np.float32), f.reshape(-1, 3).astype(np.int32)
