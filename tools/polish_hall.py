"""Copy Zofia Stryjeńska's painted walls in the hall of the Polish pavilion.

Each wall is laid flat with the homographies in polishHall.json, solved from
the repeated flower tiles, whose layout is the same on every wall. Strips
behind the columns, and the wall nobody photographed openly, are inferred: the
ground of the picture, its grass, garlands and flower pilasters cut from these same paintings.
No figure is added.

python3 tools/polish_hall.py <folder of full scans>   write public/paintings/polish-*.webp
"""
import json
import sys
from pathlib import Path

import cv2
import numpy as np
from scipy import sparse
from scipy.sparse.linalg import factorized

from paintings import guided, soft

root = Path(__file__).resolve().parent.parent
data = json.loads((root / 'tools/polishHall.json').read_text())
at = data['layout']
scale = 400  # pixels per metre, about 1.5 times the scan
wide, high = round(2 * at['outer'] * scale), round(at['height'] * scale)
half = at['outer']
# Where each plate shows the wall, in metres from the left corner, and spots of
# mould as x, height and radius.
walls = {
    'may': dict(see=[(0, 1.92), (2.5, 3.28)]),
    'march': dict(see=[(2.17, 2.96), (3.4, 3.88)]),
    'july': dict(see=[(1.11, 3.88)], mould=[(2.06, 0.44, 0.03)]),
    'november': dict(see=[(1.12, 3.88)]),
    'january': dict(see=[(0, 2.33)]),
    'september': dict(see=[]),
}
# Pilasters that fill what the photographs hide, in metres from the left corner.
stand = {
    'may': [(1.89, 2.53)],
    'march': [(1.57, 2.2)],
    'july': [(0.6, 1.14)],
    'november': [(0.6, 1.15)],
    'january': [(2.3, 2.79), (2.79, 3.28)],
    'september': [(1.64, 2.24)],
}
# A garland of March and a spray of July, outlined in pixels of the flat wall.
ARC = [(1182, 376), (1100, 393), (1025, 418), (968, 468), (928, 530), (913, 600), (922, 660), (948, 710), (975, 760), (1005, 798), (950, 808), (938, 852), (1010, 862), (1080, 844), (1150, 872), (1186, 862), (1160, 838), (1098, 790), (1052, 750), (1028, 700), (1018, 640), (1023, 560), (1042, 510), (1052, 480), (1100, 460), (1182, 426)]
SPRAY = [(935, 445), (980, 460), (1025, 460), (1048, 470), (1042, 530), (1020, 595), (1012, 660), (1012, 710), (1010, 732), (1018, 770), (1032, 830), (1020, 835), (1000, 805), (960, 800), (910, 830), (872, 860), (865, 840), (885, 790), (930, 768), (985, 768), (998, 762), (988, 740), (960, 700), (928, 650), (918, 600), (905, 540), (920, 480)]


def px(x):
    return int(round(x * scale))


def up(y):
    return int(round((at['height'] - y) * scale))


def box(a, b, y0, y1):
    return slice(up(y1), up(y0)), slice(px(a), px(b))


def flat(name, folder):
    plate = cv2.imread(str(Path(folder) / f"{data[name]['plate']}.jpg"))
    h = np.array(data[name]['h']) @ np.diag([1 / scale, 1 / scale, 1])
    a = cv2.warpPerspective(plate, h, (wide, high), flags=cv2.INTER_CUBIC | cv2.WARP_INVERSE_MAP)
    return cv2.cvtColor(a, cv2.COLOR_BGR2RGB).astype(np.float32) / 255


weigh = np.array([0.2126, 0.7152, 0.0722])


def lit(a):
    return np.where(a <= 0.04045, a / 12.92, ((a + 0.055) / 1.055) ** 2.4)


def shown(a):
    a = np.clip(a, 0, 1)
    return np.float32(np.where(a <= 0.0031308, 12.92 * a, 1.055 * a ** (1 / 2.4) - 0.055))


def left(k):
    """The flower tile (k 0 or 1) of the left pilaster, border and all."""
    y = (at['foot'], at['l1']), (at['l2'], at['l3'])
    return box(half - at['field'], half - at['inner'], *y[k])


def right(k):
    y = (at['foot'], at['l1']), (at['l2'], at['l3'])
    return box(half + at['inner'], half + at['field'], *y[k])


def level(a, tiles, want):
    """Even the light on the wall by how bright the same painted tiles come out."""
    rows = []
    for (where, x, y) in tiles:
        seen = np.median(lit(a[where]).reshape(-1, 3), 0)
        rows.append((x, y, np.log(want / max(float(seen @ weigh), 1e-4))))
    rows = np.array(rows)
    basis = np.c_[np.ones(len(rows)), rows[:, 0] - half, rows[:, 1] - 1]
    keep = [0] + [i for i in (1, 2) if np.ptp(basis[:, i]) > 0.3]
    fit = np.linalg.lstsq(basis[:, keep], rows[:, 2:], rcond=None)[0]
    yy, xx = np.mgrid[0:high, 0:wide].astype(np.float32) / scale
    full = [np.ones_like(xx), xx - half, np.clip(at['height'] - yy, 0, 2.4) - 1]
    gain = sum(full[k][..., None] * fit[i] for i, k in enumerate(keep))
    return shown(lit(a) * np.exp(gain))


def fresh(a):
    """Undo the haze of the plate and the thin colour of its dyes. How far is
    an estimate, set by eye against the freshest plates."""
    lab = cv2.cvtColor(np.float32(a), cv2.COLOR_RGB2LAB)
    light = lab[..., 0] / 100
    light = light - 0.09 * np.sin(np.clip(light / 0.9, 0, 1) * np.pi) * (1 - 0.55 * light)
    light = light + 0.18 * (light - soft(light, 24))
    strength = np.hypot(lab[..., 1], lab[..., 2])
    more = 1 + 0.42 * np.clip(strength / 9, 0, 1) / (1 + strength / 70)
    lab[..., 0] = np.clip(light, 0, 0.97) * 100
    lab[..., 1:] *= more[..., None]
    return np.clip(cv2.cvtColor(lab, cv2.COLOR_LAB2RGB), 0, 1)


def finish(a, noise, fine):
    # A distant plate is blurred by enlargement. Give back what it recorded.
    reach = float(np.clip(0.5 / fine, 0.5, 2.6))
    if reach > 1:
        a = a + 0.9 * (soft(a, 0.5) - soft(a, reach))
    lab = cv2.cvtColor(np.clip(a, 0, 1).astype(np.float32), cv2.COLOR_RGB2LAB)
    # Spots in the emulsion: small and much darker than their surroundings.
    tone = np.uint8(np.clip(lab[..., 0] * 2.55, 0, 255))
    l16 = cv2.fastNlMeansDenoising(tone, None, noise, 5, 17).astype(np.float32) / 2.55
    l = 0.75 * l16 + 0.25 * lab[..., 0]
    for c in (1, 2):
        lab[..., c] = guided(l16 / 100, soft(lab[..., c], 1.2), 9, 6e-4)
    lab[..., 0] = l + 0.55 * (l - soft(l, 1.6))
    return np.clip(cv2.cvtColor(lab, cv2.COLOR_LAB2RGB), 0, 1)


def middle(k):
    return (at['foot'] + at['l1']) / 2 if k == 0 else (at['l2'] + at['l3']) / 2


def feather(see, s=0.03):
    m = np.zeros((high, wide), np.float32)
    for a, b in see:
        m[:, px(a) : px(b)] = 1
    m = cv2.erode(m, np.ones((1, px(s) | 1)), borderType=cv2.BORDER_REPLICATE)
    return soft(m, s * scale / 2.5)[..., None]


def pilaster(a, side):
    """One pilaster from its two lit tiles. The dark top one repeats the design."""
    x0, x1 = (0, half - at['picture']) if side < 0 else (half + at['picture'], 2 * half)
    b = a[:, px(x0) : px(x1)].copy()
    step = at['l2'] - at['foot']
    rise = up(at['foot']) - up(at['l2'])
    # The upper dark band has the same light as the lower one, once evened.
    low, top = slice(up(at['l2']), up(at['l1'])), slice(up(at['l3'] + 0.285), up(at['l3']))
    k = lit(b[low]).mean() / max(lit(b[top]).mean(), 1e-4)
    b[top] = shown(lit(b[top]) * min(k, 5))
    for y in range(up(at['l3'] + 0.275), up(3.02), -1):
        b[y] = b[min(y + rise, high - 1)]
    return b


def garlands(a):
    """Two garlands and their ribbon, evened, and repeated where hidden."""
    y0, y1 = up(2.95), up(2.5)
    strip = lit(a[y0:y1])
    x0, x1 = px(0.62), px(1.88)
    part = strip[:, x0:x1]
    # The shade of the ceiling deepens upward and into the corner.
    grey = part.mean(2)
    fall = soft(np.repeat(grey.mean(1, keepdims=True), 8, 1), 30)[:, :1]
    along = soft(np.repeat(grey.mean(0, keepdims=True), 8, 0), 90)[:1]
    part = part * (0.115 / fall / (along / along.mean()))[..., None]
    n, w = part.shape[1], px(0.12)
    out = np.zeros((y1 - y0, wide + n, 3))
    mass = np.zeros((1, wide + n, 1))
    ramp = np.minimum(1, np.minimum(np.arange(n) + 1, n - np.arange(n)) / w)[None, :, None]
    for x in range(0, wide, n - w):
        k = min(n, out.shape[1] - x)
        out[:, x : x + k] += (part * ramp)[:, :k]
        mass[:, x : x + k] += ramp[:, :k]
    return shown(out[:, :wide] / mass[:, :wide])


def triangles():
    """The hanging triangles under the ceiling, laid out as in the photographs."""
    big = np.zeros((high, wide, 3), np.float32)
    big[:] = 0.27, 0.215, 0.165
    step = 2 * half / 6.5
    for i in range(-1, 8):
        x = (i + 0.25) * step
        colour = (0.25, 0.37, 0.345) if i % 2 else (0.42, 0.335, 0.235)
        points = np.array([(x - step / 2, 3.38), (x + step / 2, 3.38), (x, 2.98)])
        cv2.fillPoly(big, [np.int32([(a * scale * 8, (at['height'] - y) * scale * 8) for a, y in points])], colour, cv2.LINE_AA, 3)
    return big


def toned(a):
    """A black and white plate with its light and dark set like the other walls,
    in one warm grey. The colours of these two pictures are not recorded."""
    grey = cv2.cvtColor(np.clip(a, 0, 1), cv2.COLOR_RGB2LAB)[..., 0]
    inside = box(half - at['picture'], half + at['picture'], at['foot'], at['top'])
    good = grey[inside][grey[inside] > 6]
    low, top = np.percentile(good, (3, 99.3))
    light = np.clip((grey - low) / (top - low), 0, 1.05) ** 1.25 * 74 + 13
    warm = np.clip(light / 60, 0.2, 1)
    return cv2.cvtColor(np.float32(np.dstack([light, 1.2 * warm, 9 * warm])), cv2.COLOR_LAB2RGB)


def ease(x, a, b):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def coloured(a, seeds, palette):
    """Muted colours for a black and white wall. Each seed names one of the
    colours measured on her colour walls, and it spreads until the light and
    dark of the photograph change (Levin, Lischinski and Weiss, 2004). The light
    and dark stay as photographed. The colours themselves are a guess."""
    lab = cv2.cvtColor(np.float32(a), cv2.COLOR_RGB2LAB)
    small = cv2.resize(lab[..., 0], None, fx=0.5, fy=0.5, interpolation=cv2.INTER_AREA)
    h, w = small.shape
    index = np.arange(h * w).reshape(h, w)
    rows, cols, values = [], [], []
    spread = np.maximum(cv2.blur(small**2, (3, 3)) - cv2.blur(small, (3, 3)) ** 2, 1.5)
    for dy, dx in ((0, 1), (1, 0), (1, 1), (1, -1)):
        here = index[: h - dy, max(0, -dx) : w - max(0, dx)]
        there = index[dy:, max(0, dx) : w + min(0, dx)]
        step = (small.flat[here] - small.flat[there]) ** 2
        tie = np.exp(-step / (2 * np.minimum(spread.flat[here], spread.flat[there]))) + 1e-4
        rows += [here.ravel(), there.ravel()]
        cols += [there.ravel(), here.ravel()]
        values += [tie.ravel()] * 2
    ties = sparse.csr_matrix((np.concatenate(values), (np.concatenate(rows), np.concatenate(cols))), (h * w, h * w))
    hold, want = np.zeros((h, w)), np.zeros((h, w, 2))
    hold[small < 25] = 0.5  # the bare black ground
    for name, points in seeds.items():
        for x, y in points:
            m = np.zeros((h, w), np.uint8)
            cv2.circle(m, (x // 2, y // 2), 4, 1, -1)
            hold[m > 0], want[m > 0] = 20, palette[name]
    system = sparse.diags(np.asarray(ties.sum(1), float).ravel() + hold.ravel() + 1e-5) - ties
    solve = factorized(system.tocsc())
    ab = np.dstack([solve((hold * want[..., i]).ravel().astype(float)).reshape(h, w) for i in (0, 1)])
    # Deep shade and bright light hold less colour.
    light = lab[..., 0]
    lab[..., 1:] = cv2.resize(np.float32(ab), (wide, high)) * (ease(light, 14, 42) * (1 - 0.45 * ease(light, 70, 95)))[..., None]
    return np.clip(cv2.cvtColor(lab, cv2.COLOR_LAB2RGB), 0, 1)


def spots(a, mould):
    m = np.zeros((high, wide), np.uint8)
    for x, y, r in mould:
        cv2.circle(m, (px(x), up(y)), px(r), 1, -1)
    return np.float32(cv2.inpaint(np.uint8(np.clip(a, 0, 1) * 255), m, 5, cv2.INPAINT_TELEA) / 255) if mould else a


def cut(a, outline, blue):
    """A garland lifted off its ground: colours and how solid each spot is."""
    points = np.array(outline)
    (x0, y0), (x1, y1) = points.min(0), points.max(0)
    part = a[y0:y1, x0:x1]
    m = np.zeros(part.shape[:2], np.float32)
    cv2.fillPoly(m, [np.int32(points - (x0, y0))], 1)
    if blue:
        near = cv2.GaussianBlur(part, (0, 0), 1.2)
        solid = 1 - ease(near[..., 2] - near[..., 1], -0.01, 0.035)
        solid = cv2.morphologyEx(solid, cv2.MORPH_CLOSE, np.ones((5, 5)))
    else:
        near = cv2.GaussianBlur(part, (0, 0), 1).max(2)
        dark = soft(cv2.erode(soft(near, 3), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (61, 61))), 20)
        solid = cv2.morphologyEx(ease(near - dark, 0.07, 0.16), cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (11, 11)))
    return part, soft(m, 1.5) * solid


def lay(out, piece, x, y, room, flip=False):
    """Put a garland with its top left corner at x, y, only where there is room."""
    part, solid = piece
    if flip:
        part, solid = part[:, ::-1], solid[:, ::-1]
    h, w = solid.shape
    x0, y0, x1, y1 = max(x, 0), max(y, 0), min(x + w, wide), min(y + h, high)
    if x1 <= x0 or y1 <= y0:
        return
    s = (slice(y0 - y, y1 - y), slice(x0 - x, x1 - x))
    m = solid[s][..., None] * room[y0:y1, x0:x1]
    out[y0:y1, x0:x1] = out[y0:y1, x0:x1] * (1 - m) + part[s] * m


def main(folder):
    x_left, x_right = half - (at['field'] + at['inner']) / 2, half + (at['field'] + at['inner']) / 2
    want = 0.33
    tiles = {
        'may': [(left(k), x_left, middle(k)) for k in (0, 1)],
        'march': [(right(k), x_right, middle(k)) for k in (0, 1)],
        'july': [(f(k), x, middle(k)) for f, x in ((left, x_left), (right, x_right)) for k in (0, 1)],
    }
    a = {k: level(flat(k, folder), t, want) for k, t in tiles.items()}
    for k in a:
        a[k] = finish(spots(a[k], walls[k].get('mould', [])), 7, 0.7)
    palette = {}
    for name, (k, x, y) in data['palette'].items():
        spot = cv2.cvtColor(a[k][y - 12 : y + 12, x - 12 : x + 12], cv2.COLOR_RGB2LAB)
        palette[name] = 0.85 * np.median(spot.reshape(-1, 3), 0)[1:]
    for k in ('november', 'january'):
        a[k] = coloured(finish(toned(flat(k, folder)), 5, 0.45), data['colours'][k], palette)
    a['september'] = np.zeros_like(a['may'])
    post = {'may': pilaster(a['may'], -1), 'march': pilaster(a['march'], 1), 'july': pilaster(a['july'], 1)}
    frieze = garlands(a['may'])
    roof = triangles()
    # The march plate loses its inner border behind a column.
    n = px(half - at['inner'] - 0.075)
    post['march'][:, :-n] = post['may'][:, ::-1][:, :-n]

    def ground(k, x0, x1):
        """The bare ground of a seen strip from top to bottom, a straight fade."""
        rows = []
        for h in np.arange(0.35, 2.5, 0.2):
            q = a[k][box(x0, x1, h, h + 0.2)].reshape(-1, 3)
            if k == 'march':
                q = q[(q[:, 2] > q[:, 0] + 0.1) & (q[:, 2] > q[:, 1] + 0.05)]
                if len(q) > 800:
                    rows.append((h + 0.1, *(0.78 * np.median(q, 0))))
            else:
                light = q @ weigh
                rows.append((h + 0.1, *np.median(q[light < np.percentile(light, 14)], 0)))
        rows = np.array(rows)
        line = np.median(rows[:, 1:], 0)
        slope = np.polyfit(rows[:, 0] - 1.4, rows[:, 1:] / line, 1)[0].mean()
        tone = line if k == 'march' else 0.4 * line + 0.6 * line.mean()
        return np.float32(tone * np.clip(1 + slope * (y - 1.4), 0.6, 1.4)[..., None])

    yy, xx = np.mgrid[0:high, 0:wide].astype(np.float32) / scale
    y = at['height'] - yy
    red = np.median(post['may'][up(0.07) : up(0.02), px(0.1) : px(0.5)].reshape(-1, 3), 0)
    bare = dict(may=(1.0, 1.9), march=(2.2, 2.95), july=(1.15, 2.4), november=(1.15, 2.2), january=(1.2, 2.3))
    bare = {k: ground(k, *x) for k, x in bare.items()}
    bare['september'] = bare['march']
    # Garlands with nobody in front of them, outlined by hand.
    arc = cut(a['march'], ARC, True)
    spray = cut(a['july'], SPRAY, False)
    # The gabled flower tile of the left May pilaster.
    gable = post['may'][up(at['l3']) + 8 : up(at['l2']) - 4, 42:210]
    house = np.zeros(gable.shape[:2], np.float32)
    n, h = house.shape[1], house.shape[0]
    cv2.fillPoly(house, [np.int32([(n // 2, 0), (n, 86), (n, h), (0, h), (0, 86)])], 1)
    bloom = np.float32(gable), soft(cv2.erode(house, np.ones((7, 7)), borderValue=0), 1)
    lawn = a['may'][up(at['foot']) - 46 : up(at['foot']), 252:372]
    lawn = np.hstack([lawn, lawn[:, ::-1]])
    lawn = np.tile(lawn, (1, wide // lawn.shape[1] + 1, 1))[:, :wide]
    tooth = np.random.default_rng(1925).normal(0, 1, (high, wide)).astype(np.float32)
    # Dry paint on coarse canvas, as on the blue of the March plate.
    tooth = 0.02 * tooth + 0.1 * cv2.GaussianBlur(tooth, (0, 0), 1.8) + 0.1 * cv2.GaussianBlur(tooth, (0, 0), 9)
    x0, x1 = px(half - at['picture']), px(half + at['picture'])
    y0, y1 = up(at['top']), up(at['foot'])

    def infer(k, plain, m):
        """The hidden part of a blue picture: ground, wreaths, sprays and grass."""
        out = np.float32(plain * (1 + 2 * tooth[..., None]) * (1 - 0.3 * ease(y, 1.6, 2.6))[..., None])
        inside = (np.abs(xx - half) < at['picture']) & (y > at['foot']) & (y < at['top'])
        room = np.float32(1 - m) * inside[..., None]

        def pair(piece, mid, down, across, along, lap=3):
            """A piece and its mirror image either side of a middle line."""
            c = [cv2.resize(np.float32(b), None, fx=across, fy=along, interpolation=cv2.INTER_AREA) for b in piece]
            lay(out, c, mid - c[1].shape[1] + lap, y0 + down, room)
            lay(out, c, mid - lap, y0 + down, room, True)

        def tile(mid, down):
            lay(out, bloom, mid - bloom[1].shape[1] // 2, y0 + down, room)

        # Three arrangements, so that no two panels are alike.
        if k == 'march':
            mid = (x0 + px(1.57)) // 2
            pair(arc, mid, 18, 0.7, 0.8)
            pair(spray, mid, 122, 0.55, 0.55, 5)
            pair(spray, mid, 470, 0.98, 1.1, 5)
        else:
            mid = (x0 + px(1.64)) // 2
            pair(arc, mid, 14, 0.78, 0.9)
            pair(spray, mid, 122, 0.66, 0.66, 5)
            tile(mid, 570)
            pair(spray, mid, 560, 0.72, 0.85, -70)
            mid = (px(2.24) + x1) // 2
            tile(mid, 36)
            pair(spray, mid, 48, 0.68, 0.8, -74)
            pair(arc, mid, 440, 0.74, 0.92)
            pair(spray, mid, 556, 0.58, 0.66, 5)
        g = ease(lawn.max(2), 0.2, 0.36)[..., None] * room[y1 - 46 : y1]
        out[y1 - 46 : y1] = out[y1 - 46 : y1] * (1 - g) + lawn * g
        return out

    for k, w in walls.items():
        out = np.zeros_like(roof)
        inside = (np.abs(xx - half) < at['picture']) & (y > at['foot']) & (y < at['top'])
        plain = bare[k].copy()
        plain[y < at['foot']] = red
        m = feather(w['see'])
        if k in ('march', 'september'):
            plain = infer(k, plain, m)
        field = plain * (1 - m) + a[k] * m
        # Her flower pilasters stand where the columns of the hall hide a picture.
        design = post['march'][:, ::-1] if k in ('march', 'september') else post['may']
        for a0, a1 in stand[k]:
            b0, b1 = px(a0), px(a1)
            spare = design.shape[1] - (b1 - b0)
            if spare < 0:
                field[:, b0:b1] = cv2.resize(np.float32(design), (b1 - b0, high))
            else:
                field[:, b0:b1] = design[:, spare // 2 : spare // 2 + b1 - b0]
        if k == 'march':
            # Two of the leaf bands from above, upright, behind the right column.
            band = cv2.rotate(frieze[106:176], cv2.ROTATE_90_CLOCKWISE)[: y1 - y0]
            b0, n = px(2.95), px(half + at['picture']) - px(2.95)
            field[y0:y1, b0 : b0 + n] = cv2.resize(np.hstack([band, band[:, ::-1]]), (n, y1 - y0))
            field[y0:y1, b0 : b0 + 5] = red
        out[inside] = field[inside]
        base = y <= at['foot']
        out[base] = red if k in ('november', 'january') else field[base]
        out[up(2.95) : up(2.5)] = frieze
        side = {'july': 'july', 'march': 'march', 'september': 'march'}.get(k, 'may')
        p = post[side]
        n = p.shape[1]
        rows = slice(up(2.72), high)
        near, far = (p, p[:, ::-1]) if side == 'may' else (p[:, ::-1], p)
        out[rows, :n], out[rows, -n:] = near[rows], far[rows]
        out = np.float32(out)
        out = 0.5 * out + 0.5 * fresh(out)
        out[: up(2.95)] = roof[: up(2.95)]
        path = root / f'public/paintings/polish-{k}.webp'
        cv2.imwrite(str(path), cv2.cvtColor(np.uint8(out * 255 + 0.5), cv2.COLOR_RGB2BGR), [cv2.IMWRITE_WEBP_QUALITY, 84])
        print(path.name, path.stat().st_size // 1000, 'KB')


if __name__ == '__main__':
    main(sys.argv[1])
