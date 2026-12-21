"""Run from root .venv/bin/python -B research/bridge-survey/dim/comparison.py.
Two projections use the same candidate. No rendering or source edits."""

import sys
from pathlib import Path

import numpy as np

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
import rol750
from fit import S, cross, fit, front_marks, im, real
from optics import project, rays
from PIL import Image, ImageDraw, ImageEnhance, ImageFont


def main():
    path = Path(".test/dim")
    path.mkdir(parents=True, exist_ok=True)
    np.set_printoptions(precision=3, suppress=True)
    q = fit()
    p = rol750.fit()
    print("753", q, "750", p)
    print("753 control residuals (px)", project(q, real, S) - im)
    print("753 end plane X,Y (m)", cross(q, front_marks, 58.35)[:, :2])
    shade = (255, 165, 30)
    front = (245, 80, 90)
    green = (28, 230, 155)

    def outline(z, lo, hi, y, r=1.65):
        return [[lo, r, z], [lo, y, z], [hi, y, z], [hi, r, z]]

    def side(x, lo, hi, y, r=1.65):
        return [[x, r, lo], [x, y, lo], [x, y, hi], [x, r, hi]]

    # Define matched aperture. Leave the lower edges unresolved.
    geom = [
        (front, outline(58.35, 8.75, 13.65, 3.42)),
        (front, outline(58.35, 12.32, 12.32, 3.42)),
        (shade, outline(58.35, 10.10, 10.96, 3.235, 2.91) + [[10.1, 2.91, 58.35]]),
        (green, side(13.63, 54.17, 56.93, 3.31)),
    ]
    print("Aperture edges, sign box and inner reveal in native pixels")
    for i, v, s in [["753", q, S], ["750", p, rol750.size]]:
        for c, G in geom:
            print(i, c, project(v, np.array(G), s).round(1).tolist())
    b = np.array([[4497, 2168], [4600, 2161], [4706, 2148]])
    for k in [0.01, 1, 2]:
        pose = fit(k)
        h = cross(pose, front_marks, 58.35)
        print(
            "k",
            k,
            "midpoint/span/head",
            h[:2, 0].mean(),
            np.ptp(h[:2, 0]),
            h[:2, 1].mean(),
        )
        print("750 side and height from 753")
        for x in [13.63, 14.0]:
            w = pose[:3] + rays(pose, b, S) * (x - pose[0])
            print(
                x,
                w[:, [1, 2]].round(2).tolist(),
                project(p, w, rol750.size).round(1).tolist(),
            )
    for w in [2.944, 4.9, 5.38]:
        for z in [58.35, 60.0, 61.5]:
            corners = np.array(
                outline(z, 11.25 - w / 2, 11.25 + w / 2, 4.17 if w < 3 else 3.42)[1:3]
            )
            print(w, z, project(q, corners, S).round(1).tolist())
    print("Station sensitivity, no change to lens")
    for z in [58.35, 59, 60]:
        a = cross(q, front_marks, z)
        print(
            z,
            "span",
            np.ptp(a[:2, 0]),
            "midpoint",
            np.mean(a[:2, 0]),
            "x bar",
            (a[2, 0] - a[0, 0]) / np.ptp(a[:2, 0]),
            "left span fraction",
            (a[5, 0] - a[0, 0]) / (a[2, 0] - a[0, 0]),
        )
    print("Outer aperture lines")
    print(
        (
            p[:3]
            + (14 - p[0]) * rays(p, np.array([[2405, 2599], [2500, 2591]]), rol750.size)
        ).round(2)
    )
    canvas = Image.new("RGB", (1500, 1300), "#171927")
    font = ImageFont.load_default(size=20)

    def text(x, y, t, c="white"):
        ImageDraw.Draw(canvas).text((x, y), t, c, font=font)

    def view(id, b, mag, y0, lens, dims):
        with Image.open("public/photos/full/" + id + ".jpg") as raw:
            assert raw.size == dims
            a = raw.crop(b).convert("RGB")
        if id == "750":
            a = ImageEnhance.Contrast(a).enhance(2.1)
        im = a.resize((int(a.width * mag), int(a.height * mag)))
        canvas.paste(im, (22, y0))
        dd = ImageDraw.Draw(im, "RGBA")
        for c, g in geom:
            uv = (project(lens, np.array(g), dims) - [b[0], b[1]]) * mag
            dd.line(list(map(tuple, uv)), c + (221,), width=2)
        canvas.paste(im, (763, y0))

    text(
        22,
        16,
        "Rol 100313  ·  28 April 1925    /    753   (x3730, y1640)    /    observed",
    )
    text(763, 16, "Candidate aperture axes, lower boundary hidden by procession")
    view("753", (3730, 1640, 5030, 2420), 0.55, 57, q, S)
    text(
        22,
        502,
        "Rol 100133  ·  21 April 1925    /    750   (x2250, y2430)    /    contrast ×2.1",
    )
    text(763, 502, "Same framing projected from the opposite side")
    view("750", (2250, 2430, 2610, 2690), 1.95, 542, p, rol750.size)
    text(
        22,
        1070,
        "South light at Z58.35  ·  head Y3.42  ·  X8.75-13.65  ·  bar X12.32",
        front,
    )
    text(22, 1115, "DIM bounding box  ·  X10.10-10.96  ·  Y2.91-3.235", shade)
    text(
        22,
        1160,
        "Inner edge of east reveal at X13.63  ·  head Y3.31  ·  Z54.17-56.93",
        green,
    )
    text(
        22,
        1210,
        "All metres in bridge frame. Visible projections show placement only. The river view sees the side head higher than this inner reveal.",
    )
    text(
        22,
        1252,
        "Photographs by Agence Rol, Bibliothèque nationale de France, Gallica. Study alignment. Lower limits and furniture unknown.",
    )
    canvas.save(path / "registration.jpg", quality=95)
    # Model the entry as two thin constraints. No furnishings or plinth.
    print("Clearances across the oblique paths, before stock")
    test = np.arange(4400, 4801)
    pix = np.c_[test, np.full_like(test, 2210)]

    def cut(p, ij, wh, axis, d):
        h = rays(p, ij, wh)
        return p[:3] + h * ((d - p[axis]) / h[:, axis])[:, None]

    def span(k):
        return np.round([k.min(), k.max()], 2)

    near = cross(q, pix, 58.35)
    keep = (near[:, 0] >= 8.75) & (near[:, 0] <= 13.65)
    for x, lo, hi in [(13.63, 54.17, 57.65), (14, 54.25, 57.70)]:
        at_side = cut(q, pix, S, 0, x)
        keep &= (at_side[:, 2] >= lo) & (at_side[:, 2] <= hi)
    print("753 at row 2210", span(test[keep]))
    other = np.arange(2415, 2456)
    pix = np.c_[other, np.full_like(other, 2615)]
    for x in [14, 13.63]:
        print(
            "750 at row 2615 and x", x, "Z", span(cut(p, pix, rol750.size, 0, x)[:, 2])
        )
    print(
        "750 at row 2615 and z 58.35",
        "X",
        span(cut(p, pix, rol750.size, 2, 58.35)[:, 0]),
    )
    print("753 leftmost ray at Z60", cross(q, front_marks, 60)[0])


if __name__ == "__main__":
    main()
