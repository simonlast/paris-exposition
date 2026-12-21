# Q01 · the stone at the crown of the western passage

The central stone is wider than either neighbour. It has a narrow, separately lit right flank and a rounded toe below both adjacent rolls. The [original section](README.md) measured the visible strip correctly. It assigned that strip to two shallow courses meeting at the axis. The oblique view also supports a different interpretation, in which a single projecting stone exposes its short return.

## Evidence

- [Rol 100132, 21 April 1925](https://gallica.bnf.fr/ark:/12148/btv1b53145086f) at the native 8470 × 6167. Inspect x7660–8380 y3130–3790. Near y3470 the left valley is at x7849. The two darker right lines are around x7950 and 7975 with a light line at x7960. The rounded toe drops to y3675 around x7912. The dark transition at x7870 is about y3640 and at x7970 about y3647. These are approximate image readings, including shadow and occlusion.
- [Chabe01, Pont Alexandre III Paris 9, 2017](https://commons.wikimedia.org/wiki/File:Pont_Alexandre_III_Paris_9.jpg), x3120–3400 y2340–2585. The southern opening viewed more nearly from the front has a broad, light central block with the same low toe. [Florian Pépellin, 2025](https://commons.wikimedia.org/wiki/File:Pont_Alexandre_III_depuis_Rive_gauche_de_la_Seine_%28juillet_2025%29.JPG), x2500–2730 y1070–1295, shows a comparable corner with a narrow returned edge and a lit top bevel. These are modern controls for profile only. Neither is evidence for a specific finish in 1925.
- At the nominal plane of the grooves the original [fillet](strip.csv) is about 9–14 cm wide. Using the [Rol camera](../rol/README.md), projecting the axis z=63.6 m at y=−1.724 m and outward relief 0.198 m gives approximately (7909,3676). Changing the depth by 1 cm moves this mark by about 2.4 pixels horizontally. Depth and sideways registration remain coupled. The available IGN point sample had no southwest returns within the 4 m crown window between y−1.9 and −0.2. The geometry is a hypothesis.

## Verification

Run `node --test tests/parapet.test.mjs`. On the built geometry, 2,052 frontal rays cover the crown and both adjacent beds. Another 1,710 cross the underside at ten depths, including the rolled transition, the plain cylinder and the end of the 16 m section. A separate test compares the centre with the neighbouring faces and checks its lowered toe from the Rol camera.

The first trial omitted a right-hand course and failed 741 of 3,762 coverage rays. It is rejected. The corrected versions retain distinct joint counts as the two sides of this fitted fan are unequal. This reconstructs only the visible convergence. The precise count behind the cornice and hidden right edge is uncertain. Shared mesh tests found continuous first hits through all four portals at 99 positions each, including the bridge into the central lining. The northern and eastern copies are analogies, not four independent surveys.

## Selection

The first closed, splayed version K3 fitted the Rol angle but failed head-on. Its front valley spacing in pixels was 126 / 103 / 76 for left, key and right. The nearly frontal 2017 photograph gives about 37 / 57 / 38 between x3190, 3227, 3284 and 3322. K5 gives 91 / 120 / 82 in the same synthetic view as K3. In section at height −0.70 m, the three spans are 385 / 530 / 355 mm to within the 5 mm ray interval. The two neighbours again have similar widths and both are narrower than the key.

K5 fits a 560 mm head with 60 mm lateral offset, an angular centre 1.23° off the vertical and a 169 mm peak above the joint plane. The toe projects to (7900,3674). The outer grooves at y3340 are x7842 and 7987. K6 widens the head to 574 mm and places the toe farther left at (7898,3674), with little gain in the edge registration. Prefer K5. The offset describes this fitted set of joints, without claiming a surveyed offset of the whole arch. The right bevel still catches less light than in Rol. At close range the toe is smooth and the groove very sharp. Period edge wear and precise side profile remain unresolved. Technical agreement 3.25/4, visual agreement 3.1/4.

K5 reduces the uninstanced shell by 264 triangles and 6,448 buffer bytes, with unchanged materials. After integration, compare the entire registered stone crop with the earlier joint and course controls using `python research/bridge-survey/portal/judge.py .test/comparisons/751-stone.png`. The tight crown comparison uses a different crop.

The integrated full stone control found 55 of 55 horizontal marks, 33 of 34 fan grooves, 17 of 17 intrados marks and 11 of 11 arrises. The respective RMS errors are 1.3, 4.3, 5.8 and 1.5 pixels. Relative illumination error is 0.038. On the 1280 × 950 frontal inspection the light patch at (550,680) under the crown projects through both mouths onto the southeast apron. The flanking rays at x525 and x588 hit the lining. The patch is visible in the old opening as well.
