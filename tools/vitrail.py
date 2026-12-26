"""Windows, linings and light of the Pavillon du Vitrail (plot 53).

    python3 tools/vitrail.py windows   # copy each window from its plates
    python3 tools/vitrail.py surfaces  # dark lining and floor
    python3 tools/vitrail.py light     # trace the hall from src/places/vitrail/plan.ts

Plates are the museum's 2048 px scans, kept in the project folder kahn-full.
Each window is the photograph itself, squared up. Two exposures of one window
are lined up and averaged, which clears the grain and sharpens nothing.
"""

import json
import os
import subprocess
import sys

import cv2
import numpy as np

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PLATES = os.environ.get("PLATES", "/mnt/project-files/kahn-full")
OUT = os.path.join(HERE, "public/paintings/")

# Corners of the glass on each plate, clockwise from top left, and the
# finished size in pixels. The first plate gives the tones.
WINDOWS = {
    "peche": {
        "size": (1024, 1828),
        "plates": {
            "A47240S": [[290, 150], [1159, 150], [1181, 1717], [293, 1720]],
            "A47241S": [[270, 163], [1134, 163], [1151, 1722], [270, 1723]],
        },
        # Cards pinned on the lit cloth below, and the painted label beside the
        # glass: left, right, foot and head in metres from its lower left corner.
        "metres": (1.9, 3.39),
        "notes": {"cards": (-0.4, 2.47, -0.465, -0.012), "label": (2.0, 2.535, 0.07, 0.235)},
        "bars": {"x": [0.292, 0.712], "y": [0.062, 0.208, 0.365, 0.523, 0.681, 0.9]},
        # Pixels of the strip: every card, a bare piece, the card cut by the plate.
        "cards": [(85, 0, 296, 172), (612, 0, 770, 226), (794, 0, 1097, 202), (1124, 0, 1325, 165)],
        "bare": (300, 20, 600, 205),
        "clean": 200,
        "cut": [(612, 0, 770, 273)],
    },
    # The left and right thirds end lower than the middle one, so the corners
    # carry the line of the middle head out to both sides.
    "assomption": {
        "size": (1240, 1418),
        "metres": (2.86, 3.27),
        "plates": {
            "A47239S": [[105, 218], [1406, 297], [1420, 1762], [83, 1763]],
            "A47238S": [[104, 219], [1402, 294], [1427, 1757], [90, 1762]],
        },
        "notes": {"cards": (0.02, 2.95, -0.42, -0.02)},
        "cards": [(322, 0, 548, 186), (582, 0, 808, 200), (836, 0, 1062, 186)],
        "stains": [(1395, 130, 1465, 200)],
        "bare": (1200, 20, 1390, 130),
        "clean": 125,
        "dye": [(280, 252, 27)],
        "wall": [(0.249, 0.352, 1, 0), (0.645, 0.748, 1, 0), (0, 0.3, 1, 0.848), (0.7, 1, 1, 0.848)],
    },
    "mer": {
        "size": (1160, 1541),
        "metres": (2.4, 3.19),
        "bars": {"x": [0.195, 0.397, 0.603, 0.804], "y": [0.248, 0.501, 0.754]},
        "dye": [(28, 168, 26), (351, 448, 17), (970, 226, 20)],
        "plates": {
            "A47229S": [[239, 217], [1375, 262], [1360, 1750], [201, 1737]],
            "A47227S": [[260, 385], [1227, 398], [1218, 1662], [250, 1662]],
        },
    },
    "titania": {
        "size": (1760, 1080),
        "metres": (3.77, 2.31),
        "bars": {"x": [0.189, 0.382, 0.623, 0.812], "y": [0.363, 0.727]},
        "plates": {
            "A47232S": [[75, 240], [1822, 237], [1845, 1308], [66, 1312]],
            "A47233S": [[87, 220], [1842, 218], [1855, 1290], [68, 1290]],
        },
        "notes": {"name": (1.3, 2.68, 2.36, 2.59)},
    },
}
decode = lambda i: (np.asarray(i, np.float32) / 255) ** 2.2
encode = lambda v: (np.clip(v, 0, 1) ** (1 / 2.2) * 255 + 0.5).astype(np.uint8)


def save(name, picture, quality=92):
    cv2.imwrite(OUT + name + ".webp", picture, [cv2.IMWRITE_WEBP_QUALITY, quality])
    print(name, picture.shape[1], "x", picture.shape[0], os.path.getsize(OUT + name + ".webp") // 1024, "KB")


def tilts(name, picture):
    """How each piece of glass leans in its lead, in red and green.

    Pieces are what the dark lines of the picture close off. The lean is our own:
    no plate can show it. It decides which bit of sky or quay lights a piece.
    """
    g = cv2.cvtColor(picture, cv2.COLOR_BGR2GRAY).astype(np.float32)
    k = 640 / picture.shape[1]
    lead = g < 0.55 * cv2.GaussianBlur(g, (0, 0), 14 / 1024 * picture.shape[1]) + 4
    pieces = cv2.erode((~lead).astype(np.uint8), np.ones((3, 3), np.uint8))
    n, label = cv2.connectedComponents(pieces, connectivity=4)
    r = np.random.default_rng(len(name))
    lean = r.normal(size=(n, 2)).astype(np.float32) * 0.4
    lean[0] = 0
    v = lean[label]
    held = (label > 0).astype(np.float32)
    # Leads take the lean of what lies beside them, so no edge shows.
    near = cv2.GaussianBlur(v, (0, 0), 5) / (cv2.GaussianBlur(held, (0, 0), 5)[..., None] + 1e-3)
    v = np.where(held[..., None] > 0, v, near)
    # Hand-made glass is wavy as well.
    H, W = g.shape
    wave = [cv2.resize(r.normal(size=(H // 60 + 2, W // 60 + 2)).astype(np.float32), (W, H), interpolation=cv2.INTER_CUBIC) for _ in "xy"]
    v = v + 0.22 * np.dstack(wave)
    v = cv2.resize(v, None, fx=k, fy=k, interpolation=cv2.INTER_AREA)
    out = np.full((*v.shape[:2], 3), 128, np.uint8)
    out[..., 1:] = np.clip(v[..., ::-1] * 110 + 128, 0, 255)
    save("vitrail-" + name + "-lean", out, 90)


def trace(picture, w):
    """Where the iron bars really run: they lean a little. In metres."""
    H, W = picture.shape[:2]
    mw, mh = w["metres"]
    g = cv2.GaussianBlur(cv2.cvtColor(picture, cv2.COLOR_BGR2GRAY).astype(np.float32), (0, 0), 1.5)
    out = {}
    for axis, along, across, size, length in (("y", W, H, mh, mw), ("x", H, W, mw, mh)):
        rows = g if axis == "y" else g.T
        out[axis], lean = [], 0.0
        for f in w["bars"][axis]:
            mid = (1 - f if axis == "y" else f) * across
            reach = round(0.022 / size * across)
            lo = max(0, round(mid) - reach)
            points = []
            for i in range(13):
                a, b = int(i / 13 * along), int((i + 1) / 13 * along)
                # Glass is bright beside the bar for most of its way.
                strip = np.percentile(rows[lo : round(mid) + reach + 1, a:b], 80, axis=1)
                weight = np.clip(np.median(strip) - strip, 0, None) ** 2
                if weight.sum() > 25:
                    points.append(((i + 0.5) / 13, (lo + (weight * np.arange(len(strip))).sum() / weight.sum()) / across))
            t, v = np.array(points).T
            # The straight line that most of the sightings agree on.
            best, fit = 0, (0.0, float(np.median(v)))
            for m in range(len(t)):
                for q in range(m):
                    slope = (v[m] - v[q]) / (t[m] - t[q])
                    held = np.abs(v[m] + slope * (t - t[m]) - v) * size < 0.004
                    if abs(slope) * size < 0.014 and abs(t[m] - t[q]) > 0.3 and held.sum() > best:
                        best, fit = held.sum(), np.polyfit(t[held], v[held], 1)
            if best < 7:  # too few: level with the bar before it
                fit = (lean, float(np.median(v)) - lean / 2)
            lean = fit[0]
            line = np.polyval(fit, np.linspace(0, 1, 5))
            out[axis].append([round(float((1 - q if axis == "y" else q) * size), 4) for q in line])
            print(axis, f, "agreed by", best, "of", len(points), "lean mm", round(float(np.ptp(line)) * size * 1000, 1))
    return out


def cloth(name, strip, w, l, r, lo, hi):
    """The whole lit cloth of a wall. The plate shows its upper middle part.

    The rest goes on in the same tones and dies away from the light, with the
    texture of a bare piece. A card that the plate cuts off gets a plain foot.
    """
    k, wide, tall = 380, 5.2, 0.86
    W, H = round(k * wide), round(k * tall)
    left = w["metres"][0] / 2 - wide / 2
    s = cv2.resize(decode(strip), (round((r - l) * k), round((hi - lo) * k)), interpolation=cv2.INTER_AREA)
    x0, y0 = round((l - left) * k), round((-0.01 - hi) * k)
    y0 = max(0, y0)
    known = np.zeros((H, W), np.float32)
    v = np.zeros((H, W, 3), np.float32)
    h_, w_ = s.shape[:2]
    v[y0 : y0 + h_, x0 : x0 + w_] = s
    known[y0 : y0 + h_, x0 : x0 + w_] = 1
    f = k / 500
    # Lower down the plate darkens towards its edge. Only cards count there.
    known[y0 + int(w["clean"] * f) :] = 0
    bare = known.copy()
    seen = known.copy()
    box = lambda q: (slice(y0 + int(q[1] * f), y0 + int(q[3] * f)), slice(x0 + int(q[0] * f), x0 + int(q[2] * f)))
    for q in w.get("cards", []):
        bare[box(q)] = 0
        seen[box(q)] = 1
    for q in w.get("stains", []):
        bare[box(q)] = seen[box(q)] = 0
    # Broad tones, carried outward from the bare cloth.
    tone, weight = np.zeros_like(v), np.zeros((H, W, 1), np.float32)
    for sigma in (10, 22, 48, 100, 210):
        small = cv2.resize(np.dstack([v * bare[..., None], bare]), None, fx=0.25, fy=0.25, interpolation=cv2.INTER_AREA)
        b = cv2.resize(cv2.GaussianBlur(small, (0, 0), sigma / 4), (W, H), interpolation=cv2.INTER_LINEAR)
        part = np.clip(b[..., 3:] * 3, 0, 1) * (1 - weight)
        tone += part * b[..., :3] / (b[..., 3:] + 1e-4)
        weight += part
    tone = tone / (weight + 1e-4)
    a, b, c, d = [int(q * f) for q in w["bare"]]
    patch = s[b:d, a:c]
    grain = np.clip(patch / cv2.GaussianBlur(patch, (0, 0), 7), 0.88, 1.12)
    grain = np.vstack([grain, grain[::-1]])
    grain = np.hstack([grain, grain[:, ::-1]])
    grain = np.tile(grain, (H // grain.shape[0] + 1, W // grain.shape[1] + 1, 1))[:H, :W]
    r_ = np.random.default_rng(4)
    for cell, depth in ((90, 0.07), (34, 0.035)):
        uneven = r_.normal(size=(H // cell + 2, W // cell + 2)).astype(np.float32)
        grain = grain * (1 + depth * cv2.resize(uneven, (W, H), interpolation=cv2.INTER_CUBIC))[..., None]
    y, x = np.mgrid[0:H, 0:W].astype(np.float32)
    side = np.maximum(0, np.maximum(x0 - x, x - x0 - w_)) / k
    down = np.maximum(0, y - y0 - h_) / k
    fall = 0.1 + 0.9 * np.exp(-((side / 0.75) ** 2) - (down / 0.42) ** 2)
    fill = tone * grain * fall[..., None]
    soft = cv2.GaussianBlur(cv2.erode(seen, np.ones((9, 9), np.uint8), borderValue=1), (0, 0), 3)[..., None]
    out = v * soft + fill * (1 - soft)
    for q in w.get("cut", []):  # mount and foot of a card that runs out of the plate
        ys, xs = box(q)
        # It ends as it begins: the frame and mount of its own head, turned over.
        foot = ys.stop - (y0 + h_ - 4)
        head = out[y0 + 2 : y0 + 2 + foot, xs][::-1]
        level = lambda y: np.median(v[y : y + 14, xs.start + 3 : xs.start + 8]) + np.median(v[y : y + 14, xs.stop - 8 : xs.stop - 3])
        out[y0 + h_ - 4 : ys.stop, xs] = head * np.clip(level(y0 + h_ - 20) / level(y0 + 8), 0.6, 1.4)
    sheets = out.copy()
    # Each card is drawn again as a sheet of its own, a little off the cloth.
    dark = np.zeros((H, W), np.float32)
    for q in w.get("cards", []):
        whole = next((c for c in w.get("cut", []) if c[0] == q[0]), q)
        dark[box(whole)] = 1
    dark = np.roll(cv2.GaussianBlur(dark, (0, 0), 3.2), (5, 2), (0, 1))
    out *= 1 - 0.5 * dark[..., None]
    # The cloth's own weave, which the plate is too coarse to show.
    weave = r_.normal(size=(H, W)).astype(np.float32)
    weave = cv2.GaussianBlur(weave, (0, 0), 2.2, sigmaY=0.5) + cv2.GaussianBlur(weave[::-1], (0, 0), 0.5, sigmaY=2.2)
    out *= 1 + 0.05 * (weave / weave.std())[..., None]
    # A turned hem along the foot.
    out[-9:-7] *= 0.62
    out[-7:] *= 0.9
    for q in w.get("cards", []):
        whole = next((c for c in w.get("cut", []) if c[0] == q[0]), q)
        out[box(whole)] = sheets[box(whole)]
    save("vitrail-" + name + "-cloth", encode(np.clip(out, 0, 1)))


def windows():
    traced = {}
    for name, w in WINDOWS.items():
        W, H = w["size"]
        frame = np.float32([[0, 0], [W, 0], [W, H], [0, H]])
        views = []
        for plate, corners in w["plates"].items():
            i = cv2.imread(os.path.join(PLATES, plate + ".jpg"))
            m = cv2.getPerspectiveTransform(np.float32(corners), frame)
            views.append(cv2.warpPerspective(i, m, (W, H), flags=cv2.INTER_LANCZOS4))
        grey = lambda i: cv2.GaussianBlur(cv2.cvtColor(i, cv2.COLOR_BGR2GRAY), (0, 0), 2).astype(np.float32) / 255
        first = np.log(decode(views[0]) + 0.004)
        total = first.copy()
        for v in views[1:]:
            fit, m = cv2.findTransformECC(
                grey(views[0]) ** 0.5, grey(v) ** 0.5, np.eye(3, dtype=np.float32), cv2.MOTION_HOMOGRAPHY, (3, 120, 1e-6), None, 5
            )
            print(name, "plates agree to", round(fit, 3))
            v = cv2.warpPerspective(v, m, (W, H), flags=cv2.INTER_LANCZOS4 | cv2.WARP_INVERSE_MAP)
            l = np.log(decode(v) + 0.004)
            for c in range(3):  # the paler exposure takes the tones of the first
                x, y = np.sort(l[..., c].ravel()), np.sort(first[..., c].ravel())
                s = np.linspace(0, x.size - 1, 256).astype(int)
                l[..., c] = np.interp(l[..., c], x[s], y[s])
            total += l
        out = encode(np.exp(total / len(views)) - 0.004)
        # The plate's veil lifts its blacks. Lead lets no light through.
        out = cv2.fastNlMeansDenoisingColored(out, None, 3, 8, 5, 15)
        v = decode(out)
        veil = np.percentile(v.reshape(-1, 3), 2, axis=0)
        veil = veil * 0.75
        v = np.clip(v - veil, 0, None) / (np.percentile(v, 99.7) - veil.mean())
        # Between and above separate lights the plate shows the dark lining.
        for l, r, hi, lo in w.get("wall", []):
            m = np.zeros((H, W), np.float32)
            m[round((1 - hi) * H) : round((1 - lo) * H), round(l * W) : round(r * W)] = 1
            m = cv2.GaussianBlur(m, (0, 0), 1.2)[..., None]
            v = v * (1 - m) + np.minimum(v * 0.2, 0.008) * m
        v = encode(v * 0.95)
        # Spots of raw dye on the plate, not on the glass, found by eye.
        spots = np.zeros((H, W), np.uint8)
        for x, y, r in w.get("dye", []):
            cv2.circle(spots, (x, y), r, 255, -1)
        # Only their colour is replaced. The drawing under them stays.
        lab = cv2.cvtColor(v, cv2.COLOR_BGR2LAB)
        lab[..., 1:] = np.dstack([cv2.inpaint(c, spots, 5, cv2.INPAINT_TELEA) for c in cv2.split(lab)[1:]])
        v = np.where(spots[..., None] > 0, cv2.cvtColor(lab, cv2.COLOR_LAB2BGR), v)
        tilts(name, v)
        if "bars" in w:
            traced[name] = trace(v, w)
        save("vitrail-" + name, v)
        for note, (l, r, lo, hi) in w.get("notes", {}).items():
            plate, corners = next(iter(w["plates"].items()))
            k = 500
            to = np.float32([[0, 0], [w["metres"][0], 0], w["metres"], [0, w["metres"][1]]])
            to = np.float32([[(x - l) * k, (y - w["metres"][1] + hi) * k] for x, y in to])
            i = cv2.imread(os.path.join(PLATES, plate + ".jpg"))
            m = cv2.getPerspectiveTransform(np.float32(corners), to)
            i = cv2.warpPerspective(i, m, (round((r - l) * k), round((hi - lo) * k)), flags=cv2.INTER_LANCZOS4)
            i = cv2.fastNlMeansDenoisingColored(i, None, 4, 9, 5, 15)
            v = np.clip(decode(i) - veil, 0, None) * 1.1
            if note != "cards":  # white letters on a dark board
                ground = np.percentile(v.mean(-1), 72)
                v = np.clip(v - ground, 0, None) + 0.006
            i = encode(v)
            # Card and cloth are one quiet colour. What speckles them is dye.
            lab = cv2.cvtColor(i, cv2.COLOR_BGR2LAB)
            lab[..., 1:] = cv2.GaussianBlur(cv2.medianBlur(lab, 31), (0, 0), 9)[..., 1:]
            i = cv2.cvtColor(lab, cv2.COLOR_LAB2BGR)
            if note == "cards":
                cloth(name, i, w, l, r, lo, hi)
            else:
                # The paint alone. It stands on the lining itself.
                white = cv2.cvtColor(i, cv2.COLOR_BGR2GRAY).astype(np.float32) / 255
                paint = np.clip((white - 0.3) / 0.4, 0, 1)
                save("vitrail-" + name + "-" + note, cv2.merge([encode(paint)] * 3))
    with open(os.path.join(HERE, "src/places/vitrail/bars.json"), "w") as f:
        json.dump(traced, f)
        f.write("\n")


def surfaces():
    r = np.random.default_rng(53)

    def cloud(n, cell, seed_scale=1.0):
        k = max(2, n // cell)
        g = r.normal(size=(k, k)).astype(np.float32)
        g = np.pad(g, 2, mode="wrap")
        big = cv2.resize(g, None, fx=n / k, fy=n / k, interpolation=cv2.INTER_CUBIC)
        o = int(2 * n / k)
        return big[o : o + n, o : o + n] * seed_scale

    # The lining seen in the plates: panes 12.7 by 20.6 cm, blackened, in thin
    # leads. One tile holds 8 by 5 of them.
    n = 1024
    v = 0.17 * np.ones((n, n), np.float32)
    ys = [round(i * n / 5) for i in range(6)]
    for i in range(5):
        for j in range(8):
            q = (slice(ys[i], ys[i + 1]), slice(j * 128, j * 128 + 128))
            uneven = 0.06 * cloud(n, 70)[q] + 0.035 * cloud(n, 18)[q] + 0.02 * cloud(n, 5)[q]
            v[q] *= (1 + 0.055 * r.normal()) * (1 + uneven)
            # Black gathers along the leads.
            h, w = v[q].shape
            y, x = np.mgrid[0:h, 0:w]
            edge = np.minimum(np.minimum(x, w - 1 - x), np.minimum(y, h - 1 - y))
            v[q] *= 1 - 0.15 * np.exp(-edge / 5.0)
    v *= 1 + 0.045 * r.normal(size=(n, n))
    lines = np.ones((n, n), np.float32)
    for k in range(8):
        for d, q in ((-2, 0.8), (-1, 0.5), (0, 0.42), (1, 0.7), (2, 1.08)):
            lines[:, (k * 128 + d) % n] *= q
    for k in ys[:5]:
        for d, q in ((-2, 0.8), (-1, 0.5), (0, 0.42), (1, 0.7), (2, 1.08)):
            lines[(k + d) % n] *= q
    v *= lines
    save("vitrail-lining", encode(v[..., None] * np.float32([0.78, 0.93, 1.12])), 90)

    # The ceiling is a guess: dark distemper on boards 1.6 m across.
    v = 0.09 * (1 + 0.07 * cloud(n, 200) + 0.05 * cloud(n, 50) + 0.03 * r.normal(size=(n, n)))
    brush = cv2.GaussianBlur(r.normal(size=(n, n)).astype(np.float32), (0, 0), 40, sigmaY=2)
    v *= 1 + 0.05 * brush / brush.std()
    for d, q in ((-1, 0.6), (0, 0.35), (1, 0.6), (2, 1.1)):
        v[d % n] *= q
        v[:, d % n] *= q
    save("vitrail-ceiling", encode(v[..., None] * np.float32([0.82, 0.97, 1.07])), 88)

    # Plain leaded glass, 1.6 by 3.2 m, for windows whose makers' rights have
    # not run out: rolled cathedral glass in quarries, each pane its own pour.
    h, w = 1600, 800
    v = np.zeros((h, w, 3), np.float32)
    tints = np.float32([[0.24, 0.31, 0.27], [0.25, 0.30, 0.29], [0.22, 0.31, 0.30], [0.30, 0.31, 0.27], [0.20, 0.27, 0.24]])
    ripple = cv2.resize(cloud(n, 9), None, fx=1.6, fy=1.6, interpolation=cv2.INTER_CUBIC)[:h, :w]
    lead = np.zeros((h, w), np.float32)
    sky = np.linspace(1.15, 0.72, h, dtype=np.float32)[:, None, None]
    for i in range(16):
        for j in range(8):
            y, x = i * 100, j * 100
            pour = cv2.GaussianBlur(r.normal(size=(100, 100)).astype(np.float32), (0, 0), 16, sigmaY=5)
            pour /= pour.std()
            tone = tints[r.integers(5)] * (1 + 0.09 * r.normal())
            v[y : y + 100, x : x + 100] = tone * (1 + 0.07 * pour)[..., None]
            for _ in range(r.integers(3, 9)):  # seeds caught in the glass
                c = [int(q) for q in r.integers(6, 94, 2)]
                cv2.circle(v, (x + c[0], y + c[1]), 1, [float(q) * 1.35 for q in tone], -1, cv2.LINE_AA)
    v *= (1 + 0.05 * ripple)[..., None] * sky
    for k in range(17):  # leads sag a little, and swell where they are soldered
        y = [[x, round(k * 100 + 1.5 * r.normal())] for x in range(0, w + 1, 100)]
        cv2.polylines(lead, [np.int32(y)], False, 1, 7, cv2.LINE_AA)
    for k in range(9):
        x = [[round(k * 100 + 1.5 * r.normal()), y] for y in range(0, h + 1, 100)]
        cv2.polylines(lead, [np.int32(x)], False, 1, 7, cv2.LINE_AA)
    for k in range(17):
        for j in range(9):
            cv2.circle(lead, (j * 100, k * 100), 7, 1, -1, cv2.LINE_AA)
    lead = cv2.GaussianBlur(lead, (0, 0), 0.7)
    halo = cv2.GaussianBlur(lead, (0, 0), 7)
    v = encode(v * (1 - 0.35 * halo)[..., None] * (1 - 0.985 * lead)[..., None])
    save("vitrail-plain", v)
    tilts("plain", v)

    # Plain waxed boards, 13 cm wide. No plate shows the floor.
    v = np.zeros((n, n), np.float32)
    for i in range(12):
        a, b = i * n // 12, (i + 1) * n // 12
        grain = np.repeat(r.normal(size=(b - a, 1)), n, 1) * 0.05
        wave = cloud(n, 96)[a:b] * 0.05 + cv2.blur(r.normal(size=(b - a, n)).astype(np.float32), (91, 1)) * 0.7
        v[a:b] = 0.17 * (1 + 0.12 * r.normal()) * (1 + grain + wave)
        v[a : a + 2] *= 0.25
        cutx = r.integers(n)
        v[a:b, cutx : cutx + 2] *= 0.35
        for x in [cutx - 9, cutx + 10] + [q * n // 3 + 60 for q in range(3)]:
            for y in (a + 16, b - 16):  # two nails to every joist
                cv2.circle(v, (int(x) % n, y), 2, 0.05, -1, cv2.LINE_AA)
    v *= 1 + 0.08 * cloud(n, 256) + 0.05 * cloud(n, 40)
    for _ in range(70):  # scuffs
        x, y, t = *r.integers(20, n - 20, 2), r.uniform(-0.5, 0.5)
        end = (int(x + 18 * np.cos(t)), int(y + 18 * np.sin(t)))
        mark = np.zeros((n, n), np.float32)
        cv2.line(mark, (int(x), int(y)), end, 1, 1, cv2.LINE_AA)
        v *= 1 + r.uniform(-0.2, 0.18) * mark
    save("vitrail-floor", encode(v[..., None] * np.float32([0.5, 0.82, 1.18])), 88)


# The glass is shown at its tone on the plate times this, in the units of the
# scene. The open sky and the sun of the walk are then so much stronger.
DIM = 0.245
# The pictures of light go up to this, so that sun on the floor is not clipped.
RANGE = 2.0


def light():
    """Light of the hall from its windows, its doorways and the sun through them.

    Nothing else is added: a corner that no window reaches is left dark.
    """
    script = (
        "import('%s/src/places/vitrail/plan.ts').then(async m=>{const l=await import('%s/src/light/parisLight.ts');"
        "const s=l.parisLight('walk').sun;console.log(JSON.stringify({panels:m.panels.map(p=>({...p,door:m.isDoor(p)})),"
        "works:m.works,levels:m.levels,arm:m.arm,bearing:m.site.bearing,sun:[s.x,s.y,s.z]}))})" % (HERE, HERE)
    )
    d = json.loads(subprocess.run(["node", "-e", script], capture_output=True, text=True, check=True).stdout)
    a = np.float32([p["a"] for p in d["panels"]])
    b = np.float32([p["b"] for p in d["panels"]])
    L = np.linalg.norm(b - a, axis=1)
    e = (b - a) / L[:, None]
    inward = np.stack([e[:, 1], -e[:, 0]], 1)
    top = d["levels"]["ceiling"]
    t = np.radians(d["bearing"])
    sx, sy, sz = d["sun"]
    sun = np.float32([sx * np.cos(t) + sz * np.sin(t), sy, sz * np.cos(t) - sx * np.sin(t)])

    def clear(p, q):
        """True where nothing in the plan stands between p (n,2) and q (m,2)."""
        p = p[:, None, None]
        u = q[None, :, None] - p
        w = a[None, None] - p
        k = u[..., 0] * e[..., 1] - u[..., 1] * e[..., 0]
        k = np.where(np.abs(k) < 1e-6, 1e-6, k)
        s = (w[..., 0] * e[..., 1] - w[..., 1] * e[..., 0]) / k
        r = (w[..., 0] * u[..., 1] - w[..., 1] * u[..., 0]) / k
        return ~((s > 0.004) & (s < 0.985) & (r > 0) & (r < L)).any(-1)

    def gather(p, n, q, m, area, glow, lean=False):
        """Light at points p with normals n from patches q with normals m."""
        out = np.zeros((len(p), 3), np.float32)
        columns, col = np.unique(np.round(q[:, [0, 2]], 3), axis=0, return_inverse=True)
        col = col.ravel()
        for i in range(0, len(p), 400):
            P, N = p[i : i + 400], n[i : i + 400]
            v = q[None] - P[:, None]
            r2 = (v**2).sum(-1) + 0.02
            v /= np.sqrt(r2)[..., None]
            k = np.clip((v * N[:, None]).sum(-1), 0, None) * np.clip(-(v * m[None]).sum(-1), 0, None) / r2 / np.pi
            if lean:  # A window looks up at the sky and down at the shaded quay.
                k *= 0.5 + 0.9 * np.clip(v[..., 1], 0, None)
            k *= clear(P[:, [0, 2]], columns.astype(np.float32))[:, col]
            out[i : i + 400] += (k * area[None]) @ glow
        return out

    # Emitters: the windows, and the open doorways with daylight behind them.
    Q, M, A, G, beams = [], [], [], [], []
    for w in d["works"]:
        i = w["wall"]
        pic = decode(cv2.imread(OUT + "vitrail-" + w.get("glass", w["name"]) + ".webp"))
        nx, ny = 10, 18
        small = cv2.resize(pic, (nx, ny), interpolation=cv2.INTER_AREA)
        mid = (a[i] + b[i]) / 2
        for y in range(ny):
            for x in range(nx):
                u = ((x + 0.5) / nx - 0.5) * w["w"]
                p = mid - e[i] * u + inward[i] * 0.25
                Q.append([p[0], w["foot"] + w["h"] * (1 - (y + 0.5) / ny), p[1]])
                M.append([inward[i][0], 0, inward[i][1]])
                A.append(w["w"] * w["h"] / nx / ny)
                G.append(small[y, x])
        if w.get("cloth"):  # the lit cloth below shines on the floor
            low = cv2.resize(decode(cv2.imread(OUT + "vitrail-" + w["name"] + "-cloth.webp")), (12, 2), interpolation=cv2.INTER_AREA)
            for y in range(2):
                for x in range(1, 11):
                    p = mid - e[i] * ((x + 0.5) / 12 - 0.5) * 5.2 + inward[i] * 0.26
                    Q.append([p[0], w["foot"] - 0.86 * (y + 0.5) / 2, p[1]])
                    M.append([inward[i][0], 0, inward[i][1]])
                    A.append(5.2 / 12 * 0.43)
                    G.append(low[y, x])
        # Softened copies, half size, for sun that has travelled further.
        half = cv2.resize(pic, None, fx=0.5, fy=0.5, interpolation=cv2.INTER_AREA)
        pad = half.shape[0] // 2
        wide = cv2.copyMakeBorder(half, pad, pad, pad, pad, cv2.BORDER_CONSTANT)
        soft = {k: cv2.GaussianBlur(wide, (0, 0), k * half.shape[0] / w["h"]) for k in (0.012, 0.025, 0.05, 0.1, 0.2)}
        beams.append((w, i, mid, half.shape, pad, soft))
    for i, p in enumerate(d["panels"]):
        if p["door"]:
            mid = (a[i] + b[i]) / 2
            for y in range(7):
                for x in range(16):
                    q = mid + e[i] * ((x + 0.5) / 16 - 0.5) * d["arm"]["width"]
                    Q.append([q[0], (y + 0.5) / 2, q[1]])
                    M.append([inward[i][0], 0, inward[i][1]])
                    A.append(d["arm"]["width"] * 3.5 / 112)
                    # Boards and street in the sun below, sky and trees above.
                    G.append(np.float32([0.92, 0.95, 0.98]) * (0.4 if y < 2 else 0.3) / DIM)
    Q, M, A, G = [np.float32(v) for v in (Q, M, A, G)]

    def sunlight(p, n):
        """Sun through each window, softened by the glass over the way it travels."""
        out = np.zeros((len(p), 3), np.float32)
        for w, i, mid, (H, W, _), pad, soft in beams:
            m = np.float32([inward[i][0], 0, inward[i][1]])
            into = -float(sun @ m)
            if into <= 0.05:
                continue
            o = np.float32([mid[0], 0, mid[1]]) + m * 0.25
            far = ((p - o) @ m) / into
            hit = p + sun * far[:, None]
            u = 0.5 - ((hit - o)[:, [0, 2]] @ e[i]) / w["w"]
            v = 1 - (hit[:, 1] - w["foot"]) / w["h"]
            open_ = (far > 0) & clear_pairs(p, hit) & ~shaded(hit + sun * 0.7)
            got = np.zeros((len(p), 3), np.float32)
            weight = np.zeros(len(p), np.float32)
            for spread, blurred in soft.items():
                near = np.exp(-((np.log((0.01 + far.clip(0) * 0.009) / spread) / 0.45) ** 2))
                g = cv2.remap(
                    blurred,
                    sheet(u * W + pad),
                    sheet(v * H + pad),
                    cv2.INTER_LINEAR,
                ).reshape(-1, 3)[: len(p)]
                got += g * near[:, None]
                weight += near
            got /= weight[:, None] + 1e-6
            # The plate shows each piece before a sky and quay of about .35, which
            # gives its paint. Of the sun behind it, six tenths go straight on.
            through = 0.6 * DIM / 0.35
            out += got * (open_ * np.clip(n @ sun, 0, None))[:, None] * through * 4.9 / np.pi / DIM * np.float32([0.57, 0.78, 1.0])
        return out

    def sheet(v):
        # Remapping takes no row longer than 32,767 points.
        return np.pad(v.astype(np.float32), (0, -len(v) % 1000), constant_values=-9).reshape(-1, 1000)

    def shaded(p):
        # The folds and arms of the pavilion stand in each other's sun.
        out = np.zeros(len(p), bool)
        for j in range(len(a)):
            u = np.float32([sun[0], sun[2]])
            w = a[j] - p[:, [0, 2]]
            k = u[0] * e[j][1] - u[1] * e[j][0]
            s = (w[:, 0] * e[j][1] - w[:, 1] * e[j][0]) / k
            r = (w[:, 0] * u[1] - w[:, 1] * u[0]) / k
            out |= (s > 0) & (r > 0) & (r < L[j]) & (p[:, 1] + s * sun[1] < d["levels"]["roof"])
        return out

    def clear_pairs(p, q):
        ok = np.ones(len(p), bool)
        for j in range(len(a)):
            u = (q - p)[:, [0, 2]]
            w = a[j] - p[:, [0, 2]]
            k = u[:, 0] * e[j][1] - u[:, 1] * e[j][0]
            k = np.where(np.abs(k) < 1e-6, 1e-6, k)
            s = (w[:, 0] * e[j][1] - w[:, 1] * e[j][0]) / k
            r = (w[:, 0] * u[:, 1] - w[:, 1] * u[:, 0]) / k
            ok &= ~((s > 0.01) & (s < 0.985) & (r > 0) & (r < L[j]))
        return ok

    ring = a
    run = np.concatenate([[0], np.cumsum(L)])
    assert run[-1] < 136, run[-1]

    def flat(res, y, up):
        w, h = int(38 * res), int(18.4 * res)
        x, z = np.meshgrid((np.arange(w) + 0.5) / res - 19, (np.arange(h) + 0.5) / res - 5.1)
        mask = np.zeros((h, w), np.uint8)
        cv2.fillPoly(mask, [np.int32(np.round((ring + [19, 5.1]) * res * 16))], 1, shift=4)
        p = np.float32(np.stack([x, np.full_like(x, y), z], -1).reshape(-1, 3))
        return (h, w), mask.ravel() > 0, p, np.float32([[0, 1 if up else -1, 0]]).repeat(len(p), 0)

    def round_(res):
        w, h = int(136 * res), int(np.ceil(top * res))
        s, y = np.meshgrid((np.arange(w) + 0.5) / res, top - (np.arange(h) + 0.5) * top / h)
        s, y = s.ravel(), y.ravel()
        i = np.clip(np.searchsorted(run, s) - 1, 0, len(a) - 1)
        q = a[i] + e[i] * (s - run[i])[:, None] + inward[i] * 0.24
        p = np.float32(np.stack([q[:, 0], y, q[:, 1]], -1))
        # Past a hollow corner the row runs on behind the next wall, where the
        # sun shines. Those points take their light from the last one in the room.
        gap = np.full(len(p), 9.0, np.float32)
        for j in range(len(a)):
            t = np.clip(((q - a[j]) @ e[j]) / L[j], 0, 1)
            gap = np.minimum(gap, np.linalg.norm(q - a[j] - t[:, None] * (b[j] - a[j]), axis=1))
        poly = np.float32(ring).reshape(-1, 1, 2)
        columns, back = np.unique(np.round(s, 5), return_inverse=True)
        first = np.unique(back, return_index=True)[1]
        hidden = np.array([cv2.pointPolygonTest(poly, (float(q[k][0]), float(q[k][1])), False) < 0 for k in first])
        return (h, w), (s < run[-1]) & (gap > 0.235) & ~hidden[back], p, np.float32(np.stack([inward[i][:, 0], 0 * s, inward[i][:, 1]], -1))

    parts = {"floor": (flat, (0.0, True), 0.15), "ceiling": (flat, (top, False), 0.09), "walls": (round_, (), 0.17)}
    # The light from floor, walls and ceiling, on a coarse grid.
    coarse = []
    for name, (make, args, white) in parts.items():
        res = 1
        shape, inside, p, n = make(res, *args)
        E = gather(p[inside], n[inside], Q, M, A, G, True) + sunlight(p[inside], n[inside])
        coarse.append((p[inside], n[inside], np.full(inside.sum(), 1 / res**2, np.float32), E * white))
    back = [np.concatenate(c) for c in zip(*coarse)]
    first = back[3]
    white = np.concatenate([np.full(len(c[0]), w, np.float32) for c, (_, _, w) in zip(coarse, parts.values())])[:, None]
    for _ in range(3):
        back[3] = first + white * gather(*back[:2], *back)
    for name, (make, args, _) in parts.items():
        shape, inside, p, n = make(8, *args)
        E = np.zeros((len(p), 3), np.float32)
        E[inside] = gather(p[inside], n[inside], Q, M, A, G, True)
        cs, ci, cp, cn = make(2, *args)
        B = np.zeros((len(cp), 3), np.float32)
        B[ci] = gather(cp[ci], cn[ci], *back)
        grow = lambda v, m, k: (
            cv2.GaussianBlur(v * m[..., None], (0, 0), k) / (cv2.GaussianBlur(m, (0, 0), k)[..., None] + 1e-4)
        )
        # Carry the edge outward, so that nothing dark bleeds in from outside.
        m = inside.reshape(shape).astype(np.float32)
        E = E.reshape(*shape, 3)
        E = np.where(m[..., None] > 0, E, grow(E, m, 1.5))
        cm = ci.reshape(cs).astype(np.float32)
        B = B.reshape(*cs, 3)
        B = cv2.GaussianBlur(np.where(cm[..., None] > 0, B, grow(B, cm, 1.5)), (0, 0), 0.7)
        fine, fi, fp, fn = make(24 if name != "walls" else 18, *args)
        S = np.zeros((len(fp), 3), np.float32)
        S[fi] = sunlight(fp[fi], fn[fi])
        size = (fine[1], fine[0])
        out = cv2.resize(E, size, interpolation=cv2.INTER_CUBIC) + cv2.resize(B, size, interpolation=cv2.INTER_LINEAR)
        out = np.clip(out, 0, None) + S.reshape(*fine, 3)
        print(name, "median", np.median(out[fi.reshape(fine)]).round(4), "peak", out.max().round(3))
        # The browser reads these as sRGB.
        v = np.clip(out / RANGE, 0, 1)
        v = np.where(v < 0.0031308, 12.92 * v, 1.055 * v ** (1 / 2.4) - 0.055) * 255
        v += np.random.default_rng(1).random(v.shape) - 0.5
        save("vitrail-" + name + "-light", np.clip(v + 0.5, 0, 255).astype(np.uint8), 95)
    # The mean tone of each window, for its reflection in the boards.
    tones = {}
    for w in d["works"]:
        key = w.get("glass", w["name"])
        pic = decode(cv2.imread(OUT + "vitrail-" + key + ".webp"))
        tones[key] = [round(float(v), 3) for v in pic.mean((0, 1))[::-1]]
    with open(os.path.join(HERE, "src/places/vitrail/tones.json"), "w") as f:
        f.write(json.dumps(tones) + "\n")


if __name__ == "__main__":
    for step in sys.argv[1:] or ["windows", "surfaces", "light"]:
        {"windows": windows, "surfaces": surfaces, "light": light}[step]()
