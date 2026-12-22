"""The two stucco casts of the bridge shops, solved from A47154 and Rol 753.

  python tools/sculpture/bridge_casts.py [check.jpg]

The front of each arch is one tile, repeated. Eight copies in A47154 are lined
up and averaged, which removes the grain without smoothing the carving. The
hanging panel on the wide piers is seen three times: once in A47154, whole but
from the side, and twice in Rol 753, square on but behind the hats. It is
drawn symmetrical, so its two halves are averaged as well.

The normal estimator that relief.py uses reads both as flat paper. The heights
come from the light instead: a cut lies in shadow whichever way it runs, and a
face turned to the light is brighter. One view fixes the drawing and not the
depth, so the depths below are estimates, about those of the L'Acropole panel.

Writes src/bridgeCasts.ts, one byte per grid point, and a normal and a shade
map for each in public/sculpture. The shade is the photograph's local tone.
"""
import base64, sys
import cv2, numpy as np
from PIL import Image
from scipy.ndimage import distance_transform_edt

FULL = 'public/photos/full/'
P, Q, K = 230, 260, 3  # tile in rectified pixels, and how finely it is sampled
TILE = 960, 980  # mm
W, H = P * K, Q * K


def blur(q, s, wrap=False):
    q = q.astype(np.float32)
    if not wrap:
        return cv2.GaussianBlur(q, (0, 0), s)
    p = int(min(4 * s + 4, *q.shape))
    return cv2.GaussianBlur(np.pad(q, p, mode='wrap'), (0, 0), s)[p:-p, p:-p]


def along(q, length=17, wrap=False):
    """Average each point along its own edge, so grain goes and arrises stay."""
    p = 40
    z = np.pad(q, p, mode='wrap' if wrap else 'edge').astype(np.float32)
    s = cv2.GaussianBlur(z, (0, 0), 2)
    gx, gy = cv2.Sobel(s, cv2.CV_32F, 1, 0), cv2.Sobel(s, cv2.CV_32F, 0, 1)
    a, b, c = (cv2.GaussianBlur(v, (0, 0), 4) for v in (gx * gx, gx * gy, gy * gy))
    t = 0.5 * np.arctan2(2 * b, a - c) + np.pi / 2
    sure = np.sqrt((a - c) ** 2 + 4 * b * b) / (a + c + 1e-6)
    y, x = np.mgrid[0 : z.shape[0], 0 : z.shape[1]].astype(np.float32)
    total, weight = np.zeros_like(z), 0
    for d in range(-(length // 2), length // 2 + 1):
        w = np.exp(-((d / (length * 0.3)) ** 2))
        step = d * sure
        total += w * cv2.remap(z, x + step * np.cos(t), y + step * np.sin(t), cv2.INTER_LINEAR)
        weight += w
    return (total / weight)[p:-p, p:-p]


def chisel(dark, limit, mm, deep, wall, speck, swell, wrap=False):
    """Turn a soft field of shadow into cuts with clean edges, in mm.

    The plate blurs each edge over 10 mm. The outline is where the shadow is
    half dark. The wall drops from it, so narrow cuts stay shallow. Spots
    smaller than `speck` square mm are grain."""
    p = 60
    z = np.pad(dark - limit, p, mode='wrap' if wrap else 'edge')
    fine = cv2.resize(z.astype(np.float32), None, fx=2, fy=2, interpolation=cv2.INTER_CUBIC)
    count, label, stats, _ = cv2.connectedComponentsWithStats((fine > 0).astype(np.uint8))
    large = stats[:, cv2.CC_STAT_AREA] > speck * (2 / mm) ** 2
    large[0] = False
    within = large[label]
    side = distance_transform_edt(within) - distance_transform_edt(~within)
    side = cv2.GaussianBlur(side.astype(np.float32), (0, 0), 3.2) * mm / 2
    cut = -deep * (1 - np.exp(-np.maximum(side, 0) / wall))
    # Rounded, slightly swelling faces beside the cuts.
    face = np.where(side < 0, 1 - np.exp(side / 5), 0) * 1.5 + np.where(side < 0, 1 - np.exp(side / 22), 0) * swell
    h = cv2.resize((cut + face).astype(np.float32), z.shape[::-1], interpolation=cv2.INTER_AREA)
    return h[p:-p, p:-p]


def valley(q, s, wrap=False):
    """How strongly a point lies on the floor of a dark line about 2 s wide."""
    z = blur(q, s, wrap)
    p = 4
    z = np.pad(z, p, mode='wrap' if wrap else 'edge')
    xx, yy = cv2.Sobel(z, cv2.CV_32F, 2, 0) / 4, cv2.Sobel(z, cv2.CV_32F, 0, 2) / 4
    xy = cv2.Sobel(z, cv2.CV_32F, 1, 1) / 4
    top = (xx + yy) / 2 + np.sqrt(((xx - yy) / 2) ** 2 + xy**2)
    return np.maximum(top, 0)[p:-p, p:-p] * s * s


def crease(h, mm, wrap=False):
    """How much of the sky a point loses to the relief around it."""
    lost = 0
    for reach in (5, 12, 28):
        lost = lost + np.clip((blur(h, reach / mm, wrap) - h) / reach, 0, 0.9)
    return 1 - 0.54 * np.clip(lost / 1.3, 0, 1)


# The arch tile ---------------------------------------------------------------
def tile():
    photo = cv2.imread(FULL + 'A47154.jpg', 0).astype(np.float32)
    # A first frame through five of the rosettes. The repeats correct it.
    roses = np.float32([[1687.3, 619.6], [1786.2, 590.5], [1886.3, 559.7], [1687.3, 778.5], [1786.2, 751.7]])
    grid = np.float32([[0, 0], [1, 0], [2, 0], [0, 1], [1, 1]]) * [P, Q] + [120, 1300]
    M = cv2.findHomography(roses, grid)[0]
    band = np.float32([[55, 1235], [260, 1215], [430, 1150], [600, 1040], [760, 870], [850, 715],
                       [1100, 640], [1140, 860], [560, 1480], [560, 1740], [55, 1720]])
    seen = np.zeros(photo.shape, np.uint8)
    cv2.fillPoly(seen, [cv2.perspectiveTransform(band[None], np.linalg.inv(M))[0].astype(np.int32)], 255)
    cv2.rectangle(seen, (2013, 325), (2034, 419), 0, -1)  # green scratch on the plate
    fine = cv2.GaussianBlur(photo, (0, 0), 1.6)
    fine -= cv2.GaussianBlur(fine, (0, 0), 14)
    frame = lambda c, r, k=1, p=0: np.array([[k, 0, -(25 + c * P) * k + p], [0, k, -(1200 + r * Q) * k + p], [0, 0, 1.0]])
    cells = [(c, r) for c in range(6) for r in range(-2, 2)]
    use = {(0, 0), (1, 0), (0, 1), (1, 1)}
    for turn in range(6):
        total, weight = np.zeros((Q, P), np.float32), np.zeros((Q, P), np.float32)
        get = lambda q, c, r, how: cv2.warpPerspective(q, frame(c, r) @ M, (P, Q), flags=how)
        for c, r in use:
            m = get(seen, c, r, cv2.INTER_NEAREST) > 0
            total += get(fine, c, r, cv2.INTER_CUBIC) * m
            weight += m
        mean, here, there, use = total / np.maximum(weight, 1), [], [], set()
        reach = 14 if turn < 3 else 8
        for c, r in cells:
            m, q = get(seen, c, r, cv2.INTER_NEAREST) > 0, get(fine, c, r, cv2.INTER_CUBIC)
            if m.mean() < 0.3:
                continue
            found = 0
            for y in range(0, Q - 64, 49):
                for x in range(0, P - 64, 41):
                    y0, x0 = max(y - reach, 0), max(x - reach, 0)
                    y1, x1 = min(y + 65 + reach, Q), min(x + 65 + reach, P)
                    if m[y0:y1, x0:x1].mean() < 0.97 or weight[y : y + 65, x : x + 65].min() < 1:
                        continue
                    score = cv2.matchTemplate(q[y0:y1, x0:x1], mean[y : y + 65, x : x + 65], cv2.TM_CCOEFF_NORMED)
                    _, best, _, at = cv2.minMaxLoc(score)
                    if best < 0.38:
                        continue
                    corner = np.float32([25 + c * P + 32, 1200 + r * Q + 32])
                    spot = np.float32([[corner + [at[0] + x0, at[1] + y0]]])
                    here.append(cv2.perspectiveTransform(spot, np.linalg.inv(M))[0, 0])
                    there.append(corner + [x, y])
                    found += 1
            if np.corrcoef(q[m], mean[m])[0, 1] > 0.3 or found >= 4:
                use.add((c, r))
        M = cv2.findHomography(np.float32(here), np.float32(there), cv2.RANSAC, 4)[0]
    m = (seen > 0).astype(np.float32)
    level = photo / np.maximum(cv2.GaussianBlur(photo * m, (0, 0), 45) / np.maximum(cv2.GaussianBlur(m, (0, 0), 45), 0.05), 1)
    pad, size = 30, (W + 60, H + 60)
    copies, seen = [], cv2.erode(seen, np.ones((7, 7)))
    for c, r in [(c, r) for c in range(-1, 5) for r in range(-1, 3)]:
        F = frame(c, r, K, pad) @ M
        m = cv2.warpPerspective(seen, F, size, flags=cv2.INTER_NEAREST) > 0
        if m.mean() > 0.12:
            copies.append(((c, r), cv2.warpPerspective(level, F, size, flags=cv2.INTER_CUBIC), m))
    y, x = np.mgrid[0 : size[1], 0 : size[0]].astype(np.float32)
    into = ((y - pad) % H).astype(int), ((x - pad) % W).astype(int)

    def fold(items):
        total, weight = np.zeros((H, W), np.float32), np.zeros((H, W), np.float32)
        for q, m in items:
            soft = cv2.GaussianBlur(cv2.erode(m.astype(np.uint8), np.ones((9, 9))).astype(np.float32), (0, 0), 6) * m
            np.add.at(total, into, q * soft)
            np.add.at(weight, into, soft)
        return total / np.maximum(weight, 1e-3)

    first = {(0, 0), (0, 1), (1, 0), (1, 1), (2, 0)}
    mean = fold([(q, m) for k, q, m in copies if k in first])
    flow = cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM)
    grey = lambda q: np.clip((cv2.GaussianBlur(q, (0, 0), 2.5) - 0.6) * 230, 0, 255).astype(np.uint8)
    for _ in range(4):
        ref, kept = np.pad(mean, pad, mode='wrap'), []
        for k, q, m in copies:
            f = flow.calc(grey(ref), grey(np.where(m, q, ref)), None)
            w = np.maximum(cv2.GaussianBlur(m.astype(np.float32), (0, 0), 28), 0.05)
            fx, fy = (cv2.GaussianBlur(f[..., i] * m, (0, 0), 28) / w for i in (0, 1))
            q = cv2.remap(q, x + fx, y + fy, cv2.INTER_CUBIC)
            m = cv2.remap(m.astype(np.float32), x + fx, y + fy, cv2.INTER_LINEAR) > 0.99
            a, b = cv2.GaussianBlur(q, (0, 0), 4)[m], cv2.GaussianBlur(ref, (0, 0), 4)[m]
            if np.corrcoef(a, b)[0, 1] > 0.72:
                kept.append((q, m))
        mean = fold(kept)
    print('arch tile from', len(kept), 'copies')
    # Take out what is left of the light across the wall, face by face.
    face = (blur(mean, 2, True) > 0.9 * np.median(mean)).astype(np.float32)
    tone = mean / (blur(mean * face, 22, True) / np.maximum(blur(face, 22, True), 0.05))
    tone = along(tone, 21, True)
    mm = TILE[0] / W
    # Shading along the light, from the upper left. Straight across it nothing shows.
    s = np.clip(blur(tone, 2, True) - 1, -0.22, 0.22)
    fy, fx = 2 * np.pi * np.fft.fftfreq(H)[:, None], 2 * np.pi * np.fft.fftfreq(W)[None]
    r = np.hypot(fx, fy)
    r[0, 0] = 1
    k = -1j * (fx + fy) / r / np.sqrt(2)
    form = np.real(np.fft.ifft2(np.fft.fft2(-s) * np.conj(k) / (abs(k) ** 2 + 0.25) / r * (1 - np.exp(-((r * 260 / 2 / np.pi) ** 2)))))
    form *= 7 / np.ptp(np.percentile(form, [3, 97]))
    # Fine lines are lighter than the broad shadows, so look at both scales.
    soft = blur(tone, 1.6, True)
    # The outlines are thin and often faint, so follow each line along its length.
    line = along(valley(tone, 3.5, True), 31, True)
    dark = np.maximum(0.925 - soft, 3 * line - 0.055)
    h = 0.35 * form + chisel(dark, 0, mm, 24, 11, 260, 3, True)
    grain = np.clip(tone / blur(tone, 5, True), 0.9, 1.08)
    return h, crease(h, mm, True) * grain


# The hanging panel -----------------------------------------------------------
PAD, WIDE, TALL, MM = 40, 480, 1402, 2.0
HEAD = 106, 60  # row of the head at the axis, and its rise to the corners
# Lower outline, as share of the half width and row.
FOOT = np.array([[1.0, 1036], [0.83, 1070], [0.62, 1135], [0.42, 1215], [0.25, 1300], [0.12, 1380], [0.03, 1436], [0, 1448]])


def drop():
    rol, kahn = (cv2.imread(FULL + n, 0).astype(np.float32) for n in ('753.jpg', 'A47154.jpg'))
    # Corners of the head and shoulders, clockwise from the upper left.
    views = [
        (rol, [[3603.2, 1855.0], [3816.4, 1858.7], [3807.9, 2269.0], [3593.2, 2275.3]], 2),
        (rol, [[5020.7, 1934.5], [5198.8, 1936.7], [5189.4, 2339.8], [5008.2, 2337.6]], 2),
        (kahn, [[1463.0, 610.0], [1541.0, 580.0], [1541.0, 872.5], [1463.0, 883.7]], 3.2),
    ]
    size = (WIDE + 2 * PAD, TALL + 2 * PAD)
    frame = np.float32([[0, 0], [WIDE, 0], [WIDE, 1000], [0, 1000]]) + PAD
    even = []
    for photo, quad, s in views:
        q = cv2.warpPerspective(photo, cv2.getPerspectiveTransform(np.float32(quad), frame), size, flags=cv2.INTER_CUBIC)
        q = blur(q, s)
        flat = q - blur(q, 70)
        even.append(flat / np.sqrt(blur(flat**2, 110)))
    y, x = np.mgrid[0 : size[1], 0 : size[0]].astype(np.float32)
    mid = (size[0] - 1) / 2
    u = abs(x - mid) / (WIDE / 2 - 2)
    head, foot = HEAD[0] - HEAD[1] * u**2, np.interp(u, FOOT[::-1, 0], FOOT[::-1, 1])
    inside = ((u < 1) & (y > head) & (y < foot)).astype(np.float32)
    clear = inside * (y < 960)  # the hats begin below
    flow = cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM)
    flow.setFinestScale(2)
    grey = lambda q: np.clip(128 + 45 * blur(q, 4), 0, 255).astype(np.uint8)

    def fit(ref, q, m):
        f, w = flow.calc(grey(ref), grey(q), None), np.maximum(blur(m, 45), 0.03)
        fx, fy = (blur(f[..., i] * m, 45) / w for i in (0, 1))
        q = cv2.remap(q, x + fx, y + fy, cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
        print('panel agrees', np.corrcoef(blur(q, 5)[m > 0.5], blur(ref, 5)[m > 0.5])[0, 1].round(2))
        return q

    mean, soft = even[2], blur(clear, 25)
    for _ in range(3):
        ref = (mean + mean[:, ::-1]) / 2
        a, b, c = fit(ref, even[0], clear), fit(ref, even[1], clear), fit(ref, even[2], inside)
        mean = c * (1 - 0.45 * soft) + (0.22 * a + 0.23 * b) * soft
    q = 0.6 * mean + 0.4 * c
    q = along((q + q[:, ::-1]) / 2, 25)
    inn = cv2.distanceTransform(inside.astype(np.uint8), cv2.DIST_L2, 5) * MM
    keep = (inn > 7).astype(np.float32)  # leave out the shadow round the panel
    q = np.where(keep > 0, q, 0.6)
    b = blur(q, 2)
    # The stems lie side by side with only a thin dark line between them.
    line = along(valley(along(q, 41), 6), 41)

    dark = np.maximum(-b - 0.6, 2 * line - 0.3)
    h = chisel(dark, 0, MM, 20, 8, 500, 4) + 3.5 * np.clip(blur(q, 5), -1, 1.5)
    fillet = np.sqrt(np.clip(1 - abs(inn - 9) / 9, 0, 1)) * 5
    h = np.maximum(h, -20) * np.clip((inn - 12) / 10, 0, 1) + fillet
    h = blur((h + h[:, ::-1]) / 2, 0.7) + 22
    crop = np.s_[PAD : PAD + TALL + 14, PAD : PAD + WIDE]
    tone = crease(h, MM) * (1 + np.clip(q - b, -1, 1) * 0.06)
    return h[crop], tone[crop].astype(np.float32)


def maps(name, h, tone, mmx, mmy, wrap):
    z = np.pad(h, 2, mode='wrap' if wrap else 'edge')
    gy, gx = np.gradient(z)
    n = np.dstack([-gx / mmx, gy / mmy, np.ones_like(z)])[2:-2, 2:-2]
    n /= np.linalg.norm(n, axis=2, keepdims=True)
    save = lambda q, kind: Image.fromarray(q).save(f'public/sculpture/{name}-{kind}.webp', quality=92, method=6)
    side = [1024, 1024] if wrap else [512, 1536]
    n = cv2.resize(n.astype(np.float32), side, interpolation=cv2.INTER_AREA if side[0] < h.shape[1] else cv2.INTER_CUBIC)
    n /= np.linalg.norm(n, axis=2, keepdims=True)
    save(np.round((n * 0.5 + 0.5) * 255).astype(np.uint8), 'normal')
    t = cv2.resize(tone, side, interpolation=cv2.INTER_CUBIC)
    save(np.round(np.clip(t / 1.25, 0, 1) * 255).astype(np.uint8), 'shade')
    return n


def rake(h, mmx, mmy, light=(-0.45, 0.6, 0.66)):
    gy, gx = np.gradient(h)
    v = np.dstack([-gx / mmx, gy / mmy, np.ones_like(h)])
    v /= np.linalg.norm(v, axis=2, keepdims=True)
    return np.clip(v @ np.array(light), 0, 1) ** (1 / 2.2) * 235


if __name__ == '__main__':
    arch, arch_tone = tile()
    panel, panel_tone = drop()
    maps('arch', arch, arch_tone, TILE[0] / W, TILE[1] / H, True)
    maps('pier', panel, panel_tone, MM, MM, False)
    text = ''
    for name, h, nx, ny in (('arch', arch, 96, 96), ('pier', panel, 120, 354)):
        low, high = np.percentile(h, [0.2, 99.8])
        h = np.clip(h, low, high) - low
        if name == 'arch':
            g = blur(h, 3, True)
            yy, xx = np.mgrid[0:ny, 0:nx].astype(np.float32)
            g = cv2.remap(np.pad(g, ((0, 9), (0, 9)), mode='wrap'), xx * W / nx, yy * H / ny, cv2.INTER_LINEAR)
        else:
            low = 0
            g = cv2.resize(blur(h, 2), (nx + 1, ny + 1), interpolation=cv2.INTER_AREA)
        unit = float(g.max()) / 255
        data = base64.b64encode(np.round(g / unit).astype(np.uint8).tobytes()).decode()
        text += (
            f'// {g.shape[1]} by {g.shape[0]} heights, row by row from the upper left.\n'
            f'export const {name}Unit = {unit:.5f} // millimetres\n'
            f"export const {name}Heights =\n  '{data}'\n"
        )
    open('src/bridgeCasts.ts', 'w').write(
        '// The two stucco casts of the bridge shops, solved from A47154 and Rol 753 by\n'
        '// tools/sculpture/bridge_casts.py. One byte per point.\n' + text)
    if len(sys.argv) > 1:
        up = lambda q: cv2.copyMakeBorder(q, 0, 2 * H - q.shape[0], 0, 0, cv2.BORDER_CONSTANT)
        sheet = [np.tile(np.clip(arch_tone * 170, 0, 255), (2, 1)), rake(np.tile(arch, (2, 1)), TILE[0] / W, TILE[1] / H),
                 up(np.clip(panel_tone * 170, 0, 255)), up(rake(panel, MM, MM))]
        cv2.imwrite(sys.argv[1], np.hstack(sheet).astype(np.uint8))
