"""The painted relief panels under the arches of the bridge, from A45530.

  python tools/soffit.py [check.jpg]

Every panel is the same casting. A45530 shows four of them, three whole, so
they are lined up and averaged. That takes the plate's grain out and leaves
the drawing alone. Nothing is redrawn and nothing is sharpened.

Writes src/soffitPaint.webp (colour), and src/soffitRelief.webp (normals).
"""
import sys
import cv2, numpy as np
from PIL import Image

sys.path.insert(0, 'tools/sculpture')
from bridge_casts import along, blur, chisel, crease, daylight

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


def relief(q):
    """The casting's ground is dark and lies back. The flowers swell from it."""
    light = q.mean(2)
    mm = 892 / W
    ground = np.percentile(light, 6)
    dark = (ground * 1.2 - blur(light, 5)) / 60
    h = chisel(dark, 0, mm, 16, 9, 250, 5) + 0.05 * (blur(light, 5) - blur(light, 60)) + 0.03 * (light - blur(light, 5))
    gy, gx = np.gradient(blur(h, 1))
    n = np.dstack([-gx / mm, gy / mm, np.ones_like(h)])
    return n / np.linalg.norm(n, axis=2, keepdims=True), crease(h, mm) * daylight(h * 1.3, mm)


if __name__ == '__main__':
    looks = panels()
    paint = pigment(clean(together(looks)))
    normal, shade = relief(paint)
    out = paint * (0.2 + 0.8 * shade[..., None])
    out = np.clip(out, 0, 255).astype(np.uint8)
    Image.fromarray(out[..., ::-1]).save('src/soffitPaint.webp', quality=93, method=6)
    bump = np.round((normal * 0.5 + 0.5) * 255).astype(np.uint8)
    Image.fromarray(bump).save('src/soffitRelief.webp', quality=93, method=6)
    if len(sys.argv) > 1:
        cv2.imwrite(sys.argv[1], np.hstack([np.clip(looks[0][0] * 1.5, 0, 255).astype(np.uint8), out, bump[..., ::-1]]))
