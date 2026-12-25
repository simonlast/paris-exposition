# Pomone dining window · a moving reflection

The [June exposures](M77-dining.md) agree on a pale last light and much darker bars. They show too little of the room to identify its contents, the glazing finish or a specific reflected building. The four divisions and recess stay in place. O11 keeps the estimated pale backing. As a visitor approaches, clouds cross the upper lights and the edge of the opposite roof moves across the lower ones. At a distance the pane still reads almost opaque.

## What the window sees

The entrance probe sits on the other side of the building. In a local ray check every one of 53,909 samples reprojected into opaque geometry within 7 m of that probe. O5 used a separate local cube, including its own sky. The cloud movement was convincing in the approach but weak on a sideways walk. The new solution stores the outward half of the view and uses the live sky wherever it is visible.

* [Capture](../../tools/diningField.mjs) loads the assembled district at walk lighting. Six temporary 256² faces see the surroundings with the sky dome hidden and background cleared. A neutral image replaces the previous field during capture to avoid feedback.
* [Packing](../../tools/diningField.py) filters the faces in linear light, blends the first two reduced levels at 85/15 and averages four samples per texel on a stereographic chart. RGB carries reflected colour weighted by coverage. Alpha carries geometry coverage. Transparent texels must stay black, including after WebP encoding. Invisible RGB in early files caused a violet fringe near the rails.
* The [receiver](../../src/places/pomone/pomone.ts) checks the reflected direction against the projecting jambs, rails and uprights. The [field lookup](../../src/renderer/outward.ts) mixes the local return with sky through open areas. The sheet model uses 2F/(1+F) for the two surfaces of a clear parallel sheet and scales the diffuse return by the remaining fraction. The overall daylight gain, overcast fill, backing and metal finishes are estimates.
* The [chart](../../src/places/quays/diningField.ts) is 192², 144 KiB of RGBA8 without mipmaps. The trial WebP was 23,260 bytes. The six-face O5 comparison was 332,898 bytes and about 2 MiB of mipmapped RGBA8. The dining window needs one additional chart lookup and no additional live scene render. The sky is sampled separately. Neighbouring architecture stays fixed in the field, with a muted return under cloud. Changes in sunlight do not recast shadows within that image.

## Why the reflected roof moves

A fixed 24 m projection assumed the same depth for both the Ganterie coping and Primavera. From the June camera the assembled geometry blocks all 69 exposed test rays in the upper sample, with a median range of 72.7 m. The fixed lookup admitted 52.6% sky there. At 34 m this fell to 25.9%. O11 admits 8.7%. In the lower sample all 72 rays remain blocked in all three trials.

O10 intersects the two planes bounding the near corner and limits range to the far hall. O11 instead blends reciprocal depths according to bearing. The chart centre is (32.94, 3.22, 118.06) m. The offset to the near coping corner is 9.09 m toward −X and 10.035 m toward +Z, including its 45 cm overhang. For a reflected world direction r take the smaller of −r.x/9.09 and r.z/10.035. A smoothstep carries that rate from the reciprocal distance of Primavera's centre (74.76 m) to that of the coping corner (13.54 m). Both ranges come from the site plan. Downward rays use the ground first if closer. This gives continuous lookup coordinates without a depth map. A change of slope is still possible where the two rates cross.

A CPU study compared bilinear coverage against the first reflected hit among nearby opaque shadow casters. Of 455 stations, 424 were walkable. Each sampled a 29 × 21 grid over the pane, excluding points hidden from the eye and reflections within 60 cm handled by the frame. The 193,980 remaining samples covered a straight approach, a crossing, a diagonal and four arcs at 2.2, 5.4, 9.8 and 14.4 m. Mean absolute coverage error in percentage points fell on all seven paths.

| Projection | All | Approach | Crossing | Diagonal | 2.2 m arc | 5.4 m | 9.8 m | 14.4 m |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Fixed 34 m | 9.37 | 3.03 | 8.02 | 7.65 | 3.84 | 8.10 | 12.95 | 18.16 |
| O10 | 8.00 | 2.24 | 6.57 | 7.05 | 2.63 | 6.90 | 11.43 | 15.81 |
| O11 | 7.88 | 2.22 | 6.35 | 6.91 | 2.58 | 6.75 | 11.27 | 15.71 |

Of 5,019 changes between a clear and blocked ray at adjacent stations, 80.2% moved the O11 coverage in the corresponding direction, against 75.2% at 34 m. A 0.6 mm lateral eye shift with the front visibility mask fixed changed coverage by 0.006 percentage points on average and 1.35 at peak, slightly above the 1.14 peak at 34 m. This measures projection stability. It excludes cutout foliage, transparent surfaces, objects beyond 100 m and any newly exposed region. Off-axis errors persist, particularly where the near roof obscures a more distant one.

## Plate and walk checks

Use the [same fixed regions](../pomone-opening.py) for both 22 June photographs. They are two exposures at effectively the same camera position. The last two columns below give median changes in displayed luma when a reflected point switches between building and sky. Positive means brighter on the sky side. O9 had only selected walking views.

| Trial | Upper pane / wall | Rail / lower pane | Approach | Sideways |
|---|---:|---:|---:|---:|
| A45587S / A45588S | .872 / .894 | .752 / .697 | | |
| M77 | .890 | .657 | +7.71 | −3.01 |
| O5 local cube | .880 | .734 | +7.95 | +2.24 |
| O6 outward field | .900 | .685 | +6.50 | +0.20 |
| O7 brighter sky | .936 | .689 | +17.62 | +7.94 |
| O8 corrected packing and rail edges | .905 | .689 | +20.24 | +9.80 |
| O9 softer sky, fixed 34 m | .875 | .689 | — | — |
| O10 near corner | .864 | .689 | +17.31 | +10.85 |
| O11 blended depths, lighter finishes | .885 | .720 | +16.55 | +10.74 |

At 1260 × 810, seven approach and eight lateral images were compared at common world points on a 96 × 80 grid, away from rails, edges and most of the interface. Of 3,102 approach and 2,926 lateral transitions, 99.9% and 76.8% respectively were brighter on the sky side by more than two levels in O11. O10 reached 99.8% and 78.4%. Bright masonry or dark clouds can legitimately reverse that sign. O11 changes the rail and backing finishes too. The improved plate ratios cannot be assigned to projection alone. The upper pane remains five levels brighter than the lower one, against about −1 and +1.5 in the scans.

## Recheck

Regenerate the field after changes to the district, its materials or the capture origin. Run from the repository root with Chrome and the Python environment installed. The byte comparison applies to a repeat bake on the same rendering stack. The table records development trials. The following checks reproduce the current field, the two plate measurements and representative views.

```sh
PYTHON=.venv/bin/python node tools/diningField.mjs
PYTHON=.venv/bin/python node tools/diningField.mjs --check
node --test tests/pomoneGlazing.test.mjs
COMPARE_IDS=A45587S COMPARE_DIR=.test/dining node tools/compare.mjs --raw
.venv/bin/python research/pomone-opening.py .test/dining/A45587S-salons.png
npm run build
QA_DIR=.test/dining node tests/snapshots.mjs gardenWindow diningSky gardenAngle gardenBevel gardenTurn
```
