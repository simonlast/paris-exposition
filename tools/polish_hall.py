"""Copy Zofia Stryjeńska's painted walls in the hall of the Polish pavilion.

Each wall is laid flat with the homographies in polishHall.json, solved from
the repeated flower tiles, whose layout is the same on every wall. Strips
behind the columns get the plain ground of the picture. No figure is added.

python3 tools/polish_hall.py <folder of full scans>   write public/paintings/polish-*.webp
"""
import json
import sys
from pathlib import Path

import cv2
import numpy as np

from metiers import finish, fresh, soft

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


def spots(a, mould):
    m = np.zeros((high, wide), np.uint8)
    for x, y, r in mould:
        cv2.circle(m, (px(x), up(y)), px(r), 1, -1)
    return np.float32(cv2.inpaint(np.uint8(np.clip(a, 0, 1) * 255), m, 5, cv2.INPAINT_TELEA) / 255) if mould else a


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
    for k in ('november', 'january'):
        a[k] = finish(toned(flat(k, folder)), 5, 0.45)
    a['september'] = np.zeros_like(a['may'])
    post = {'may': pilaster(a['may'], -1), 'march': pilaster(a['march'], 1), 'july': pilaster(a['july'], 1)}
    frieze = garlands(a['may'])
    roof = triangles()
    # The march plate loses its inner border behind a column.
    n = px(half - at['inner'] - 0.075)
    post['march'][:, :-n] = post['may'][:, ::-1][:, :-n]

    def ground(k, where):
        q = a[k][where].reshape(-1, 3)
        grey = q @ weigh
        dark = np.median(q[grey < np.percentile(grey, 35)], 0)
        return 0.3 * dark + 0.7 * dark.mean()

    sky = a['march'][box(2.2, 2.95, 1.2, 2.5)].reshape(-1, 3)
    blue = 0.72 * np.median(sky[sky[:, 2] > sky[:, 0] + 0.1], 0)
    red = np.median(post['may'][up(0.07) : up(0.02), px(0.1) : px(0.5)].reshape(-1, 3), 0)
    black = {k: ground(k, box(x, x + 0.7, 1.2, 2.5)) for k, x in dict(may=0.7, july=2.3, november=1.9, january=0.7).items()}
    yy, xx = np.mgrid[0:high, 0:wide].astype(np.float32) / scale
    y = at['height'] - yy
    for k, w in walls.items():
        out = np.zeros_like(roof)
        inside = (np.abs(xx - half) < at['picture']) & (y > at['foot']) & (y < at['top'])
        plain = np.empty_like(out)
        plain[:] = blue if k in ('march', 'september') else black[k]
        plain[y < at['foot']] = red
        m = feather(w['see'])
        field = plain * (1 - m) + a[k] * m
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
