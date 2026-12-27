"""The painted relief panels under the arches of the bridge, from A45530.

  python tools/soffit.py [check.jpg]

Every panel is the same casting. A45530 shows four of them, three whole, so
they are lined up and averaged. That takes the plate's grain out and leaves
the drawing alone. Nothing is redrawn and nothing is sharpened.

Writes src/places/bridge/shops/soffitPaint.webp (colour), and src/places/bridge/shops/soffitRelief.json (the shape, near and far).
"""
import base64, json, sys
import cv2, numpy as np
from PIL import Image
from scipy.ndimage import distance_transform_edt
from scipy.spatial import Delaunay

sys.path.insert(0, 'tools/sculpture')
from bridge_casts import along, blur, crease

W, H = 640, 840
# Corners in the photograph from the upper left, clockwise. The lowest panel
# runs on behind the rail, and the highest leaves the plate.
VIEWS = [
    [[1056, 369], [1216, 345], [1284, 567.5], [1135, 588.5]],
    [[632.5, 427.5], [769, 410], [856, 616], [726, 628.5]],
    [[948.5, 671], [1085, 656], [1149, 835], [1015, 851]],
    [[716, 85], [882, 60], [957.5, 305], [812.5, 330]],
]


def panels():
    photo = cv2.imread('public/photos/full/A45530.jpg').astype(np.float32)
    seen = np.zeros(photo.shape[:2], np.float32)
    seen[100:] = 1
    frame = np.float32([[0, 0], [W, 0], [W, H], [0, H]])
    looks = []
    for quad in VIEWS:
        M = cv2.getPerspectiveTransform(np.float32(quad), frame)
        take = lambda q, how=cv2.INTER_CUBIC: cv2.warpPerspective(q, M, (W, H), flags=how)
        q, m = take(photo), take(seen, cv2.INTER_NEAREST)
        m[-14:] = m[:14] = 0
        m[:, :14] = m[:, -14:] = 0
        looks.append((q, m))
    return looks


def grey(q):
    g = blur(q.mean(2), 5)
    g = g - blur(g, 90)
    return np.clip(128 + g * 45 / (g.std() + 1e-3), 0, 255).astype(np.uint8)


def together(looks):
    flow = cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM)
    flow.setFinestScale(2)
    flow.setVariationalRefinementAlpha(40)
    y, x = np.mgrid[0:H, 0:W].astype(np.float32)
    ref = looks[0][0]
    for turn in range(4):
        total, weight, marks = 0, 0, []
        for i, (q, m) in enumerate(looks):
            if turn or i:
                f = flow.calc(grey(ref), grey(q), None)
                s = 60 if turn < 2 else 30
                w = np.maximum(blur(m, s), 0.05)
                fx, fy = (blur(f[..., k] * m, s) / w for k in (0, 1))
                q = cv2.remap(q, x + fx, y + fy, cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
                m = cv2.remap(m, x + fx, y + fy, cv2.INTER_LINEAR)
            r = np.corrcoef(grey(q)[m > 0.5], grey(ref)[m > 0.5])[0, 1]
            marks.append(round(float(r), 2))
            # Even out the light between the panels before they are joined.
            q = q * (looks[0][0].mean((0, 1)) / ((q * m[..., None]).sum((0, 1)) / m.sum()))
            w = blur(m, 6) * m * max(r, 0.01) ** 2 + 1e-4 * (i == 0)
            total, weight = total + q * w[..., None], weight + w
        ref = total / weight[..., None]
        print('agreement', marks)
    return ref


def clean(q):
    """Take the last grain off flat paint. Edges stay where the plate has them."""
    q = np.dstack([along(q[..., k], 31) for k in range(3)])
    # The panels' own edges are cut by the rails, so carry the paint out to them.
    rim = np.ones((H, W), np.uint8)
    rim[18:-18, 18:-18] = 0
    # Bright specks are dust on the plate.
    light = q.mean(2)
    dust = (light - cv2.medianBlur(np.clip(light, 0, 255).astype(np.uint8), 21) > 22).astype(np.uint8)
    rim |= cv2.dilate(dust, np.ones((7, 7), np.uint8))
    q = np.clip(q * 1.6, 0, 255).astype(np.uint8)
    q = cv2.inpaint(q, rim, 6, cv2.INPAINT_TELEA)
    lab = cv2.cvtColor(q, cv2.COLOR_BGR2LAB)
    lab[..., 0] = cv2.fastNlMeansDenoising(lab[..., 0], None, 7, 7, 31)
    for k in (1, 2):
        lab[..., k] = cv2.fastNlMeansDenoising(cv2.GaussianBlur(lab[..., k], (0, 0), 4), None, 5, 9, 41)
    return cv2.cvtColor(lab, cv2.COLOR_LAB2BGR).astype(np.float32)


def pigment(q):
    """The panel hangs in brown shade. Set its greys by the painted concrete of
    the ribs beside it, which reads (111, 107, 102) there, and lift the whole."""
    linear = (q / 255 / 1.6) ** 2.2
    rib = (np.float32([102, 107, 111]) / 255) ** 2.2
    haze = (28 / 255) ** 2.2  # what the lens spreads over the darkest corners
    level = np.maximum(linear - haze, 0) / (rib - haze) * LEVEL
    return np.clip(level, 0, 1) ** (1 / 2.2) * 255


LEVEL = 0.36  # the ribs' own reflectance, as painted in the scene


MM = 892 / W


def layer(where, deep, wall, speck=120):
    """One coat of the casting. It rises steeply at its outline and swells."""
    fine = cv2.resize(where.astype(np.float32), None, fx=2, fy=2, interpolation=cv2.INTER_CUBIC)
    count, label, stats, _ = cv2.connectedComponentsWithStats((fine > 0).astype(np.uint8))
    large = stats[:, cv2.CC_STAT_AREA] > speck * (2 / MM) ** 2
    large[0] = False
    solid = large[label]
    # Small holes inside a form are specks of the plate, not openings.
    count, label, stats, _ = cv2.connectedComponentsWithStats((~solid).astype(np.uint8))
    small = stats[:, cv2.CC_STAT_AREA] < speck * (2 / MM) ** 2
    small[0] = False
    solid |= small[label]
    solid = np.pad(solid, 60, mode='edge')
    d = distance_transform_edt(solid) * MM / 2
    d = cv2.GaussianBlur(d.astype(np.float32), (0, 0), 1.6)[60:-60, 60:-60]
    lift = deep * (0.5 * (1 - np.exp(-d / 2)) + 0.5 * (1 - np.exp(-d / wall)))
    return cv2.resize(lift.astype(np.float32), (W, H), interpolation=cv2.INTER_AREA)


def relief(q):
    """Height in mm above the ground of the casting.

    A47154 shows the panel from the side: the ground is deep, leaves lie on it,
    and flowers and the pale branch stand over the leaves. The three coats of
    paint tell them apart. How far each stands out is inferred from that view."""
    lab = cv2.cvtColor(np.clip(q, 0, 255).astype(np.uint8), cv2.COLOR_BGR2LAB)
    lab = cv2.bilateralFilter(lab, 15, 14, 9).astype(np.float32)
    light = lab[..., 0]
    leaves = layer(blur(light, 1.5) - 88, 17, 16)
    # Ochre and pale grey are the lightest of the paints.
    flowers = layer(blur(light, 1.5) - 136, 17, 16)
    # The folds the plate shows inside each form.
    fold = np.clip(blur(light, 2) - blur(light, 16), -14, 14) * 0.16 * np.clip(leaves / 8, 0, 1)
    fine = np.clip(blur(light, 1) - blur(light, 4), -6, 6) * 0.1
    return np.maximum(blur(leaves + flowers + fold + fine, 0.8), 0)


def sample(h, p):
    return h[np.clip(p[:, 1], 0, H - 1), np.clip(p[:, 0], 0, W - 1)]


def mesh(h, most, close):
    """Triangles that stay within `close` mm of the height, and no more than
    `most` points. Points go where the surface is furthest from them."""
    p = np.array([[x, y] for x in np.linspace(0, W - 1, 9).astype(int) for y in np.linspace(0, H - 1, 11).astype(int)])
    yy, xx = np.mgrid[0:H, 0:W]
    grid = np.c_[xx.ravel(), yy.ravel()]
    while True:
        tri = Delaunay(p)
        at = tri.find_simplex(grid)
        t = tri.transform[np.maximum(at, 0)]
        b = np.einsum('nij,nj->ni', t[:, :2], grid - t[:, 2])
        b = np.c_[b, 1 - b.sum(1)]
        gap = np.abs((sample(h, p)[tri.simplices[at]] * b).sum(1) - h.ravel())
        gap[at < 0] = 0
        order = np.lexsort((-gap, at))
        first = order[np.r_[True, np.diff(at[order]) > 0]]
        first = first[gap[first] > close]
        room = most - len(p)
        if not len(first) or room <= 0:
            return p, tri.simplices, float(np.sqrt((gap**2).mean()))
        first = first[np.argsort(-gap[first])][: max(1, min(room, len(first) // 2 + 1))]
        p = np.unique(np.r_[p, grid[first]], axis=0)


def pack(name, h, normal, most, close):
    p, t, off = mesh(h, most, close)
    a, b, c = (p[t[:, k]] for k in range(3))
    turned = (b[:, 0] - a[:, 0]) * (c[:, 1] - a[:, 1]) - (b[:, 1] - a[:, 1]) * (c[:, 0] - a[:, 0]) < 0
    t[turned] = t[turned][:, ::-1]
    n = np.round(normal[p[:, 1], p[:, 0], :2] * 100).astype(int)
    print(name, len(p), 'points', len(t), 'triangles', round(off, 2), 'mm off')
    code = lambda v, kind: base64.b64encode(np.asarray(v).astype(kind).tobytes()).decode()
    rows = np.c_[p, np.round(sample(h, p) * 100)]
    return {'points': code(rows, '<u2'), 'turn': code(n, 'i1'), 'faces': code(t, '<u2')}


if __name__ == '__main__':
    looks = panels()
    paint = pigment(clean(together(looks)))
    h = relief(paint)
    # Its own hollows still lose light that the fair's lights are too coarse for.
    out = paint * (0.5 + 0.5 * crease(h, MM)[..., None])
    out = np.clip(out, 0, 255).astype(np.uint8)
    Image.fromarray(out[..., ::-1]).save('src/places/bridge/shops/soffitPaint.webp', quality=93, method=6)
    gy, gx = np.gradient(blur(h, 1))
    normal = np.dstack([-gx / MM, -gy / MM, np.ones_like(h)])
    normal /= np.linalg.norm(normal, axis=2, keepdims=True)
    shapes = {
        'size': [W, H],
        'near': pack('near', h, normal, 5200, 0.7),
        'far': pack('far', blur(h, 3), normal, 700, 1.5),
    }
    json.dump(shapes, open('src/places/bridge/shops/soffitRelief.json', 'w'))
    if len(sys.argv) > 1:
        cv2.imwrite(sys.argv[1], np.hstack([np.clip(looks[0][0] * 1.5, 0, 255).astype(np.uint8), out, cv2.cvtColor(np.clip(h * 7, 0, 255).astype(np.uint8), cv2.COLOR_GRAY2BGR)]))
