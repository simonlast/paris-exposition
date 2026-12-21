"""Rectify the six painted glass lights over L’Acropole from A47195.

Source Auguste Léon, 12 October 1925, Musée départemental Albert-Kahn (CC0).
Use NumPy, SciPy and Pillow with WebP. Pixel origin at the upper left.
"""

import argparse
from io import BytesIO
from pathlib import Path
from PIL import Image
import numpy as np
from scipy.ndimage import (
    gaussian_filter as blur,
    map_coordinates,
    maximum_filter,
    minimum_filter,
)

root = Path(__file__).resolve().parents[1]
src = np.array(
    Image.open(root / "public/photos/full/A47195.jpg").convert("RGB"), dtype=float
)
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
    y, x = np.mgrid[:432, :304]
    pixel = np.array([(x + 0.5) / 304, (y + 0.5) / 432, np.ones_like(x)]).reshape(3, -1)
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
    xy = opening @ uv
    u, v = (xy[:2] / xy[2]).reshape(2, *x.shape) - 0.5
    return v, u


def generate():
    panels = []
    for i in range(len(quads)):
        v, u = rectify(i)
        x = int(u.min()) - 16
        y = int(v.min()) - 16
        tile = src[y : int(v.max()) + 16, x : int(u.max()) + 16]
        t = guided(tile, i)
        p = np.stack(
            [map_coordinates(c, [v - y, u - x], order=3) for c in t.transpose(2, 0, 1)],
            -1,
        )
        panels.append(np.pad(p, ((8, 8), (8, 8), (0, 0)), mode="edge"))
    a = Image.fromarray(np.concatenate(panels, 1).round().clip(0, 255).astype("uint8"))
    return a


def guided(tile, i):
    y = tile @ np.array([0.299, 0.587, 0.114])
    c = blur(tile - y[:, :, None], (2.1, 2.1, 0))
    # Structure tensor at native scale. Smooth along strokes, across the Autochrome grain.
    dy, dx = np.gradient(blur(y, 0.82))
    a = blur(dx * dx, 1.12)
    b = blur(dx * dy, 1.12)
    d = blur(dy * dy, 1.12)
    angle = 0.5 * np.arctan2(2 * b, a - d)
    strength = np.sqrt(np.hypot(a - d, 2 * b))
    Y, X = np.indices(y.shape)
    f = blur(y, 0.48)
    q = np.zeros_like(y)
    for t, w in [(-1.5, 0.12), (-0.75, 0.22), (0, 0.32), (0.75, 0.22), (1.5, 0.12)]:
        q += w * map_coordinates(
            f, [Y + t * np.cos(angle), X - t * np.sin(angle)], mode="nearest", order=1
        )
    d = blur(q, 1.38)
    field = blur(q, 5)
    gain = strength**2 / (4.1**2 + strength**2)
    # Limit the added luma detail by the measured local range.
    mn = minimum_filter(q, 7)
    mx = maximum_filter(q, 7)
    detail = np.clip((1.2) * (q - d), 0.20 * (mn - q) - 3, 0.20 * (mx - q) + 3)
    L = q + gain * detail + (0.10) * (q - field)
    # Reduce the veil in the bright first pane and lift the faint bird at right.
    if i == 0:
        m = np.clip((field - 152) / 59, 0, 1)
        L -= m * ((28) + (field - d) * (1.55))
    if i == 4:
        L += (0.48) * (q - field) * strength / (strength + 5.0)
    return L[:, :, None] + c


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--check",
        action="store_true",
        help="Check packed bytes using the same WebP encoder version",
    )
    path = root / "src/acropole.webp"
    check = parser.parse_args().check
    buffer = BytesIO()
    generate().save(buffer, format="WEBP", quality=94, method=5)
    data = buffer.getvalue()
    if check:
        if data != path.read_bytes():
            raise SystemExit(f"{path.name} differs from this bake")
    else:
        path.write_bytes(data)
    print(path.name, len(data), "bytes")
