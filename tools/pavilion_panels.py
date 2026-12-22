"""Cast and carved panels of two pavilions, lifted from A47961S, A47092S and A47970.

gallery_marble.py packs what panels() returns. Every face of the octagon had
the same cast frieze, so two faces in open shade give its two sides, and the
part under the gilt hoods comes from a third. The badges are photographed too. Goldscheider's porch
gives the right half of its carved doorway. The left half, out of sight, mirrors it.
"""
import cv2
import numpy as np

# Width, height, then x, z, eye, yaw, pitch, roll, field and shift about the
# centre of the pavilion, one corner toward the lens. See tools/plate_fit.py.
cameras = {
    'A47961S': (1520, 2048, -.4971, 16.9841, 1.6127, 1.8244, .4715, .7773, 40.9726, .2223),
    'A47092S': (1520, 2048, -2.4406, 17.7598, 1.5675, 6.994, -.1925, .4348, 41.6042, .2274),
    # About the middle of Goldscheider's glass front.
    'A47970': (2000, 1484, 9.5321, 19.4946, 1.5704, -23.3202, -.0279, -.4024, 30.62, .2289),
}
left, right, foot, head = -1.39, 1.39, 2.62, 4.98


def face(plate, name, side, u0, u1, y0, y1, scale, apothem=3.39):
    """Square up part of the face left (-1) or right (1) of the near corner."""
    q = np.radians(22.5 * side)
    return square(plate, name, np.sin(q) * apothem, np.cos(q) * apothem, np.cos(q), -np.sin(q), u0, u1, y0, y1, scale)


def square(plate, name, ox, oz, ex, ez, u0, u1, y0, y1, scale):
    """Square up part of an upright plane through (ox, oz) along (ex, ez)."""
    w, h, x, z, eye, yaw, pitch, roll, fov, shift = cameras[name]
    a, b, c = np.radians([-yaw, pitch, roll])
    ry = np.array([[np.cos(a), 0, np.sin(a)], [0, 1, 0], [-np.sin(a), 0, np.cos(a)]])
    rx = np.array([[1, 0, 0], [0, np.cos(b), -np.sin(b)], [0, np.sin(b), np.cos(b)]])
    rz = np.array([[np.cos(c), -np.sin(c), 0], [np.sin(c), np.cos(c), 0], [0, 0, 1]])
    turn, f = (ry @ rx @ rz).T, h / 2 / np.tan(np.radians(fov) / 2)
    W, H = round((u1 - u0) * scale), round((y1 - y0) * scale)
    source = []
    for u, y in ((u0, y1), (u1, y1), (u1, y0), (u0, y0)):
        d = turn @ (np.array([ox + ex * u, y, oz + ez * u]) - [x, eye, z])
        source.append((f * d[0] / -d[2] + w / 2, h / 2 + shift * h - f * d[1] / -d[2]))
    M = cv2.getPerspectiveTransform(np.float32(source), np.float32([[0, 0], [W, 0], [W, H], [0, H]]))
    return cv2.warpPerspective(plate, M, (W, H), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)


def panels(load, clean, linear, scale=240):
    plate = {n: clean(linear(load(n)), 5) for n in cameras}
    k = .5 ** .5
    shape = (left, right, foot, head, scale)

    def drawing(name, side):
        """The relief alone: broad light, shadow and tint are divided out."""
        p = np.log(face(plate[name], name, side, *shape).mean(2).clip(0) + .01)
        p -= cv2.GaussianBlur(p, (0, 0), .085 * scale)
        spread = np.sqrt(cv2.GaussianBlur(p * p, (0, 0), .25 * scale)) + .02
        return p / spread

    a, b, c = drawing('A47092S', 1), drawing('A47961S', -1), drawing('A47092S', -1)
    H, W = a.shape
    y, x = np.mgrid[:H, :W]
    x, y = x / scale + left, head - y / scale
    # Outer edges of the hoods in the two shaded views, feathered.
    ramp = lambda d: np.clip(.5 + d / .06, 0, 1)
    A = ramp((-.17 - .455 * (head - y)) - x)
    B = ramp(x - (.10 + .545 * (head - y)))
    mix = a * A + b * B * (1 - A) + c * .8 * (1 - A) * (1 - B)
    t = np.clip(.5 + mix * .27, 0, 1)[..., None]
    out = {'silver': np.float32([.20, .205, .215]) * (1 - t) + np.float32([.80, .795, .77]) * t}
    for key, name, side in (('badgeSD', 'A47092S', -1), ('badge1925', 'A47961S', -1)):
        p = face(plate[name], name, side, -.24, .24, 3.74, 4.6, 360)
        lo, hi = np.percentile(p.reshape(-1, 3), (2, 97), 0)
        t = np.clip((p - lo) / (hi - lo), 0, 1).mean(2, keepdims=True)
        out[key] = np.float32([.035, .03, .025]) * (1 - t) + np.float32([.62, .47, .24]) * t
    p = square(plate['A47970'], 'A47970', 3.082, -1.148, k, -k, 2.3, 3.65, .12, 3, 200).mean(2).clip(0) + .01
    p = np.log(p)
    p -= cv2.GaussianBlur(p, (0, 0), 24)
    lo, hi = np.percentile(p[:, 180:], (3, 97))
    t = np.clip((p - lo) / (hi - lo), 0, 1)[..., None]
    out['porch'] = np.float32([.36, .335, .29]) * (1 - t) + np.float32([.78, .755, .70]) * t
    return {k: v.astype('f4') for k, v in out.items()}
