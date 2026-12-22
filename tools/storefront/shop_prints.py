"""Materials for the shops that no photograph shows, packed into one atlas.

Sizes are in pixels. Every material repeats by reflection, so it needs no seam.
Each group of shops has its own file in tools/storefront/boutiques.
"""

import json
from pathlib import Path

import cv2
import numpy as np

root = Path(__file__).resolve().parents[2]
S = 2048


class Atlas:
    """Collects the pieces, then packs them tall ones first, each as high as it fits."""

    def __init__(self, seed=1925):
        self.pieces = {}
        self.rng = np.random.default_rng(seed)

    def place(self, name, im, inset=6):
        # A rim of its own colours keeps smaller sizes of the atlas clean.
        im = np.clip(im, 0, 255).astype(np.uint8)
        self.pieces[name] = cv2.copyMakeBorder(im, inset, inset, inset, inset, cv2.BORDER_REFLECT), inset

    def save(self, group):
        sheet, rects = np.full((S, S, 3), 96, np.uint8), {}
        line = np.zeros(S, int)
        for name, (im, inset) in sorted(self.pieces.items(), key=lambda p: (-p[1][0].shape[0], p[0])):
            h, w = im.shape[:2]
            spots = [0, *(np.flatnonzero(np.diff(line)) + 1)]
            y, x = min((line[x : x + w].max(), x) for x in spots if x + w <= S)
            if y + h > S:
                raise SystemExit("The atlas is full at " + name)
            sheet[y : y + h, x : x + w] = im
            line[x : x + w] = y + h
            rects[name] = [(int(x) + inset) / S, (int(y) + inset) / S, (w - 2 * inset) / S, (h - 2 * inset) / S]
        out = root / "src/boutiques" / (group + ".webp")
        cv2.imwrite(str(out), cv2.cvtColor(sheet, cv2.COLOR_RGB2BGR), [cv2.IMWRITE_WEBP_QUALITY, 88])
        (root / "tools/storefront/boutiques" / (group + ".json")).write_text(json.dumps(rects, indent=2) + "\n")
        print(group, out.stat().st_size, "bytes, used", round(100 * line.mean() / S), "%")

    def noise(self, h, w, x, y=None):
        y = y or x
        px, py = int(3 * x) + 2, int(3 * y) + 2
        n = self.rng.normal(size=(h + 2 * py, w + 2 * px)).astype(np.float32)
        n = cv2.GaussianBlur(n, (0, 0), x, sigmaY=y)[py : py + h, px : px + w]
        return n / n.std()

    def tone(self, rgb, h, w, *layers):
        return np.float32(rgb) * (1 + sum(a * self.noise(h, w, *s) for a, *s in layers))[..., None]

    def lacquer(self, rgb, h, w):
        """Rubbed lacquer: deep, almost even, with faint polishing marks."""
        return self.tone(rgb, h, w, (0.035, 40), (0.03, 0.7, 14), (0.02, 9))

    def leather(self, rgb, h, w, grain=2.2):
        n = self.noise(h, w, grain) + 0.6 * self.noise(h, w, grain * 2)
        light = cv2.Sobel(n, cv2.CV_32F, 0, 1) - 0.4 * cv2.Sobel(n, cv2.CV_32F, 1, 0)
        return np.float32(rgb) * (1 + 0.07 * light / light.std() + 0.07 * self.noise(h, w, 30))[..., None]

    def shagreen(self, rgb, h, w, step=7):
        """Polished sharkskin: close pale grains, larger along a middle line."""
        im = np.full((h, w), 0.72, np.float32)
        for y in np.arange(0, h + step, step * 0.86):
            shift = self.rng.uniform(0, step)
            for x in np.arange(-step, w + step, step):
                r = step * self.rng.uniform(0.3, 0.46)
                p = (int((x + shift + self.rng.normal() * 0.8) * 8), int((y + self.rng.normal() * 0.8) * 8))
                cv2.circle(im, p, int(r * 8), float(self.rng.uniform(0.98, 1.14)), -1, cv2.LINE_AA, 3)
        return np.float32(rgb) * (cv2.GaussianBlur(im, (0, 0), 0.6) * (1 + 0.04 * self.noise(h, w, 24)))[..., None]

    def marble(self, ground, vein, h, w, wide=1.0, cloud=0.1, slant=2.2):
        """Veins run where slow noise crosses zero, broken and branched by faster noise."""
        im = self.tone(ground, h, w, (cloud, 46), (cloud * 0.6, 14), (0.02, 2))
        m = np.zeros((h, w), np.float32)
        for size, thick, k in ((70, 0.022, 0.85), (34, 0.03, 0.5), (15, 0.05, 0.25)):
            n = self.noise(h, w, size, size * slant) + 0.16 * self.noise(h, w, 7) + 0.05 * self.noise(h, w, 2)
            broken = np.clip(0.55 + 0.6 * self.noise(h, w, 30), 0, 1)
            line = np.exp(-np.abs(n) / (thick * wide)) + 0.22 * np.exp(-np.abs(n) / (thick * wide * 6))
            m = np.maximum(m, k * broken * np.minimum(line, 1))
        return im * (1 - m[..., None]) + np.float32(vein) * m[..., None]

    def metal(self, rgb, h, w):
        return self.tone(rgb, h, w, (0.05, 26), (0.045, 0.7, 20), (0.02, 1.4))

    def velvet(self, rgb, h, w):
        return self.tone(rgb, h, w, (0.09, 26, 9), (0.06, 0.7, 2))

    def weave(self, rgb, h, w, step=4, deep=0.05):
        y, x = np.mgrid[0:h, 0:w].astype(np.float32)
        t = np.sin(2 * np.pi * x / step) * 0.6 + np.sin(2 * np.pi * y / step)
        return np.float32(rgb) * (1 + deep * t + 0.04 * self.noise(h, w, 0.8, 18) + 0.04 * self.noise(h, w, 22, 0.8) + 0.03 * self.noise(h, w, 30))[..., None]

    def pages(self, h, w):
        """The cut edge of a block of paper."""
        n = self.noise(h, 1, 0.3, 0.8) @ np.ones((1, w), np.float32)
        return np.float32((214, 200, 172)) * (1 + 0.09 * n + 0.03 * self.noise(h, w, 30, 1))[..., None]


def photo(path, w, h, box=None, tint=None, low=0, high=255):
    """A picture cut to the wanted shape. box is left, top, right and bottom, 0 to 1."""
    im = cv2.cvtColor(cv2.imread(str(path)), cv2.COLOR_BGR2RGB)
    if box:
        H, W = im.shape[:2]
        im = im[int(box[1] * H) : int(box[3] * H), int(box[0] * W) : int(box[2] * W)]
    H, W = im.shape[:2]
    if W / H > w / h:
        k = int(H * w / h)
        im = im[:, (W - k) // 2 : (W - k) // 2 + k]
    else:
        k = int(W * h / w)
        im = im[(H - k) // 3 : (H - k) // 3 + k]
    im = np.float32(cv2.resize(im, (w, h), interpolation=cv2.INTER_AREA))
    if tint:
        g = np.clip((im.mean(2) - low) / (high - low), 0, 1)[..., None]
        im = np.float32(tint[0]) * (1 - g) + np.float32(tint[1]) * g
    return im
