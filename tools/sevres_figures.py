"""Trace Bouchard's line drawings on the fountain of Sèvres.

    python tools/sevres_figures.py <arm0.png> <arm1.png> <arm2.png>

The pictures are the walls of the fountain turned upright with the cameras of
A47066 (the first two) and A47087S (the third), 400 pixels to a metre. The points
below follow the lines by eye. Each is then drawn to the darkest place across the
line and thinned out. Writes src/places/south/sevresFigures.json: strokes in metres, out
from the middle of the fountain and up from the floor.
"""
from pathlib import Path
import json
import sys
import cv2
import numpy as np
from scipy.interpolate import splev, splprep
from scipy.ndimage import gaussian_filter1d, map_coordinates

ROOT = Path(__file__).resolve().parents[1]
ARMS = [
    # A girl who holds up a small animal, and a rabbit that runs off.
    """216,476 205,452 192,435 178,410 172,385 170,350 170,325 177,305 190,280 208,268 228,255 231,240 245,226 260,217 280,216 300,216 315,225 325,243 328,262 325,280 310,292 298,302 294,312 278,309 266,314 282,324 308,331 322,318 340,303 355,285 376,264 395,257 412,264 424,280 430,286 425,300
    362,324 380,330 395,340 401,349 423,352 419,360 409,369 360,385 340,386 310,400 290,412 265,425 250,418 241,405 238,390
    264,365 270,382 275,389 295,387 315,377 330,368 344,353
    264,354 300,364 322,366
    418,369 440,380 480,400 520,422 555,431 590,428 615,417 635,410
    325,470 370,454 390,437 405,426 420,425 440,440 470,452 500,455 530,464 560,475
    527,340 545,355 570,370 590,392 600,400 625,400 655,408 675,428 660,446 640,447
    552,331 585,360 620,379
    610,370 618,345 640,335 658,340 672,360 700,370 740,388 770,405 785,417 810,408 830,405 855,415 875,435 880,445
    805,430 822,421 845,430 865,448 872,458
    674,428 697,432 705,450""",
    # A girl with a cat that stretches along her legs.
    """198,360 200,336 208,313 222,294 240,284 252,272 256,268 251,258 258,244 270,235 280,222 300,219 325,220 340,232 348,250 350,268 345,285 325,297 312,309 295,310 287,313 295,330 305,350 318,372 322,374 345,368 370,356 390,342 405,332
    405,332 390,333 378,332 368,322 366,310 360,307 375,295 398,295 402,286 412,289 430,278 460,274 480,276 500,283 520,291 545,294 580,306 630,332 680,355 730,378 790,405 850,430
    470,361 480,368 510,370 535,370 545,367
    546,357 560,368 590,371 610,378 650,400 680,430 705,452 720,462 750,472 780,477
    362,397 390,385 420,375 450,364 458,362 455,375 435,380 405,384 385,388
    275,385 285,400 300,413
    462,374 480,384 510,397 540,408 570,422 590,425 610,420 625,411 637,400
    332,476 350,475 375,464 400,450 420,435 444,423 455,428 480,447 495,453 530,456 560,463 580,471 597,478
    655,430 645,450 620,470
    228,453 238,478""",
    # A girl with a long-tailed animal on her hands, and a ball.
    """214,470 205,447 190,427 175,400 169,365 170,330 177,305 192,277 212,265 227,255 232,238 245,226 260,216 285,215 302,216 315,227 325,245 327,262 318,285 300,296 290,308 275,307 262,313 250,303
    264,314 270,350 286,379 300,378 325,366 340,356 355,350 380,354
    365,350 357,335 357,320 364,302 385,283 405,267 430,252 455,245 475,233 490,231 498,221 508,224 513,237 504,257 510,267 535,274 570,287 600,307 630,335 655,365 670,390 673,397
    665,390 640,355 610,330 580,315 540,302 505,305 470,296 455,304 420,312 405,315
    400,337 425,325 445,318 458,300 463,297
    437,343 420,352 400,362 365,381 345,382 320,392 290,411 268,420 250,410
    412,365 440,378 480,398 520,418 555,427 590,422 620,409 632,405
    637,415 632,435 612,455 585,473
    305,470 345,458 370,445 395,423 410,419 425,425 455,443 490,449 530,462 560,472""",
]


def follow(points, dark):
    p = np.array(points, float)
    tck, _ = splprep(p.T, s=len(p) * 0.4, k=min(3, len(p) - 1))
    n = int(np.hypot(*np.diff(p, axis=0).T).sum() / 3) + 2
    t = np.linspace(0, 1, n)
    q = np.stack(splev(t, tck), 1)
    way = np.stack(splev(t, tck, der=1), 1)
    way /= np.hypot(*way.T)[:, None]
    side = np.stack([-way[:, 1], way[:, 0]], 1)
    off = np.arange(-6, 6.1, 0.5)
    at = q[:, None] + off[None, :, None] * side[:, None]
    cost = map_coordinates(dark, [at[..., 1], at[..., 0]], order=1) + 0.12 * off**2
    # The cheapest way along the line that does not jump.
    total, back = cost[0], []
    step = np.abs(off[:, None] - off[None]) * 7
    for c in cost[1:]:
        reach = total[None] + step
        back.append(reach.argmin(1))
        total = c + reach.min(1)
    k = [int(total.argmin())]
    for b in reversed(back):
        k.append(int(b[k[-1]]))
    move = gaussian_filter1d(off[k[::-1]], 1.6, mode='nearest')
    q = q + side * move[:, None]
    line = cv2.approxPolyDP(q.astype(np.float32)[:, None], 0.45, False)[:, 0]
    return [[round(float(x) / 400 - 0.05, 4), round(1.35 - float(y) / 400, 4)] for x, y in line]


out = []
for path, text in zip(sys.argv[1:], ARMS):
    g = cv2.GaussianBlur(cv2.imread(path, 0).astype(np.float32), (0, 0), 1.4)
    dark = g - cv2.GaussianBlur(g, (0, 0), 9)
    out.append([follow([[float(c) for c in q.split(',')] for q in row.split()], dark) for row in text.strip().splitlines()])
turn = np.linspace(0, 2 * np.pi, 41)
out[2].append([[round(1.835 + 0.1025 * np.cos(a), 4), round(0.25 + 0.1025 * np.sin(a), 4)] for a in turn])
(ROOT / 'src/places/south/sevresFigures.json').write_text(json.dumps(out, separators=(',', ':')) + '\n')
print([sum(len(s) for s in a) for a in out])
