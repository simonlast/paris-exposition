"""Bake Gerda Wegener's four painted lights over L’Acropole into src/places/bridge/shops/acropole.webp.

Colours from A47195, Auguste Léon, 12 October 1925, Musée départemental
Albert-Kahn (CC0). The drawing comes from tools/storefront/acropole_trace.py.
Pixel origin at the upper left.
"""

import argparse
import json
from io import BytesIO
from pathlib import Path

import cv2
import numpy as np
from PIL import Image

root = Path(__file__).resolve().parents[1]
src = cv2.imread(str(root / "public/photos/full/A47195.jpg"))
glass = root / "tools/storefront/acropole_glass.json"
glass = json.loads(glass.read_text()) if glass.exists() else {}
# One light while drawing, and one facet with its hidden margins in the atlas.
W, H = 912, 1296
tw, th = 640, 912
# Clockwise from upper left, observed beyond the rebates on October's Autochrome.
quads = [
    ((277, 795), (407, 815), (412, 1046), (279, 1041)),
    ((451, 824), (601, 819), (606, 1038), (452, 1040)),
    ((640, 793), (735, 780), (742, 1033), (644, 1042)),
    ((766, 780), (890, 799), (892, 1038), (769, 1033)),
    ((930, 817), (1087, 813), (1090, 1036), (932, 1036)),
    ((1123, 798), (1246, 773), (1245, 1026), (1126, 1037)),
]
# Projected full plane corners, in the same order, including the area covered
# by the rails and stiles. Checked against workshop() in acropole.test.mjs.
facets = [
    [(261.1, 776.9), (432, 800.9), (431.9, 1059.3), (261, 1049.6)],
    [(432, 800.9), (625.4, 800.2), (625.3, 1059), (431.9, 1059.3)],
    [(625.4, 800.2), (760.7, 775), (760.7, 1048.9), (625.3, 1059)],
    [(760.7, 775), (907.7, 799.1), (907.8, 1058.6), (760.7, 1048.9)],
    [(907.7, 799.1), (1105.7, 798.4), (1105.7, 1058.3), (907.8, 1058.6)],
    [(1105.7, 798.4), (1266.2, 773), (1266.3, 1048.1), (1105.7, 1058.3)],
]


def project(points):
    M = []
    for (x, y), (u, v) in zip([(0, 0), (1, 0), (1, 1), (0, 1)], points):
        M.extend(
            [[x, y, 1, 0, 0, 0, -u * x, -u * y], [0, 0, 0, x, y, 1, -v * x, -v * y]]
        )
    return np.append(np.linalg.solve(M, np.ravel(points)), 1).reshape(3, 3)


def rectify(i):
    y, x = np.mgrid[:th, :tw]
    pixel = np.array([(x + 0.5) / tw, (y + 0.5) / th, np.ones_like(x)]).reshape(3, -1)
    opening = project(quads[i])
    uv = np.linalg.solve(opening, project(facets[i]) @ pixel)
    uv /= uv[2]
    # Feather only near the boundary. The scene has larger painted areas than
    # seen in the Autochrome. Allow for the metalwork on the actual model.
    width, left, right = [
        (531, 21, 52),
        (720, 52, 52),
        (509, 52, 36),
        (538, 36, 52),
        (731, 52, 52),
        (497, 52, 21),
    ][i]
    for axis, lo, hi, spread in [
        (0, left / width, 1 - right / width, 0.34),
        (1, 52.5 / 961, 1 - 32 / 961, 0.22),
    ]:
        for edge, direction in [(lo, 1), (hi, -1)]:
            border = pixel.copy()
            border[axis] = edge
            v = np.linalg.solve(opening, project(facets[i]) @ border)
            v = v[axis] / v[2]
            amount = np.maximum(
                0, (-v if direction > 0 else v - 1) + (0.017 if axis == 0 else 0.006)
            )
            interval = np.clip((pixel[axis] - edge) * direction / spread, 0, 1)
            uv[axis] += direction * amount * (1 - interval) ** 1.6
    uv = np.clip(uv, 0, 1)
    return uv[:2].reshape(2, *x.shape).astype(np.float32)


def soft(a, s):
    return cv2.GaussianBlur(a, (0, 0), s)


def stroke_mask(strokes):
    """The pen, 0 to 1 over one light of 912 by 1296."""
    ink = np.zeros((H, W), np.uint8)
    for half, *line in strokes:
        p = np.array(line, float).reshape(-1, 2)
        cv2.polylines(ink, [np.round(p * 16).astype(int)], False, 255, max(1, round(2 * half)), 16, 4)
    return soft(ink, 0.8).astype(np.float32) / 255


def guided(p, guide, r, eps):
    """Smooth p, but not across the edges of the guide."""
    mean = lambda x: cv2.blur(x, (2 * r + 1, 2 * r + 1))
    m = mean(guide)
    v = mean(guide * guide) - m * m + eps
    out = []
    for c in cv2.split(p):
        k = (mean(guide * c) - m * mean(c)) / v
        out.append(mean(k) * guide + mean(mean(c) - k * m))
    return cv2.merge(out) if len(out) > 1 else out[0]


def light(i):
    """One painted light: colours of the autochrome, drawing of both photographs."""
    corners = np.float32([[0, 0], [W, 0], [W, H], [0, H]])
    warp = cv2.getPerspectiveTransform(np.float32(quads[i]), corners)
    a = cv2.warpPerspective(src, warp, (W, H), flags=2)
    half = cv2.resize(a, None, fx=0.5, fy=0.5, interpolation=3)
    c = cv2.resize(cv2.fastNlMeansDenoisingColored(half, None, 8, 30, 7, 21), (W, H), interpolation=2)
    c = c.astype(np.float32)
    ink = stroke_mask(glass[str(i)]["strokes"])
    if i == 0:
        c = unveiled(c, ink)
    tone = cv2.cvtColor(c / 255, 6)
    c = guided(c, tone * (1 - 0.4 * soft(ink, 1)), 5, 3e-4)
    # The grain of the plate greys every colour, and its lens softens the edges.
    c += 0.5 * (c - soft(c, 4))
    lab = cv2.cvtColor((c / 255).clip(0, 1), cv2.COLOR_BGR2Lab)
    lab[..., 1:] *= 1 if i == 0 else 1.35
    c = cv2.cvtColor(lab, cv2.COLOR_Lab2BGR) * 255
    return c * (1 - 0.82 * ink[..., None])


def unveiled(c, ink):
    """The sky lay on the first light. Take greys from the other plate, the hues
    from what still shows, and the warmth of the skin from the other lights."""
    grey = np.full((H, W), 40, np.float32)
    for step, *outlines in glass["0"]["paint"]:
        patch = np.zeros((H, W), np.uint8)
        cv2.fillPoly(patch, [np.array(o).reshape(-1, 1, 2) for o in outlines], 1)
        grey[patch > 0] = step + 6
    grey = guided(grey, 1 - ink, 9, 1e-3)
    y = np.interp(grey, [40, 95, 128, 150, 168, 186, 215], [20, 34, 50, 63, 77, 86, 92])
    seen = cv2.cvtColor(soft(c, 42) / 255, cv2.COLOR_BGR2Lab)[..., 1:]
    hue = np.clip(2.4 * (seen - np.median(seen, (0, 1))), -12, 16)
    warm = np.interp(y, [20, 60, 80, 93], [0, 0.7, 1, 0.45])[..., None]
    lab = np.dstack([y, hue + warm * np.array([5, 13])]).astype(np.float32)
    out = cv2.cvtColor(lab, cv2.COLOR_Lab2BGR).clip(0, 1) * 255
    # The awning shaded the head of the light in that plate, and not here.
    x, top = np.meshgrid(np.arange(W), np.arange(H))
    shade = np.clip((40 + 0.16 * x - top) / 50, 0, 1)[..., None].astype(np.float32)
    return out * (1 - shade) + shade * c


def generate():
    panels = []
    for i in (0, 2, 3, 5):
        art = light(i).astype(np.float32)
        u, v = rectify(i)
        p = cv2.remap(art, u * W - 0.5, v * H - 0.5, 2, borderMode=cv2.BORDER_REPLICATE)
        panels.append(cv2.copyMakeBorder(p, 8, 8, 8, 8, cv2.BORDER_REPLICATE))
    a = np.concatenate(panels, 1).round().clip(0, 255).astype("uint8")
    return Image.fromarray(a[..., ::-1])


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--check",
        action="store_true",
        help="Check packed bytes using the same WebP encoder version",
    )
    path = root / "src/places/bridge/shops/acropole.webp"
    check = parser.parse_args().check
    buffer = BytesIO()
    generate().save(buffer, format="WEBP", quality=90, method=5)
    data = buffer.getvalue()
    if check:
        if data != path.read_bytes():
            raise SystemExit(f"{path.name} differs from this bake")
    else:
        path.write_bytes(data)
    print(path.name, len(data), "bytes")
