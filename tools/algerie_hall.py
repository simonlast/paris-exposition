# Wall paintings, rugs and lantern of the hall of Algeria, copied from A47660.
#
#   python3 tools/algerie_hall.py /mnt/project-files/plates/albert
#
# Writes public/paintings/algerie-hall.webp and src/places/albert/algeriaSheet.json, which
# holds the place of each picture. The camera comes from the four corners of the far
# wall and eighteen points on the piers and columns, whose places are on plate XI; it
# meets them within about five of the plate's 2000 pixels. Each picture is laid flat
# through that camera, freed of its colour grain and evenly lit. Nothing is drawn in:
# where a pier hides half of a symmetrical piece, the visible half is mirrored, and
# MIRRORED below names those pieces.
import json, os, sys
import cv2, numpy as np

EYE, YAW, PITCH, ROLL, F = np.array([99.3152, 1.8784, -10.8258]), 0.2975, 0.0962, -0.0031, 2537.25
CENTRE = (1010, 745)
MIRRORED = ['rug-arrows', 'rug-blue', 'rug-bands']


def axes():
    f = np.array([-np.cos(YAW) * np.cos(PITCH), np.sin(PITCH), np.sin(YAW) * np.cos(PITCH)])
    r = np.cross(f, [0, 1, 0])
    r /= np.linalg.norm(r)
    u = np.cross(r, f)
    return np.cos(ROLL) * r + np.sin(ROLL) * u, -np.sin(ROLL) * r + np.cos(ROLL) * u, f


def project(p):
    r, u, f = axes()
    d = np.array(p) - EYE
    return CENTRE[0] + F * (d @ r) / (d @ f), CENTRE[1] - F * (d @ u) / (d @ f)


def flat(plate, corners, w, h):
    q = np.float32(corners)
    m = cv2.getPerspectiveTransform(q, np.float32([[0, 0], [w, 0], [w, h], [0, h]]))
    return cv2.warpPerspective(plate, m, (w, h), flags=cv2.INTER_CUBIC)


def clean(a, grain):
    a = cv2.fastNlMeansDenoisingColored(a, None, grain, grain * 1.8, 7, 25)
    for _ in range(2):
        a = cv2.bilateralFilter(a, 7, 20, 4)
    soft = cv2.GaussianBlur(a, (0, 0), 2.2)
    return np.clip(a + 0.9 * (a.astype(np.float32) - soft), 0, 255)


def lit(a, white=(196, 206, 212), black=(30, 29, 32), gamma=0.86):
    # The white ground of the paintings gives the light of the room, the dark
    # cloth between the rugs what the lens scattered over it.
    black = np.float32(black)
    a = np.clip((a - black) / (white - black), 0.02, 1.12) ** gamma * 228
    return np.clip(a, 0, 255).astype(np.uint8)


SCALE = 300  # pixels a metre


def far(plate, z0, z1, y1, y0):
    w, h = int((z0 - z1) * SCALE), int((y1 - y0) * SCALE)
    return flat(plate, [project((75.86, y, z)) for y, z in ((y1, z0), (y1, z1), (y0, z1), (y0, z0))], w, h)


def left(plate, x0, x1, y1, y0):
    w, h = int((x0 - x1) * SCALE), int((y1 - y0) * SCALE)
    return flat(plate, [project((x, y, 1.0)) for x, y in ((x0, y1), (x1, y1), (x1, y0), (x0, y0))], w, h)


def pictures(plate):
    z = lambda px: 1 - px / 150
    y = lambda px: 7.2 - px / 150
    x = lambda px: 84 - px / 150
    F = lambda a, b, c, d: far(plate, z(a), z(b), y(c), y(d))
    L = lambda a, b, c, d: left(plate, x(a), x(b), y(c), y(d))
    half = lambda a: np.hstack([a[:, ::-1], a])
    out = {}
    out['vase'] = F(1632, 1866, 39, 387), 10
    out['fellah'] = F(1217, 1413, 39, 387), 9
    out['robe'] = F(858, 926, 70, 387), 9
    out['tiles'] = F(1463, 1581, 130, 386), 8
    out['check'] = F(1587, 1627, 38, 127), 8
    out['rug-arrows'] = half(F(1299, 1436, 466, 905)), 8
    out['rug-peaks'] = F(1502, 1778, 465, 872), 8
    star = F(139, 352, 482, 982)
    out['cloth-stars'] = star, 9
    blue = F(787, 904, 468, 626)
    out['rug-blue'] = np.hstack([blue, blue[:, ::-1]]), 8
    out['cloth-orange'] = F(790, 860, 650, 880), 9
    out['cloth-stripes'] = F(80, 139, 572, 978), 9
    out['jar'] = L(133, 452, 52, 398), 11
    out['rug-white'] = L(179, 297, 466, 699), 9
    b = L(352, 500, 578, 688)
    out['rug-bands'] = np.vstack([b[::-1], b]), 9
    c = L(172, 330, 736, 966)
    c[-110:, :100] = c[-110:, ::-1][:, :100]
    out['cloth-pale'] = c, 11
    # Carpet tied round the near pier, its fold and its fall.
    out['wrap-fold'] = flat(plate, [(893, 952), (1052, 950), (1050, 1026), (893, 1034)], 480, 230), 8
    out['wrap'] = flat(plate, [(893, 1038), (1030, 1036), (1030, 1436), (893, 1440)], 420, 1200), 8
    # Tiles of the stepped stand, one square repeat of four.
    out['stand'] = flat(plate, [(1238, 1248), (1287, 1248), (1287, 1297), (1238, 1297)], 220, 220), 7
    # Facets of the lantern: its band, a panel of coloured glass, two of open metal.
    out['band'] = flat(plate, [(407, 145), (654, 139), (654, 167), (407, 180)], 520, 70), 6

    def facet(a, b, c):
        m = cv2.getAffineTransform(np.float32([a, b, c]), np.float32([[4, 4], [316, 4], [160, 276]]))
        return cv2.warpAffine(plate, m, (320, 280), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REFLECT)

    out['glass'] = facet((409, 181), (652, 173), (555, 256)), 5
    out['herring'] = facet((406, 184), (548, 254), (440, 272)), 5
    out['fret'] = facet((562, 254), (655, 176), (692, 266)), 5
    out['glow'] = facet((566, 260), (690, 270), (625, 310)), 5
    return out


def main(folder):
    plate = cv2.imread(os.path.join(folder, 'A47660.jpg'))
    done = {}
    for name, (a, grain) in pictures(plate).items():
        a = clean(a, grain)
        h, w = a.shape[:2]
        dark = lambda u, v, r: cv2.circle(np.zeros((h, w), np.uint8), (int(u * w), int(v * h)), r, 255, -1)
        if name == 'jar':
            # Two specks of dust, and the arch that hides the upper right corner.
            a = cv2.inpaint(a.astype(np.uint8), dark(0.59, 0.165, 9) | dark(0.462, 0.49, 20), 5, cv2.INPAINT_TELEA)
            edge = [(0.775, 0), (0.86, 0.175), (0.925, 0.33), (0.965, 0.5), (0.985, 0.7), (1, 0.75), (1, 0)]
            cv2.fillPoly(a, [np.int32([[u * w, v * h] for u, v in edge])], [int(c) for c in np.median(a[20:150, w * 6 // 10:w * 3 // 4], (0, 1))])
            a = lit(a, white=(158, 176, 188))
        elif name == 'wrap':
            # The rope and its post stand before the carpet. Its pattern repeats every 63 pixels.
            post = slice(int(0.365 * w), int(0.47 * w))
            a[int(0.6 * h):, post] = a[int(0.6 * h):, post.start - 63:post.stop - 63]
            rope = np.zeros((h, w), np.uint8)
            cv2.line(rope, (0, int(0.6 * h)), (w, int(0.578 * h)), 255, 20)
            a = lit(cv2.inpaint(a.astype(np.uint8), rope, 7, cv2.INPAINT_TELEA))
        else:
            a = lit(a)
        k = {'vase': 1.1, 'fellah': 1.1, 'robe': 1.1, 'jar': 0.95, 'rug-arrows': 0.76, 'rug-peaks': 0.76, 'cloth-stars': 0.7, 'cloth-stripes': 0.55, 'wrap': 0.7, 'rug-blue': 0.7, 'cloth-orange': 0.6, 'rug-bands': 0.85, 'wrap-fold': 0.8, 'tiles': 0.9, 'cloth-pale': 0.8, 'glass': 0.85, 'herring': 0.85, 'fret': 0.85, 'glow': 0.7}.get(name, 1)
        if k != 1:
            a = cv2.resize(a, None, fx=k, fy=k, interpolation=cv2.INTER_LANCZOS4 if k > 1 else cv2.INTER_AREA)
        done[name] = a
    size, pad, places = 2048, 6, {}
    sheet = np.zeros((size, size, 3), np.uint8)
    # Tallest first, each at the highest place where it fits.
    skyline = np.zeros(size, int)
    for name in sorted(done, key=lambda n: -done[n].shape[0]):
        a = cv2.copyMakeBorder(done[name], pad, pad, pad, pad, cv2.BORDER_REPLICATE)
        h, w = a.shape[:2]
        y, x = min((skyline[i:i + w].max(), i) for i in range(0, size - w + 1, 4))
        if y + h > size:
            sys.exit(f'No room for {name}')
        skyline[x:x + w] = y + h
        sheet[y:y + h, x:x + w] = a
        places[name] = [int(x) + pad, int(y) + pad, w - 2 * pad, h - 2 * pad]
    cv2.imwrite('public/paintings/algerie-hall.webp', sheet, [cv2.IMWRITE_WEBP_QUALITY, 88])
    with open('src/places/albert/algeriaSheet.json', 'w') as f:
        f.write('{\n' + ',\n'.join(f'  "{k}": {json.dumps(v)}' for k, v in places.items()) + '\n}\n')
    print(places)


main(sys.argv[1])
