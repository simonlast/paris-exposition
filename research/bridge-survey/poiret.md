# The stair of the blue Poiret boat

The [April photograph by Agence Rol](../../public/photos/full/751.jpg) shows the near side of the planted staircase at the bow. Look below the bridge at x 180–4200, y 4650–5650 on the 8470 × 6167 scan. [Auguste Léon, 10 June](../../public/photos/full/A45420S.jpg) resolves the other face at x 470–1160, y 1280–1815. Both show two clipped shrubs in square tubs along each margin of a tread and a short crossed screen between the tubs. On Rol’s side the dominant dark lines rise to the right. Secondary lines cross them, particularly near x 2200–2540 and on the short screens. The [May view from Invalides](../../public/photos/full/A73764X.jpg) constrains the hull and trim but hides this part of the boat.

**Revision.** [PC26 and the opposite row in Rol](poiret-pc26.md) supersede the width and tread count below. Keep this first estimate to reproduce the one-sided fit.

## Measure the run

Use the [registered Rol camera](../../src/archive/matches.ts) with native dimensions, shift and roll. Measure local X towards the bridge, Y up from the water and Z towards the quay. To convert bow coordinates to world, add 3 m to X, rotate about Y by −2.88°, translate by (−4.63, −8, −2.35), rotate about Y by +5.71° and add (−49, 0, 56). The [hull, four standards and waterlines](iron.md) supply this frame. Use the current hull pose for all trials.

Back-project to the approximate Z +2.30 m plane of the side. A line from (1200,5590) to (1285,5490) spans about 0.252 m horizontally and 0.251 m vertically. For an independent pitch estimate, sample X 7.5–9.0, Y 1.20–1.65 at 300 points/m, bilinear on encoded grey. Subtract each row’s mean and average the magnitudes of the horizontal Fourier transforms. The strongest peak occurs at ten cycles per 1.5 m. There is also energy at five and fifteen cycles. A 0.15 m pitch is an approximation. The relief, shadows or alternating spacing could account for secondary peaks.

The eight selected tread ends below are near the outside corner of the nosing and the dark edge of each riser. The soft transition spans about 10–16 px. Rectifying the successive positions gives seven runs near 0.875 m and rises near 0.145 m. To reproduce, use the corner marks in the [boat test](../../tests/quayBoat.test.mjs), intersect each ray with the side plane and take consecutive differences. The listed errors use the actual outer nosing corners at Z +2.35 m. These are fitting residuals.

| Rol corner, native px | Horizontal error, px | Vertical error, px |
| --- | ---: | ---: |
| 440, 5470 | −2.8 | +6.8 |
| 774, 5466 | −4.5 | +6.1 |
| 1095, 5461 | −3.9 | +6.5 |
| 1404, 5455 | −1.5 | +8.0 |
| 1705, 5449 | −0.9 | +9.7 |
| 1997, 5446 | −0.5 | +8.5 |
| 2280, 5442 | 0.0 | +8.4 |
| 2555, 5437 | 0.0 | +9.4 |

The broad edge after the last tread runs through approximately (2559,5477), (2876,5420), (3299,5336) and (3810,5246). At Z +2.20 m these imply a top near Y 1.12 m from X 12.0 to 16.45 m. Moving the assumed plane 0.30 m changes height by about 9 cm. The exact thickness, outline and support are unknown. The inboard deck, loose furniture and dark opening at the stairhead need separate evidence for their depth or permanence.

## Decisions and limits

- An initial weave kept fourteen short treads. It improved the angle but left 28 of 56 pots overhanging and a 9 mm gap behind the inner screen. The revised lattice uses the original stair backing with 1 mm engagement. The dominant and secondary heights and blue paint are estimates.
- Nine planted treads at 0.836 m, retaining the old upper edge, gave 67.47 px RMS across the eight fitted corners. The horizontal error reached 114 px at the upper end. Continuing the measured 0.875 m pitch gives nine treads from X 4.115 to 11.99 and an upper cabin edge at X 7.115 in the boat frame. The uppermost riser disappears into the plate border. The exact count depends on that extrapolation. RMS falls to 8.37 px. The residual vertical bias is comparable to the width of the transition.
- The cabin shortens by 0.385 m, retaining all seven openings. In the Invalides view the fourteen river-side window trims move by at most 1.30 native px. Waterline errors remain 26.0, 12.8 and 19.6 px. The four Rol standard errors remain within 36 px horizontally and 87 px vertically. The original hull and moorings are unchanged.
- The three boats total 64,528 triangles in 20 batches, up from 62,856 triangles in the same 20 batches. No new materials or render pass are needed.

## Repeat

From the repository root run the following commands.

```sh
node --test tests/quayBoat.test.mjs
npm run compare -- --west
```

The CPU test measures the eight actual corners, all 36 pot contacts, spacing, orientation and contact with the 4.58 m backing. Inspect the regenerated 751, bow and A73764X moorings views at the same size. For an appearance check on the 1896 × 711 Rol pair run the following code. This small window tests the direction of visible lines. It does not measure colour accuracy or the geometry of individual strips.

```sh
.venv/bin/python - .test/comparisons/751.jpg <<'PY'
import sys
from PIL import Image
import numpy as np
from scipy.ndimage import gaussian_filter

im = Image.open(sys.argv[1]).convert('L')
assert im.size == (1896, 711)
for x in (94, 1048):
    a = np.asarray(im.crop((x,642,x+80,652)), float)
    dy, dx = np.gradient(gaussian_filter(a, 0.4))
    phi = np.degrees(np.arctan2(-dx,dy)) % 180
    g = np.hypot(dx,dy)
    print([float(g[(phi>=k) & (phi<k+30)].sum()/g.sum()) for k in (120,75)])
PY
```

| Pair or trial | Rising to the right | Near vertical | Technical /4 | Aesthetic /4 |
| --- | ---: | ---: | ---: | ---: |
| Rol | 69.1% | 4.9% | | |
| L10, stretched lattice | 8.9% | 35.4% | 2.45 | 2.10 |
| S1, continuous diagonals | 23.9% | 12.6% | 2.95 | 2.55 |
| S3, original cabin edge | 38.4% | 9.6% | 3.10 | 2.80 |
| S4, constant measured pitch | 39.1% | 10.0% | 3.30 | 2.95 |

These independent still-image judgments concern the stair and bow at the registered and opposite oblique views. Four means indistinguishable at the resolution of the evidence. S4 best preserves the paired planters, screen, stair spacing and raised foredeck. The nearly spherical shrubs, patterned tread shadows and abrupt, bare foredeck remain conspicuous. The narrow samples are sensitive to phase and camera placement. Keep the measured rise, physical contacts and the June check ahead of a higher image score.
