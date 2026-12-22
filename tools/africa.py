"""Copy the carved panels of the French West Africa pavilion from A45405 and
A45443S, 2000 px plates of the Musée Albert-Kahn.

The animals, serpents and the mask are 60 to 100 pixels wide on the plate. Steep
heights from so few pixels melted from the side, so these lean only a little and
carry the plate's own colours (`calm`). Of the ornaments, seen higher up, only
the shape is taken, as follows.

Each panel is laid flat by its own four corners. Only film grain is taken out.
The panels are cut-out figures on a sunk ground with incised lines, lit by a
high sun behind thin cloud. Two things then tell the form: hollows are dark,
and edges that face down are darker than edges that face up. Both are fitted
at once. No line is drawn by hand, and nothing is sharpened.

python3 tools/africa.py PLATES OUT      write OUT/<name>.npz and a check sheet
python3 tools/sculpture/panel.py OUT/<name>.npz public/sculpture/africa-<name> ...

Needs bm3d and opencv.
"""
import sys
from pathlib import Path

import bm3d
import cv2
import numpy as np

from asie import calm

fine = 220  # pixels per metre
# Plate, corners from the top left clockwise, width and height in metres, depth.
panels = {
    'whale': ('A45405', [(1113, 1093), (1205, 1094), (1205, 1181), (1113, 1181)], 1.6, 1.22, 0.1),
    'elephant': ('A45405', [(1608, 1101), (1683, 1101), (1683, 1179), (1608, 1179)], 1.6, 1.22, 0.1),
    'serpent-north': ('A45405', [(1152, 819), (1206, 826), (1206, 1065), (1152, 1064)], 0.93, 3.57, 0.09),
    'serpent-south': ('A45405', [(1607, 858), (1650, 861), (1650, 1078), (1607, 1077)], 0.93, 3.57, 0.09),
    'rose-north': ('A45405', [(1152, 740), (1206, 746), (1206, 805), (1152, 799)], 0.93, 0.84, 0.09),
    'rose-south': ('A45405', [(1606, 786), (1649, 791), (1649, 842), (1606, 838)], 0.93, 0.84, 0.09),
    'fruit': ('A45405', [(1229, 748), (1590, 783), (1590, 837), (1229, 804)], 6.5, 0.92, 0.09),
    'mask': ('A45405', [(661, 767), (717, 771), (717, 827), (661, 824)], 0.94, 0.92, 0.09),
    'hippo': ('A45405', [(630, 1096), (735, 1098), (735, 1168), (630, 1165)], 1.72, 1.22, 0.09),
    'lion': ('A45443S', [(577, 1042), (666, 1043), (666, 1106), (577, 1105)], 1.72, 1.22, 0.09),
    'signs': ('A45443S', [(658, 746), (866, 758), (866, 803), (658, 791)], 4, 0.8, 0.07),
}


painted = {'whale', 'elephant', 'serpent-north', 'serpent-south', 'mask', 'hippo', 'lion'}


def quiet(a, amount=1.0):
    lab = cv2.cvtColor(np.float32(a) / 255, cv2.COLOR_BGR2LAB)
    return np.float32(bm3d.bm3d(lab[..., 0] / 100, 0.032 * amount))


def heights(tone, deep):
    """Heights from hollows and from edges towards the light, solved together."""
    blur = lambda a, s: cv2.GaussianBlur(a, (0, 0), s)
    log = np.log(np.maximum(tone, 0.04))
    log = log - blur(log, 0.3 * fine)
    spread = np.percentile(log, [4, 96])
    log = np.clip(log / max(spread[1] - spread[0], 0.05), -1, 0.7)
    pad = fine // 3
    t = np.pad(log, pad, mode='reflect')
    v, u = (2j * np.pi * np.fft.fftfreq(n) for n in t.shape)
    # The light falls from above, a little from the right: a face turned up is
    # brighter, so tone drops where the surface rises against it.
    lx, ly = np.array([0.25, 0.97])
    along = lx * u[None] - ly * v[:, None]
    tone_f = np.fft.fft2(t)
    k = abs(u[None]) ** 2 + abs(v[:, None]) ** 2
    slope = np.fft.ifft2(-tone_f * np.conj(along) / (abs(along) ** 2 + 0.1 * k + 0.0009)).real[pad:-pad, pad:-pad]
    slope -= blur(np.float32(slope), 0.25 * fine)
    slope /= np.percentile(abs(slope), 95) * 2
    hollow = np.clip(log, -1, 0.5)
    h = np.float32(0.62 * hollow + 0.5 * slope)
    lo, hi = np.percentile(h, [3, 97])
    h = np.clip((h - lo) / (hi - lo), 0, 1)
    # Cut figures stand nearly level, so the steps are steeper than the tone.
    h = h * h * (3 - 2 * h)
    return np.float32(blur(np.float32(h), 1.1) * deep)


if __name__ == '__main__':
    plates, out = Path(sys.argv[1]), Path(sys.argv[2])
    out.mkdir(exist_ok=True, parents=True)
    only = sys.argv[3:]
    for name, (plate, marks, w, tall, deep) in panels.items():
        if only and name not in only:
            continue
        a = cv2.imread(str(plates / f'{plate}.jpg'))
        m = np.float32(marks)
        (l, t), (r, b) = m.min(0).astype(int) - 24, m.max(0).astype(int) + 24
        tone = quiet(a[t:b, l:r])
        size = (round(w * fine), round(tall * fine))
        to = np.float32([(0, 0), (size[0], 0), size, (0, size[1])])
        h0 = cv2.getPerspectiveTransform(m - np.float32([l, t]), to)
        flat = np.clip(cv2.warpPerspective(tone, h0, size, flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE), 0, 1)
        if name in painted:
            c = cv2.fastNlMeansDenoisingColored(a[t:b, l:r], None, 5, 14, 5, 17)
            k = 2.5
            big = np.diag([k, k, 1]) @ h0
            c = cv2.warpPerspective(c, big, (round(size[0] * k), round(size[1] * k)), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
        if name == 'lion':
            # The statue in front hides the foot of the panel behind the hind leg.
            gone = np.zeros_like(flat, np.uint8)
            cv2.fillPoly(gone, [np.int32([(0, 118), (62, 118), (78, 200), (86, 268), (0, 268)])], 1)
            flat[gone > 0] = np.median(flat[170:240, 120:180])
            flat = np.where(cv2.dilate(gone, np.ones((9, 9))) > 0, cv2.GaussianBlur(flat, (0, 0), 5), flat)
        if name in painted:
            # What stands before a panel: a pale statue at the lion's haunch, a jar at the whale's.
            before = {'lion': [(0, 84), (52, 84), (62, 118), (78, 200), (86, 268), (0, 268)], 'whale': [(0, 218), (50, 218), (50, 268), (0, 268)]}
            if name in before:
                gone = np.zeros(c.shape[:2], np.uint8)
                cv2.fillPoly(gone, [np.int32(np.array(before[name]) * k)], 1)
                c = cv2.inpaint(c, gone, 9, cv2.INPAINT_TELEA)
            # The plate leans to mauve. In the scene these sit in a wall of warm mud, so its
            # hue is brought to where panel and wall stand to each other as in the plate.
            colour = np.clip(c * (88 / c.mean()) * [0.743, 0.805, 0.888], 0, 255).astype(np.uint8)
            h = 0.01 + calm(colour, fine * k, 0.022 if name == 'mask' else 0.05)
            gy, gx = np.gradient(h * fine * k)
            n = np.dstack([-gx, gy, np.ones_like(h)])
            n /= np.linalg.norm(n, axis=2, keepdims=True)
            np.savez(out / f'{name}.npz', h=np.float32(h), n=np.float32(n), metres=w, colour=colour)
            print(name, size, 'painted')
            continue
        h = heights(flat, deep)
        gy, gx = np.gradient(h * fine)
        n = np.dstack([-gx, gy, np.ones_like(h)])
        n /= np.linalg.norm(n, axis=2, keepdims=True)
        local = flat / np.maximum(cv2.GaussianBlur(flat, (0, 0), 0.15 * fine), 0.05)
        np.savez(out / f'{name}.npz', h=h, n=np.float32(n), metres=w, tone=np.float32(local))
        side = np.clip(n @ np.array([0.38, 0.62, 0.68]), 0, 1) ** (1 / 2.2) * 230
        cv2.imwrite(str(out / f'{name}-check.png'), np.hstack([flat * 255, side]).astype(np.uint8))
        print(name, size)
