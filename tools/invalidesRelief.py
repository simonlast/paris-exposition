#!/usr/bin/env python3
"""Reliefs of the great gate of the Hôtel des Invalides, from Cochin's plate.

Plate 3 of Pérau, Description historique de l'Hôtel royal des Invalides (1756),
public domain, leaf 130 of https://archive.org/details/gri_33125010838460, draws
the gate square on with a scale of six toises, 55.4 pixels to the metre. The
figures were traced by hand on it, the trophies stand on blank stone and are
found by their lines. Each outline is swelled like a cushion and the engraver's
shading adds the folds. The depth is ours, everything else is his.

    python3 tools/invalidesRelief.py leaf130.jpg [picture.png]
"""
import base64
import json
import sys

import cv2
import numpy as np

SCALE, MIDDLE, FOOT = 55.4, 728, 1422  # Pixels to the metre, axis, ground.
OUT = 'src/places/city/invalidesRelief.json'

# Outlines in pixels of an enlarged cut: origin, enlargement, points, thickness in metres.
FIGURES = {
    'king': ((565, 162), 1.485, [
        120,178, 95,178, 75,195, 60,230, 50,270, 32,300, 36,325, 50,348, 62,325, 72,290, 90,260, 103,235, 103,245,
        110,280, 92,310, 84,340, 92,365, 97,400, 124,406, 115,385, 106,355, 110,325, 130,305, 150,290, 162,275,
        165,290, 150,310, 155,325, 185,340, 205,355, 215,380, 233,387, 232,365, 222,345, 195,332, 180,315, 192,300,
        208,280, 230,285, 270,288, 295,285, 290,295, 310,298, 318,295, 312,330, 303,365, 312,398, 335,405, 325,385,
        320,360, 328,325, 340,290, 355,285, 385,300, 380,320, 370,340, 350,355, 358,364, 380,350, 395,325, 401,297,
        395,282, 370,270, 358,258, 372,235, 370,205, 362,190, 383,190, 398,193, 410,180, 413,150, 408,120, 400,108,
        375,97, 345,100, 322,120, 310,150, 303,160, 295,140, 270,118, 262,100, 255,92, 262,70, 258,40, 245,28,
        225,30, 215,55, 205,75, 190,90, 176,120, 175,150, 170,162, 190,165, 185,175, 150,178], 1.1),
    'prudence': ((382, 375), 1.758, [
        265,28, 258,48, 262,68, 275,81, 262,98, 240,113, 205,133, 175,138, 180,123, 165,108, 140,100, 132,113,
        140,133, 155,148, 155,165, 143,183, 135,233, 135,263, 110,273, 60,278, 32,303, 45,328, 90,331, 230,323,
        240,331, 365,330, 367,288, 395,273, 415,238, 418,193, 410,148, 385,128, 378,118, 345,88, 310,78, 318,53,
        305,31, 280,23], 0.9),
    'justice': ((818, 375), 1.899, [
        30,38, 90,115, 85,130, 70,145, 45,160, 35,190, 35,230, 60,265, 95,295, 105,330, 118,360, 150,340, 240,355,
        415,358, 400,335, 378,320, 370,295, 345,240, 320,215, 290,195, 255,180, 240,165, 275,155, 290,140, 320,125,
        335,113, 325,100, 285,110, 270,120, 235,105, 205,105, 198,90, 207,65, 198,35, 175,23, 155,40, 153,65,
        165,82, 145,88, 110,90, 95,100, 38,35], 0.9),
    'mars': ((155, 980), 2.25, [
        65,165, 78,155, 90,175, 115,200, 125,182, 165,165, 185,145, 190,110, 180,85, 205,60, 225,40, 243,50, 235,62,
        262,90, 262,110, 255,150, 280,170, 310,205, 355,220, 395,245, 408,280, 400,320, 380,360, 358,395, 345,420,
        365,450, 372,480, 345,490, 340,520, 385,545, 410,575, 65,578, 48,545, 55,515, 95,490, 100,465, 85,435,
        60,430, 30,410, 22,380, 50,335, 75,320, 80,290, 105,270], 1.2),
    'minerva': ((1090, 950), 2.195, [
        45,423, 40,403, 75,388, 85,378, 75,333, 90,318, 125,298, 150,283, 160,248, 195,213, 220,205, 212,163,
        225,138, 205,113, 225,98, 260,133, 265,183, 270,208, 320,243, 355,223, 372,73, 382,38, 388,73, 376,223,
        400,233, 408,268, 398,313, 370,363, 350,403, 362,453, 355,483, 385,488, 388,533, 372,568, 400,593,
        420,618, 80,618, 85,583, 140,568, 110,548, 110,503, 90,463, 55,453], 1.2),
}
# Carving on blank stone: box in pixels of the plate, thickness.
SPRIGS = {
    'lion-left': (382, 566, 582, 640, 0.3),
    'crown-mask': (622, 563, 832, 658, 0.4),
    'lion-right': (876, 562, 1076, 640, 0.3),
    'hercules': (664, 886, 800, 986, 0.5),
    'wreath-left': (405, 952, 556, 1072, 0.28),
    'wreath-right': (906, 948, 1052, 1068, 0.28),
    'arms': (618, 988, 846, 1100, 0.25),
}
RING = dict(centre=541, inner=7.14, outer=8.74, legs=1.1)


def swell(mask, tone, thick):
    """Height in metres: round over the width of each limb, folds from the shading."""
    far = cv2.distanceTransform(mask, cv2.DIST_L2, 5) / SCALE
    body = thick * np.sqrt(np.clip(far / (thick * 0.9), 0, 1))
    soft = cv2.GaussianBlur(tone, (0, 0), 2) - cv2.GaussianBlur(tone, (0, 0), 8)
    h = body * 0.7 + np.clip(soft / 70, -1, 1) * min(0.17, thick * 0.42)
    return np.where(mask > 0, np.clip(h, 0.03, None), 0)


def pack(name, h, tone, x, y, step, out):
    top = float(h.max())
    levels = np.where(h > 0, np.clip(np.round(h / top * 254) + 1, 1, 255), 0).astype(np.uint8)
    out[name] = dict(x=round(x, 3), y=round(y, 3), step=step, wide=levels.shape[1], top=round(top, 3),
                     data=base64.b64encode(levels.tobytes()).decode())


def sample(h, step):
    k = step * SCALE
    size = (int(h.shape[1] / k) + 1, int(h.shape[0] / k) + 1)
    m = np.float32([[k, 0, 0], [0, k, 0]])
    blur = cv2.GaussianBlur(h.astype(np.float32), (0, 0), k * 0.2)
    s = cv2.warpAffine(blur, m, size, flags=cv2.INTER_LINEAR | cv2.WARP_INVERSE_MAP)
    s[s < 0.02] = 0
    return np.pad(s, 1)


def clear(name, box, m):
    """Take out the mouldings that run through or beside a piece of carving."""
    a, b, c, d = box
    y, x = np.mgrid[b:d, a:c].astype(float)
    if name.startswith('wreath'):
        # The round window inside the wreath stays open.
        m[np.hypot(x - (483 if 'left' in name else 977), y - 1036) < 54] = 0
    elif name.startswith('lion'):
        cx = 481 if 'left' in name else 974
        m[(y < 598) & (abs(x - cx) > 21)] = 0
        m[(y > 612 + (x - cx) ** 2 * 0.0035) & (abs(x - cx) < 76)] = 0
    elif name == 'crown-mask':
        m[(y < 598) & (abs(x - 728) > 22)] = 0
        m[(y > 617 + (x - 728) ** 2 * 0.0035) & (abs(x - 728) < 80)] = 0
    elif name == 'hercules':
        far = np.hypot(x - 730, y - 1103)
        m[(far < 152) & (abs(x - 730) > 24)] = 0
        m[(y < 940) & (abs(x - 730) > 34)] = 0
    elif name == 'arms':
        m[(np.hypot(x - 730, y - 1103) > 106) | (y > 1094)] = 0


def lines(cut, gap=11):
    """Carving is where the needle worked: close the gaps between its lines."""
    ink = (cut < 150).astype(np.uint8) * 255
    k = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (gap, gap))
    m = cv2.morphologyEx(ink, cv2.MORPH_CLOSE, k)
    m = cv2.morphologyEx(m, cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5)))
    edge, _ = cv2.findContours(m, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
    cv2.drawContours(m, edge, -1, 255, -1)
    n, tag, stat, _ = cv2.connectedComponentsWithStats(m)
    for i in range(1, n):
        if stat[i, cv2.CC_STAT_AREA] < 160:
            m[tag == i] = 0
    return m


def main():
    leaf = cv2.imread(sys.argv[1], 0)
    turn = cv2.getRotationMatrix2D((leaf.shape[1] / 2, leaf.shape[0] / 2), -0.4, 1)
    plate = cv2.warpAffine(leaf, turn, leaf.shape[::-1], borderValue=230)[450:2000, 60:1500]
    tone = plate.astype(np.float32)
    out = {}
    show = np.zeros(plate.shape, np.float32)
    step = 0.07
    for name, ((ox, oy), k, flat, thick) in FIGURES.items():
        pts = np.float32(flat).reshape(-1, 2) / k + (ox, oy)
        mask = np.zeros(plate.shape, np.uint8)
        cv2.fillPoly(mask, [np.round(pts).astype(np.int32)], 255)
        if name == 'justice':
            for pan in ([298, 140, 290, 200, 318, 210, 305, 150], [365, 145, 340, 215, 382, 215]):
                cv2.fillPoly(mask, [np.round(np.float32(pan).reshape(-1, 2) / k + (ox, oy)).astype(np.int32)], 255)
        a, b = np.floor(pts.min(0)).astype(int) - 2
        c, d = np.ceil(pts.max(0)).astype(int) + 2
        h = swell(mask, tone, thick)
        show = np.maximum(show, h)
        pack(name, sample(h[b:d, a:c], step), None, (a - MIDDLE) / SCALE - step, (FOOT - b) / SCALE + step, step, out)
    step = 0.055
    for name, (a, b, c, d, thick) in SPRIGS.items():
        cut = plate[b:d, a:c]
        mask = lines(cut)
        clear(name, (a, b, c, d), mask)
        h = swell(mask, tone[b:d, a:c], thick)
        show[b:d, a:c] = np.maximum(show[b:d, a:c], h)
        pack(name, sample(h, step), None, (a - MIDDLE) / SCALE - step, (FOOT - b) / SCALE + step, step, out)
    # The trophies follow the arch: unroll it, legs first.
    mid = (RING['inner'] + RING['outer']) / 2
    half = np.pi * mid
    s = np.arange(0, half + 2 * RING['legs'], 1 / SCALE)
    r = np.arange(RING['outer'], RING['inner'], -1 / SCALE)
    S, Rr = np.meshgrid(s, r)
    a = np.clip((S - RING['legs']) / mid, 0, np.pi)
    low = np.maximum(RING['legs'] - S, 0) + np.maximum(S - RING['legs'] - half, 0)
    px = MIDDLE - np.cos(a) * Rr * SCALE
    py = RING['centre'] - np.sin(a) * Rr * SCALE + low * SCALE
    roll = cv2.remap(plate, px.astype(np.float32), py.astype(np.float32), cv2.INTER_LINEAR)
    h = swell(lines(roll, 19), roll.astype(np.float32), 0.42)
    step = 0.07
    pack('trophies', sample(h, step), None, 0, 0, step, out)
    out['ring'] = dict(RING, mid=mid)
    json.dump(out, open(OUT, 'w'), separators=(',', ':'))
    if len(sys.argv) > 2:
        cv2.imwrite(sys.argv[2], np.clip(show * 255, 0, 255).astype(np.uint8))


main()
