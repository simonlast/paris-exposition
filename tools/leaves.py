"""Make branch cutouts from ambientCG LeafSet024, CC0. Assign one petiole per leaf."""

from hashlib import sha256
from io import BytesIO
from math import cos, pi, sin
from pathlib import Path
from random import Random
from zipfile import ZipFile

import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import distance_transform_edt, find_objects, label


def samples(path, *, surface=False):
    data = Path(path).read_bytes()
    if (
        sha256(data).hexdigest()
        != "afc5e98c728d8550bc609218eb7b92c3e5aa47c4d449337efc479d1b95f55f06"
    ):
        raise ValueError("Expected ambientCG LeafSet024_2K-PNG.zip")
    archive = ZipFile(BytesIO(data))

    def layer(name):
        return np.asarray(
            Image.open(BytesIO(archive.read("LeafSet024_2K-PNG_" + name + ".png")))
        )

    with archive:
        mask = layer("Opacity")
        # Identical crop order and pivot for colour and tangent-space relief.
        if surface:
            rgb = np.dstack((layer("NormalGL")[:, :, :2], layer("Roughness")))
        else:
            rgb = layer("Color")
    leaves = []
    for box in find_objects(label(mask > 125)[0]):
        alpha = mask[box]
        if alpha.size < 20000:
            continue
        # Keep the true stem at the pivot during roll and foreshortening.
        x = np.where(alpha[-6:] > 125)[1].mean()
        w = alpha.shape[1]
        color = Image.fromarray(np.dstack((rgb[box], alpha)))
        leaves.append((color, x / w))
    assert len(leaves) == 9
    return leaves


def branch(leaves, rows, radius, seed, *, surface=False):
    rng = Random(seed)
    u = rng.uniform
    n = 1536
    tile = Image.new("RGBA", (n, n))
    draw = ImageDraw.Draw(tile)
    tips = []

    def stick(a, b, thickness):
        draw.line(
            (*np.multiply(a, n), *np.multiply(b, n)),
            (128, 128, 223) if surface else (80, 69, 39),
            width=round(n * thickness),
        )

    def shoot(p, angle, r, tone):
        # Angle right of vertical, in the image plane. Preserve an empty border.
        tilt = u(0.28, 1.03)
        color, pivot = rng.choice(leaves)
        w, h = round(n * r * tilt * color.width / color.height), round(n * r)
        blade = color.resize((w, h), Image.Resampling.LANCZOS)
        px = np.array(blade)
        # Pigment and exposure vary across the blade. A folded blade
        # has a midrib, with individual leaves of different inclinations.
        y, x = np.ogrid[:h, :w]
        side = np.tanh((x / w - 0.5) * 18)
        shade = (1.0 + side * 0.19 * sin(angle * 2.2 + seed)) * (1.12 - 0.25 * y / h)
        if surface:
            # A blade rolls around its midrib and bends forward. Rotate the
            # scanned tangent into the same frame as the coloured blade.
            across = (
                (px[:, :, 0] / 255 - 0.5) * 1.4
                + side * 0.24
                + sin(4.13 * angle + 14 * p[0]) * (1.0 - tilt)
            )
            along = (
                (px[:, :, 1] / 255 - 0.5) * 1.4
                + 0.53 * (y / h - 0.64)
                + 0.45 * cos(3 * angle + 12 * p[1])
            )
            px[:, :, 0] = np.clip(
                127.5 + 109 * (across * cos(angle) + along * sin(angle)), 0, 255
            )
            px[:, :, 1] = np.clip(
                127.5 + 109 * (along * cos(angle) - across * sin(angle)), 0, 255
            )
        else:
            px[:, :, :3] = np.clip(
                px[:, :, :3]
                * [0.89 * tone, 0.863 * tone, 1.13 * tone]
                * shade[:, :, None],
                0,
                255,
            )
        # Pillow rotates about the centre. Offset the centre so the stem
        # lands on the twig even for asymmetric blades.
        blade = Image.fromarray(px).rotate(
            -angle * 180 / pi, Image.Resampling.BILINEAR, expand=True
        )
        dx, dy = (0.5 - pivot) * w, -0.5 * h + 2
        cx = n * p[0] + dx * cos(angle) - dy * sin(angle)
        cy = n * p[1] + dx * sin(angle) + dy * cos(angle)
        tile.alpha_composite(
            blade, (round(cx - blade.width / 2), round(cy - blade.height / 2))
        )

    root = (0.503, 0.969)
    for i in range(rows):
        t = (i + 1) / rows
        fork = (0.50 + 0.034 * sin(6 * t + seed), 0.94 - (0.89 - radius) * t)
        stick(root, fork, 0.0028 + 0.009 * (1 - t))
        root = fork
        for sign in (-1, 1):
            a = 1.4 - 0.67 * t + u(-0.25, 0.25)
            reach = (
                (0.44 - radius) * sin(pi * (t * 0.88 + 0.08)) ** 0.48 * u(0.77, 1.22)
            )
            # Distinct tiers with air between them and a taper at both ends.
            phase = t * 17.6 + seed + sign * 1.07
            reach *= (1 + 0.40 * sin(phase)) * (1 - 0.75 * t**4)
            reach = min(reach, 0.455 - radius - sign * (fork[0] - 0.5))
            count = max(1, round(reach / radius * 1.87))
            pos = fork
            for j in range(count):
                f = (j + 1) / count
                arc = 0.11 * f * (1.0 - f) + 0.085 * f * cos(phase)
                tip = (
                    fork[0] + sign * reach * f,
                    max(
                        radius + 0.04,
                        fork[1] - reach * f * cos(a) + arc + u(-0.027, 0.027),
                    ),
                )
                stick(pos, tip, 0.0022 + 0.003 * (1 - f))
                az = sign * a + u(-0.32, 0.32)
                for side in (-1, 1):
                    leaf = u(0.56, 1.10) * radius
                    q = tuple(
                        v + (0.46 + side * 0.2) * (w - v) for v, w in zip(pos, tip)
                    )
                    tips.append(
                        (
                            q,
                            az + side * u(0.64, 1.7),
                            leaf,
                            (0.58 + 0.2 * t + 0.17 * f) * u(0.71, 1.36),
                        )
                    )
                pos = tip
            tips.append((pos, az, radius * u(0.86, 1.05), u(0.82, 1.2)))
    tips.append((root, 0, radius, 1.07))
    for args in tips:
        shoot(*args)
    return cutout(tile, 512)


def cutout(tile, size):
    """Dilate colour under transparent edges to prevent fringes in smaller mip levels."""
    pixels = np.array(tile.resize((size, size), Image.Resampling.LANCZOS))
    index = distance_transform_edt(
        pixels[:, :, 3] < 110, return_distances=False, return_indices=True
    )
    holes = pixels[:, :, 3] < 50
    pixels[holes, :3] = pixels[tuple(index[:, holes])][:, :3]
    pixels[:, :, 3] = np.maximum(2, pixels[:, :, 3])
    return Image.fromarray(pixels)
