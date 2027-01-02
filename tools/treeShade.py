"""Shade under the trees of the city, for the red channel of ground.webp.

Every crown is drawn from its own lobes with gaps between them. Plain discs
showed from the air as rows of identical spots (Simon, 22 December 2026).
"""
import numpy as np
from PIL import Image, ImageDraw, ImageFilter


def standing(x, z):
    """The trees that src/places/city/greenery.ts draws. Keep the two in step, or
    shade is left on the ground where no tree stands."""
    if 104 < x < 170 and abs(z + 0.1 * x - 89.5) < 8.6:
        return False
    # The road of the Pont de l'Alma, `onAlmaRoad` in src/world/pontAlma.ts.
    if abs(x + 868 - 0.035 * (z - 86.8)) < 9.7 and 14 < z < 166.2:
        return False
    return not (-343 < z < -205 and abs(x) < 20)


def tree_shade(size, corner, cell, trees, sun, k=4):
    """0 to 1, the share of sunlight that the crowns hold back."""
    w, d = size
    out = np.zeros((d, w), 'f4')
    rng = np.random.default_rng(1925)
    for x, z, h in trees:
        h = abs(h)
        own = rng.random(40)
        if not standing(x, z):
            continue
        # The middle of the crown, thrown away from the sun.
        cx, cz = x + 0.62 * h * sun[0], z + 0.62 * h * sun[1]
        reach = 0.62 * h
        i0, j0 = int((cx - reach - corner[0]) / cell), int((cz - reach - corner[1]) / cell)
        n = int(2 * reach / cell) + 2
        if i0 < 0 or j0 < 0 or i0 + n >= w or j0 + n >= d:
            continue
        im = Image.new('L', (n * k, n * k), 0)
        g = ImageDraw.Draw(im)
        at = lambda px, pz: (((px - corner[0]) / cell - i0) * k, ((pz - corner[1]) / cell - j0) * k)
        turn = own[0] * 6.28
        lobes = 6 + int(own[1] * 5)
        for i in range(lobes):
            a = turn + 6.28 * (i + 0.8 * own[2 + i]) / lobes
            far = h * (0.1 + 0.19 * own[14 + i])
            r = h * (0.07 + 0.1 * own[26 + i])
            # A low sun draws the crown out along its rays.
            px, pz = at(cx + 1.35 * far * np.cos(a), cz + 0.95 * far * np.sin(a))
            r *= k / cell
            g.ellipse([px - 1.25 * r, pz - r, px + 1.25 * r, pz + r], fill=int(150 + 90 * own[(3 * i) % 40]))
        # The trunk joins the crown's shade to the foot of the tree.
        g.line([at(x, z), at(cx, cz)], fill=130, width=max(1, int(0.45 * k / cell)))
        im = im.resize((n, n), Image.BOX).filter(ImageFilter.GaussianBlur(0.55))
        part = np.asarray(im, 'f4') / 255
        spot = out[j0 : j0 + n, i0 : i0 + n]
        # Crowns that overlap close up without adding to black.
        spot[:] = 1 - (1 - spot) * (1 - 0.86 * part)
    return out
