"""Surfaces of the architects' club, read from A45586 and A45609.

    python3 tools/club.py surfaces PLATES OUT   palms and the two mosaics
    python3 tools/club.py window PLATES OUT     Gruber's window, from A47655S and A47656S
    python3 tools/club.py walks - public/city   the walks of plan VI, cut out of the lawns of
                                                ground.webp. Run after tools/parisCity.py.

PLATES holds the museum's 2000 px scans. The palms are drawn again from the lines of one
column in A45586. The mosaics are laid afresh stone by stone, with the sizes, gaps and shares of
colour counted on the plates, since a niche is lit too unevenly to be copied as it is."""

import sys
from pathlib import Path

import cv2
import numpy as np

rng = np.random.default_rng(1925)
PALMS, FOUNTAIN, NICHE = 0.85, 1.1, 1.0


def noise(h, w, cells):
    small = rng.random((cells, max(1, cells * w // h))).astype("f4")
    tiled = np.tile(small, (3, 3))
    big = cv2.resize(tiled, (3 * w, 3 * h), interpolation=cv2.INTER_CUBIC)
    return big[h : 2 * h, w : 2 * w]


def palms(out):
    """One repeat is 2.6 by 1.44 m: two groups of three columns of two palms, the middle column of
    a group half a step higher. Places, lengths and angles were read from A45586 laid flat on the
    wall. Every palm was cut by hand into the wet coat, so no two are alike."""
    w, h = 2048, 1134
    per = w / 2.6
    depth = np.zeros((h, w), "f4")
    yy, xx = np.mgrid[0:h, 0:w].astype("f4") / per
    y, x = (axis + (noise(h, w, 9) - 0.5) * 0.01 for axis in (yy, xx))
    for col, (at, low) in enumerate((g + c, k) for g in (0, 1.3) for c, k in ((0.26, 1), (0.65, 0), (1.02, 1))):
        for row in range(2):
            cx = at + rng.uniform(-0.015, 0.015)
            top = 0.29 + 0.37 * low + 0.72 * row + rng.uniform(-0.03, 0.03)
            size = rng.uniform(0.95, 1.04)
            # The light grazes the wall, so only the right leaf shows its upright.
            for side, upright in ((1, 1.0), (-1, 0.12)):
                near, far = 4.5 + rng.uniform(-0.8, 0.8), (28 if side > 0 else 24) + rng.uniform(-2, 2)
                upright = np.clip(upright * rng.uniform(0.6, 1.3), 0, 1)
                deep, less = rng.uniform(0.8, 1.15, 2)
                for sx in (-2.6, 0, 2.6):
                    for sy in (-1.44, 0, 1.44):
                        dx, dy = side * (x - cx - sx), (top + sy + 0.72) - y
                        r, a = np.hypot(dx, dy) / size, np.degrees(np.arctan2(dx, dy))
                        turn = np.clip((a - near) / (far - near), 0, 1)
                        reach = 0.725 - 0.155 * turn**1.25

                        # Sharp at the arc, then sloping out within a hand's breadth.
                        def gouge(edge, breadth):
                            return np.clip((edge - r) / 0.004, 0, 1) * np.exp(-np.maximum(edge - r, 0) / breadth)

                        inside = np.clip((a - near) / 0.45, 0, 1) * np.clip((far - a) / 1.5, 0, 1)
                        arc = inside * gouge(reach, 0.075) * (0.6 + 0.4 * (1 - turn))
                        stem = inside * np.clip((reach - r) / 0.004, 0, 1) * np.exp(-np.maximum(a - near, 0) / 5) * np.clip((r - 0.06) / 0.35, 0, 1) * upright
                        t = np.clip((a - near - 0.6) / 13, 0, 1)
                        second = np.clip((a - near - 0.6) / 0.5, 0, 1) * np.clip((near + 15 - a) / 1.5, 0, 1) * gouge(0.56 - 0.045 * t, 0.05)
                        depth = np.maximum(depth, 0.036 * deep * np.maximum(arc, stem))
                        depth = np.maximum(depth, 0.032 * less * second)
    # A fine thrown coat: even grains of 3 to 5 mm over the whole wall, no clouds and no float marks.
    rough = noise(h, w, 260) * 0.6 + noise(h, w, 460) * 0.45 + noise(h, w, 120) * 0.15
    z = -cv2.GaussianBlur(depth, (0, 0), 3.2) + 0.0026 * rough
    # Lit from the round opening above. A step throws a soft shade on what lies under it.
    gy = (np.roll(z, -2, 0) - np.roll(z, 2, 0)) * per / 4
    gx = (np.roll(z, -2, 1) - np.roll(z, 2, 1)) * per / 4
    up = (0.72 + 0.6 * gy + 0.16 * gx) / np.sqrt(1 + gx**2 + gy**2)
    shade = np.zeros_like(z)
    for k in range(1, 56):
        shade = np.maximum(shade, (np.roll(z, k, 0) - z) - 0.6 * k / per)
        if k < 14:
            shade = np.maximum(shade, 0.7 * ((np.roll(z, k, 1) - z) - 0.85 * k / per))
    shade = cv2.GaussianBlur(shade, (0, 0), 2.6)
    tone = np.clip(up / 0.72, 0.5, 1.22) * (1 - 0.45 * np.clip(shade / 0.014, 0, 1))
    tone *= 0.98 + 0.09 * (noise(h, w, 9) - 0.5) + 0.2 * (noise(h, w, 260) - 0.5)
    # Three fifths of the light of the smooth plaster beside it, as on A45586, and a little greyer.
    rgb = np.array([0.655, 0.63, 0.585]) * tone[..., None]
    save(out / "club-palms.webp", lift(rgb, PALMS), 84)


def shares(plates):
    """Colours of single stones, evened by the white jamb beside them."""
    a = cv2.imread(str(plates / "A45586.jpg")).astype("f4") / 255
    white = np.median(a[1030:1330, 1090:1140].reshape(-1, 3), 0)
    stones = a[1360:1720:9, 1075:1165:9].reshape(-1, 3) / white * 0.86
    wall = a[840:1120:8, 1190:1440:8].reshape(-1, 3) / white * 0.86
    return stones[:, ::-1], wall[:, ::-1]


def laid(tones, w, n, gap, wander, gold, dim=1.0, spread=1.25):
    """Stones on a grid of n by n that has been pushed about, in a joint of grey mortar."""
    y, x = np.mgrid[0:w, 0:w].astype("f4") * n / w
    bx = (noise(w, w, n // 2) - 0.5) * wander
    by = (noise(w, w, n // 2) - 0.5) * wander
    x, y = x + bx, y + by
    j = np.floor(y)
    x = x + 0.5 * rng.random(n * 3)[(j.astype(int)) % n] * (1 if wander > 0.5 else 0.16)
    i = np.floor(x)
    u, v = x - i, y - j
    pick = rng.integers(0, len(tones), (n, n))
    lot = tones[pick] * (0.86 + 0.28 * rng.random((n, n, 1)))
    # Stones of the plate are softened by its grain, so their spread is opened a little.
    lot = np.clip(tones.mean(0) + (lot - tones.mean(0)) * spread, 0.03, 0.95) * dim
    lot[rng.random((n, n)) < gold] = (0.6, 0.53, 0.34)
    lean = 1 + 0.16 * (rng.random((n, n)) - 0.5)
    ii, jj = i.astype(int) % n, j.astype(int) % n
    edge = np.minimum.reduce([u, 1 - u, v, 1 - v])
    joint = np.clip((edge - gap) / 0.05, 0, 1)[..., None]
    face = lot[jj, ii] * lean[jj, ii][..., None] * (1 + 0.1 * (0.5 - v))[..., None]
    mortar = np.array([0.42, 0.41, 0.4]) * dim * (0.8 + 0.3 * noise(w, w, 200))[..., None]
    return face * joint + mortar * (1 - joint)


def opal(out):
    """A panel of the drum: milky glass in five falls of dark lead, read from plate 35."""
    w, h = 384, 576
    y, x = np.mgrid[0:h, 0:w].astype("f4")
    u, v = np.abs(x / w - 0.5) * 2, y / h
    milk = noise(h, w, 6) * 0.5 + noise(h, w, 18) * 0.32 + noise(h, w, 70) * 0.12
    lay = np.floor((v - 0.17 * (1 - u**1.3)) * 5.2)
    piece = np.sin(lay * 12.9 + np.floor((x / w) * 4) * 78.2) * 43758.5
    tint = (piece - np.floor(piece)) - 0.5
    tone = 0.6 + 0.3 * milk + 0.1 * tint
    rgb = tone[..., None] * np.array([1.0, 0.965, 0.87])
    rgb += np.where(tint > 0.36, 1, 0)[..., None] * np.array([0.02, -0.03, -0.12])
    lead = np.zeros((h, w), "f4")
    for k in range(6):
        fall = 0.02 + k * 0.165 + 0.19 * (1 - u**1.35)
        thick = 0.017 + 0.012 * (1 - u)
        lead = np.maximum(lead, np.clip((thick - np.abs(v - fall)) * h / 1.5, 0, 1))
    for at in (0.0, 0.5):
        lead = np.maximum(lead, np.clip((0.011 - np.abs(u - at)) * w / 3, 0, 1))
    lead = np.maximum(lead, np.clip((u - 0.965) * w / 3, 0, 1))
    save(out / "club-opal.webp", rgb * (1 - lead[..., None]) + np.array([0.035, 0.035, 0.04]) * lead[..., None], 84)


def lift(rgb, gain, deepen=0):
    """This much more light, in linear terms, gives the palms and mosaics the same tone beside the
    smooth plaster as on A45586, measured between neighbours in the same shade."""
    rgb = np.clip(rgb, 0, 1)
    light = np.where(rgb <= 0.04045, rgb / 12.92, ((rgb + 0.055) / 1.055) ** 2.4) * gain
    # Stones keep a little more contrast than the soft plate gave them.
    if deepen:
        light = light.mean() * (light / light.mean()) ** deepen
    light = light / (1 + np.maximum(light - 0.5, 0) * 0.8)
    return np.clip(np.where(light <= 0.0031308, light * 12.92, 1.055 * np.maximum(light, 1e-6) ** (1 / 2.4) - 0.055), 0, 1)


def quiet(rgb):
    """The sky in the porch is a little bluer than the light of the plate."""
    return rgb.mean(-1, keepdims=True) * 0.1 + rgb * 0.9


def save(path, rgb, quality=88):
    img = (np.clip(rgb, 0, 1)[..., ::-1] * 255 + 0.5).astype("u1")
    cv2.imwrite(str(path), img, [cv2.IMWRITE_WEBP_QUALITY, quality])
    print(path, img.shape, path.stat().st_size // 1024, "KB", (rgb.mean((0, 1)) * 255).round())


def surfaces(plates, out):
    palms(out)
    stones, wall = shares(plates)
    # The fountain is laid in rows of 2 cm squares, the niches in smaller broken pieces.
    save(out / "club-fountain.webp", lift(quiet(laid(stones, 1024, 32, 0.05, 0.24, 0.012)), FOUNTAIN, 1.2))
    save(out / "club-niche.webp", lift(quiet(laid(wall, 1024, 50, 0.08, 0.85, 0.012, spread=0.8)), NICHE, 1.35))


# Corners of the lit glass on the two plates, clockwise from the top left. The heads of the
# side lights are cut off at a slant, so the top corners are where the lines would meet.
CORNERS = {
    "A47655S": [[74, 124], [511, 124], [512, 638], [76, 640]],
    "A47656S": [[73, 124], [511, 124], [511, 638], [75, 640]],
}


def window(plates, out):
    w, h = 1230, 1440
    views = []
    for name, corners in CORNERS.items():
        plate = cv2.imread(str(plates / (name + ".jpg")))
        # Corners are in pixels of the 593 wide copy.
        k = w / (corners[1][0] - corners[0][0])
        size = (round(593 * k), round(800 * k))
        big = cv2.resize(plate, size, interpolation=cv2.INTER_CUBIC)
        m = cv2.getPerspectiveTransform(np.float32(corners) * k, np.float32([[0, 0], [w, 0], [w, h], [0, h]]))
        views.append(cv2.warpPerspective(big, m, (w, h), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE))
    # Line the second plate up on the first in tiles, so that both keep their leads.
    gray = [cv2.GaussianBlur(cv2.cvtColor(v, cv2.COLOR_BGR2GRAY), (0, 0), 2) for v in views]
    flow = cv2.calcOpticalFlowFarneback(gray[0], gray[1], None, 0.5, 5, 61, 5, 7, 1.5, 0)
    flow = cv2.GaussianBlur(flow, (0, 0), 25)
    y, x = np.mgrid[0:h, 0:w].astype("f4")
    second = cv2.remap(views[1], x + flow[..., 0], y + flow[..., 1], cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
    a, b = [(v.astype("f4") / 255) ** 2.2 for v in (views[0], second)]
    # The second plate is a little weaker in red. Match it to the first before the two are averaged.
    b *= np.median(a[a.mean(2) > 0.2], 0) / np.median(b[a.mean(2) > 0.2], 0)
    both = 0.55 * a + 0.45 * b
    # Trees and the wall kept daylight from the top and the sides. Raise those parts, but only
    # as far as the clear glass beside them.
    light = both.max(2)
    small = cv2.resize(light, (w // 8, h // 8), interpolation=cv2.INTER_AREA)
    local = cv2.GaussianBlur(cv2.dilate(small, np.ones((15, 15))), (0, 0), 16)
    local = cv2.resize(local, (w, h), interpolation=cv2.INTER_CUBIC)
    gain = np.clip(0.62 / np.maximum(local, 0.05), 0.9, 2.6)[..., None] ** 0.7
    both = both * gain
    # The radiator hides the foot of the glass, behind its copy in the model. Carry the bars down.
    foot = int(h * (592 - 124) / 516)
    l, r = int(w * 88 / 437), int(w * 350 / 437)
    strip = both[2 * foot - h : foot, l:r][::-1]
    blend = np.clip((np.arange(h - foot) / 14.0), 0, 1)[:, None, None]
    both[foot:, l:r] = both[foot:, l:r] * (1 - blend) + strip[: h - foot] * blend
    img = np.clip(both, 0, 1) ** (1 / 2.2)
    img = cv2.bilateralFilter(img.astype("f4"), 7, 0.05, 3)
    save(out / "club-gruber.webp", img[..., ::-1], 90)


def walks(_, out):
    """Today's lawn covers the ground of the club. Its terrace, court and walks were gravel."""
    from PIL import Image, ImageDraw

    path = out / "ground.webp"
    im = Image.open(path).convert("RGB")
    scale, k = im.size[0] / 3900, 8
    a = np.radians(-68.5)

    def spot(x, z):
        X = 135.98 + x * np.cos(a) - z * np.sin(a)
        Z = -211.7 + x * np.sin(a) + z * np.cos(a)
        return ((X + 1950) * scale - 1600) * k, ((Z + 1650) * scale - 1080) * k

    mask = Image.new("L", (160 * k, 160 * k))
    draw = ImageDraw.Draw(mask)
    fields = [
        [(-24, -16), (-2, -16), (3, -10), (14, 2), (24, 4), (28, 18), (28, 27), (-14, 27), (-14, 19), (-30, 19), (-31, 4)],
        [(-8.2, 26), (-4.3, 26), (-4.3, 49), (-8.2, 49)],
        [(4.3, 26), (8.2, 26), (8.2, 49), (4.3, 49)],
    ]
    for f in fields:
        draw.polygon([spot(*q) for q in f], fill=255)
    mask = np.asarray(mask.resize((160, 160), Image.BOX), "f4") / 255
    page = np.asarray(im).copy()
    part = page[1080:1240, 1600:1760, 1]
    page[1080:1240, 1600:1760, 1] = np.rint(part * (1 - mask)).astype("u1")
    Image.fromarray(page).save(path, quality=90, method=6)


if __name__ == "__main__":
    step, plates, out = sys.argv[1], Path(sys.argv[2]), Path(sys.argv[3])
    {"surfaces": surfaces, "window": window, "opal": lambda _, out: opal(out), "walks": walks}[step](plates, out)
