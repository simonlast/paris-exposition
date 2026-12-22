"""joints.py : one point of a statue seen in several solved photographs, found in space.

C holds each camera as in src/*Survey.ts, J the same joint picked in each plate. Rays are crossed, and one height per
camera and one sideways slip are solved with them. Written for the triton by the Swedish basin; put in your own C and J.
views.npz keeps the result for drawing the model from the same cameras."""

import numpy as np, cv2

r = np.pi / 180
C = {
    "F": (174.311, 1.4472, -102.0121, -66.2342, -0.7516, 0.2424, 32.7785, 0.133, "A45691.jpg"),
    "S": (160.9671, 1.4892, -130.0127, -163.6234, 0.1679, -0.3509, 32.7037, 0.1541, "A46147S.jpg"),
    "G": (178.4402, 1.2676, -115.9683, -106.5262, 0.3387, -0.236, 34.9052, 0.0153, "A45526.jpg"),
}
Y0 = 1.72


def basis(c):
    yaw, pit, roll = [a * r for a in c[3:6]]
    f = np.array([np.sin(yaw) * np.cos(pit), np.sin(pit), -np.cos(yaw) * np.cos(pit)])
    R = np.array([np.cos(yaw), 0, np.sin(yaw)])
    U = np.cross(R, f)
    return f, R * np.cos(roll) + U * np.sin(roll), U * np.cos(roll) - R * np.sin(roll)


def proj(k, P, W=2000, H=1484, base=0.0):
    c = C[k]
    f, R, U = basis(c)
    q = np.asarray(P, float) - [c[0], c[1] + base, c[2]]
    w = q @ f
    t = np.tan(c[6] * r / 2)
    X = (q @ R) / w / t / (W / H)
    Y = (q @ U) / w / t - 2 * c[7]
    return np.stack([(X + 1) * W / 2, (1 - Y) * H / 2], -1)


def ray(k, x, y, W=2000, H=1484):
    c = C[k]
    f, R, U = basis(c)
    t = np.tan(c[6] * r / 2)
    X = 2 * x / W - 1
    Y = 1 - 2 * y / H
    d = f + R * X * t * W / H + U * (Y + 2 * c[7]) * t
    return np.array(c[:3]), d / np.linalg.norm(d)


def tri(obs):
    A = np.zeros((3, 3))
    b = np.zeros(3)
    for k, x, y in obs:
        o, d = ray(k, x, y)
        M = np.eye(3) - np.outer(d, d)
        A += M
        b += M @ o
    p = np.linalg.solve(A, b)
    return p, [(k, (proj(k, [p])[0] - [x, y]).round(1)) for k, x, y in obs]


from scipy.optimize import least_squares

px = {
    "F": lambda u, v: (1600 + u / 7, 890 + v / 7),
    "S": lambda u, v: (860 + u / 5, 890 + v / 5),
    "G": lambda u, v: (1640 + u / 8, 705 + v / 8),
}
J = dict(
    block=dict(F=(600, 1110), S=(520, 1255), G=(540, 1140)),
    Lelbow=dict(F=(840, 520), S=(425, 655), G=(835, 520)),
    Lhand=dict(F=(950, 310), S=(265, 390), G=(800, 255)),
    Lshelltip=dict(F=(895, 205), S=(330, 275), G=(805, 170)),
    Relbow=dict(F=(262, 415), S=(622, 505), G=(300, 425)),
    Rhand=dict(F=(345, 175), G=(290, 165), S=(455, 235)),
    shellend=dict(F=(500, 92), S=(390, 190), G=(355, 65)),
    head=dict(F=(520, 190), S=(545, 265), G=(525, 165)),
    neck=dict(F=(590, 330), S=(500, 435), G=(550, 320)),
    Lsh=dict(F=(690, 400), G=(690, 390), S=(485, 530)),
    Rsh=dict(F=(480, 390), G=(450, 370)),
    waist=dict(F=(515, 600), G=(570, 620), S=(590, 745)),
    R0=dict(F=(430, 960), G=(330, 1000)),
    R1=dict(F=(610, 930), G=(350, 900), S=(180, 1050)),
    R2=dict(F=(700, 770), G=(380, 790), S=(115, 860)),
    R3=dict(F=(700, 680), G=(470, 690)),
    Rtip=dict(F=(690, 540), G=(425, 535), S=(190, 625)),
    L1=dict(F=(800, 960), G=(640, 970), S=(300, 1080)),
    L2=dict(F=(840, 800), G=(610, 830), S=(290, 930)),
    L3=dict(F=(940, 690), G=(700, 690), S=(230, 800)),
    L4=dict(F=(1060, 620), G=(860, 590), S=(185, 690)),
    Lfin=dict(F=(1070, 750), G=(850, 740), S=(190, 900)),
)
K = "FSG"
DX = [0, 0, 0]


def solve(b):
    P = {}
    for n, o in J.items():
        A = np.zeros((3, 3))
        c = np.zeros(3)
        for k, (u, v) in o.items():
            U, W_ = px[k](u, v)
            q, d = ray(k, U - DX[K.index(k)], W_)
            q = q + [0, b[K.index(k)], 0]
            M = np.eye(3) - np.outer(d, d)
            A += M
            c += M @ q
        P[n] = np.linalg.solve(A, c)
    return P


def err(b):
    DX[:] = [0, 0, b[3]]
    b = b[:3]
    P = solve(b)
    r = []
    for n, o in J.items():
        for k, (u, v) in o.items():
            a = np.array(proj(k, [P[n]], base=b[K.index(k)])[0]) + [DX[K.index(k)], 0] - px[k](u, v)
            r += list(a)
    return np.array(r + [P["block"][1] * 100])


def local(P, face):
    a = np.radians(face)
    f = np.array([np.sin(a), 0, np.cos(a)])
    l = np.cross([0, 1, 0], f)
    o = P["block"]
    return {n: np.array([(p - o) @ l, (p - o)[1], (p - o) @ f]) for n, p in P.items()}


if __name__ == "__main__":
    s = least_squares(err, [0, 0, 0, 0], loss="soft_l1", f_scale=3)
    b = s.x
    err(b)
    print("dx", DX)
    b = b[:3]
    np.savez("views.npz", b=b, dx=DX, o=solve(b)["block"])
    print("bases", b.round(3))
    P = solve(b)
    print("block", P["block"])
    d = P["Lsh"] - P["Rsh"]
    face = np.degrees(np.arctan2(-d[2], d[0]))  # left = (cos, 0, -sin)
    print("shoulders say facing", face)
    L = local(P, 85)
    for n, o in J.items():
        e = [(k, (proj(k, [P[n]], base=b[K.index(k)])[0] + [DX[K.index(k)], 0] - px[k](u, v)).round(1).tolist()) for k, (u, v) in o.items()]
        print(f"{n:10}", L[n].round(3), e)
