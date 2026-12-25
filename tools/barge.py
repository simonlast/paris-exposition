"""Copy the painted flowers of Paul Poiret's barge Délices from A73765X.

The plate is laid flat with its fitted camera and twelve corners of the window
frames. Film grain is taken out and nothing is sharpened. The painting repeats
every three windows, 5.4 m (6 m in the early fit used here), so one repeat covers the whole side.

A couple on the quay hides part of one bay, and the edge of the quay hides the
feet of the flowers. Those parts are filled from the same flowers elsewhere on
the boat, and no flower is drawn.

python3 tools/barge.py    write public/paintings/delices.webp and delices-lace.webp

Needs scipy and bm3d.
"""
import cv2
import numpy as np
from scipy.ndimage import distance_transform_edt
from scipy.optimize import least_squares

from paintings import guided, linear, root, screen, soft
from restore import quiet

plate = root / 'public/photos/full/A73765X.jpg'
rad = np.pi / 180
# An early fit of the camera: x, eye, z, yaw, pitch, roll, field of view, shift.
# lay_flat() takes up what it lacks. The camera in use is mayQuay in src/archive/surveys/survey.ts.
camera = -134.421926, -2.361486, 80.779505, 24.8221758, 0.5198351, 0.4749385, 33.010564, -0.0492752
# Outer corners of the frames: middle of the window along the boat, side, and
# whether it is the top or the shoulder below it. Then its place on the plate.
corners = [
    (-2, 1, 't', 240, 1586.7), (-2, 1, 's', 260, 1604), (0, -1, 's', 384.3, 1593), (0, -1, 't', 405, 1577),
    (2, -1, 's', 710, 1567.7), (2, -1, 't', 725, 1551.7), (2, 1, 't', 891.7, 1533), (2, 1, 's', 907.7, 1550),
    (4, -1, 's', 1009, 1539), (4, -1, 't', 1025, 1520.7), (4, 1, 't', 1172.7, 1508.7), (4, 1, 's', 1187.7, 1524),
]
# Upright frame edges where the quay cuts them. Only their run is known.
legs = [(-1.35, 257.7, 1741.7), (-0.65, 382, 1726.7), (1.35, 708, 1689), (2.65, 905, 1666.7),
        (3.35, 1006.7, 1633), (4.65, 1185, 1635)]
fine = 320  # pixels per metre
left, right, foot, top = -3.4, 5, 0.58, 2.44
high, wide = 595, 2688
start, length = 400, 1920  # one repeat, from x = -2.15 m
moulding = 38  # rows under the dark moulding below the rail


def seen_at(x, y, z):
    """Where a point of the boat falls on the plate, by the fitted camera."""
    x, y, z = np.float64(x) - 6.97, np.float64(y) - 8, z - 1.36
    c, s = np.cos(5.71 * rad), np.sin(5.71 * rad)
    q = np.c_[-121 + x * c + z * s, y, 63.2 - x * s + z * c]
    px, py, pz, yaw, pitch, roll, fov, shift = camera
    (cy, sy), (cp, sp), (cr, sr) = ((np.cos(a * rad), np.sin(a * rad)) for a in (-yaw, pitch, roll))
    turn = (np.array([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]]) @ np.array([[1, 0, 0], [0, cp, -sp], [0, sp, cp]])
            @ np.array([[cr, -sr, 0], [sr, cr, 0], [0, 0, 1]]))
    q = (q - np.array([px, py, pz])) @ turn
    f, d = 1 / np.tan(fov * rad / 2), -q[:, 2]
    return np.c_[f * q[:, 0] / d + 2560 / 1899, 1 - f * q[:, 1] / d + 2 * shift] / 2 * 1899


def lay_flat():
    """Homography from the plate to the painted side. In May the boat lay about
    4 m from the berth in the scene, so its place on the plate is solved."""
    x = [c + s * (0.54 if k == 't' else 0.65) for c, s, k, _, _ in corners]
    y = [1.985 if k == 't' else 1.88 for _, _, k, _, _ in corners]
    marks = np.float64([c[3:] for c in corners])

    def move(t, *at):
        q = seen_at(*at)
        return np.c_[q[:, 0] * (1 + t[0]) + t[1] * q[:, 1] + t[2] * 100, q[:, 0] * t[3] + q[:, 1] * (1 + t[4]) + t[5] * 100]

    def miss(t):
        out = [(move(t, x, y, 2.553) - marks).ravel()]
        for u, a, b in legs:
            (x1, y1), (x2, y2) = move(t, [u, u], [1.8, 0.8], 2.553)
            out.append([x1 + (x2 - x1) * (b - y1) / (y2 - y1) - a])
        return np.concatenate([*out, 30 * t[[0, 4]]])

    fit = least_squares(miss, np.zeros(6))
    print('corners within', round(float(np.abs(fit.fun[:24]).max()), 1), 'pixels of the plate')
    u, v = np.float64([left, right, right, left]), np.float64([foot, foot, top, top])
    return cv2.findHomography(move(fit.x, u, v, 2.48), np.c_[(u - left) * fine, (top - v) * fine])[0]


def clean(a):
    """Lab picture without its film grain. A fifth of the grain stays."""
    lab = cv2.cvtColor(np.float32(a) / 255, cv2.COLOR_BGR2LAB)
    light = quiet(lab[..., 0] / 100, 0.7, lab[..., 0], 4, 48) * 100
    less = cv2.resize(lab, None, fx=0.5, fy=0.5, interpolation=cv2.INTER_AREA)
    hue = [quiet(less[..., i] / 100, 1.4, less[..., 0], 2, 32) * 100 for i in (1, 2)]
    hue = [guided(light / 100, cv2.resize(h, light.shape[::-1], interpolation=cv2.INTER_CUBIC), 4, 2e-4) for h in hue]
    return np.float32(np.dstack([0.8 * light + 0.2 * soft(lab[..., 0], 0.7), *hue]))


class Wall:
    """The flat picture, with patches moved from one flower to another."""

    def __init__(self, a):
        self.a = a

    def put(self, where, x, y, edge):
        m = soft(np.float32(where), edge)[..., None]
        there = cv2.remap(self.a, np.float32(x), np.float32(y), cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
        self.a = self.a * (1 - m) + there * m


def complete(a):
    wall = Wall(a)
    y, x = np.mgrid[0:high, 0:wide].astype(np.float32)

    def shape(*points):
        m = np.zeros((high, wide), np.uint8)
        cv2.fillPoly(m, [np.int32(points)], 1)
        return m

    frames = np.zeros((high, wide), bool)
    for a, b in ((0, 669), (893, 1310), (1527, 1950), (2175, 2606)):
        frames |= (x > a - 5) & (x < b + 5) & (y > 177)
        frames |= (x > a + 26) & (x < b - 30) & (y > 142)
    low = y > 411  # below the edge of the quay
    # Flowers between the windows, mirrored about their own middles.
    wall.put((x > 640) & (x < 920) & low, x, 704 - y, 7)
    # The daisy keeps its own lower half, over a lilac from the next window.
    under = (x > 1920) & (x < 2200) & (y > 366) & ((x > 2128) | low)
    whole = cv2.remap(wall.a, x, 750 - y, cv2.INTER_LINEAR)
    wall.put(under, np.maximum(x - 1300, 674), np.maximum(y - 363, 48), 3)
    daisy = np.hypot((x - 2060) / 1.7, y - 375) < 60
    daisy &= (whole[..., 0] > 58) | (np.hypot((x - 2062) / 1.5, y - 375) < 26)
    wall.put(under & daisy, x, 750 - y, 1)
    # Behind the couple: the disc of the next repeat, then the lilac beside it.
    wall.put(shape((1190, 30), (1400, 30), (1408, 142), (1190, 142)), 597 - np.abs(x - 1294), y, 4)
    petals = shape((1290, 141), (1412, 141), (1450, 190), (1476, 245), (1476, 325), (1290, 325))
    wall.put(petals, x - 612, np.clip(y - 112, 48, 196), 3)
    # The low disc there shows only its right shoulder. It is the disc one
    # window along, 13% larger, turned where a frame stands before that one.
    before = wall.a
    disc = ((x - 1475) ** 2 + (y - 478) ** 2 < 166**2) & (x > 1290) & (x < 1545)
    dx, dy = (x - 1475) / 1.13, (y - 478) / 1.13
    away = np.hypot(dx, dy)
    dx = np.where(dx < -78, -dx, dx)
    dy = np.where(dx > 118, -np.sqrt(np.maximum(away**2 - 118**2, 0)), np.where(dy > 60, -dy, dy))
    wall.put(disc, np.minimum(dx, 118) + 762, dy + 352, 1.2)
    seen = soft(np.float32((x > 1424) & (x < 1525) & (y > 318) & (y < 404)), 6)[..., None]
    wall.a = wall.a * (1 - seen) + before * seen
    wall.put((x > 1290) & (x < 1545) & low & ~disc, x - 612, np.clip(y - 385, 48, 196), 2)
    # Paint runs on under the frames, so no pale edge shows beside them.
    i = distance_transform_edt(frames, return_distances=False, return_indices=True)
    a = np.float32(wall.a[i[0], i[1]])
    return np.where(frames[..., None], soft(a, 2.5), a)


def lace(lab):
    """The curtain of the second window: 81 x 73 cm of it, laid flat. The scene
    repeats it in the mirror, so no seam shows."""
    seen = np.float32([[743, 1562.4], [864, 1554.4], [864, 1668], [743, 1683]])
    size = 243, 219
    at = cv2.getPerspectiveTransform(seen - np.float32([80, 1380]), np.float32([[0, 0], [size[0], 0], size, [0, size[1]]]))
    flat = cv2.warpPerspective(lab, at, size, flags=cv2.INTER_CUBIC)
    # Even out the shade of the window's head, and match the pale frame beside it.
    light = flat[..., 0]
    light = light - soft(light, 45) + light.mean()
    frame = np.percentile(lab[200:280, 809:822, 0], 60)
    print('lace', round(float(light.mean()), 1), 'beside the frame', round(float(frame), 1))
    show = linear(cv2.cvtColor(np.float32(np.dstack([light, flat[..., 1:] * 0.4])), cv2.COLOR_LAB2RGB).clip(0, 1))
    show *= 0.86 / linear(cv2.cvtColor(np.float32([[[frame, 0, 0]]]), cv2.COLOR_LAB2RGB)).mean()
    path = root / 'public/paintings/delices-lace.webp'
    out = np.uint8(np.clip(screen(np.float32(show)), 0, 1) * 255 + 0.5)[..., ::-1]
    cv2.imwrite(str(path), out, [cv2.IMWRITE_WEBP_QUALITY, 92])


if __name__ == '__main__':
    lab = clean(cv2.imread(str(plate))[1380:1780, 80:1330])
    lace(lab)
    place = lay_flat() @ np.float64([[1, 0, 80], [0, 1, 1380], [0, 0, 1]])
    flat = cv2.warpPerspective(lab, place, (wide, high), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
    light = lambda a: linear(np.clip(cv2.cvtColor(np.float32(a), cv2.COLOR_LAB2RGB), 0, 1))
    # The frames are the same pale paint as in the scene, and the middle of a
    # disc is black. They fix the haze and the colour of the daylight.
    pale = np.percentile(light(flat)[152:166, 1580:1900].reshape(-1, 3), 85, axis=0)
    black = np.median(light(flat)[340:365, 755:770].reshape(-1, 3), axis=0) * 0.7
    out = (light(complete(flat)) - black) / (pale - black) * np.float32([0.87, 0.82, 0.73])
    out = np.clip(out, 0.006, 1) ** 0.9
    # The rail throws a band of shade on the top of the picture.
    out = out * (1 + 0.55 * np.exp(-np.maximum(np.arange(high) - moulding, 0) / 30))[:, None, None]
    # The side sits in the shade of the rail, which the plate already holds. This
    # keeps the paint as bright beside the frames as it is on the plate.
    out = 1.45 * out / (1 + 0.45 * out**2)
    grey = out.mean(2, keepdims=True)
    out = np.clip(grey + (out - grey) * 1.15, 0.005, 1)[moulding:, start : start + length]
    path = root / 'public/paintings/delices.webp'
    cv2.imwrite(str(path), np.uint8(np.clip(screen(np.float32(out)), 0, 1) * 255 + 0.5)[..., ::-1], [cv2.IMWRITE_WEBP_QUALITY, 90])
    print(path.relative_to(root), out.shape, path.stat().st_size // 1000, 'KB')
