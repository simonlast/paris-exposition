# M54 · From bark to the skyline

This is an iteration across F01, Q03 and A05. None of the ten scenes meets final acceptance. Repeat the three scene reviews after the larger blockers are addressed.

## Canopy

The previous close view still showed broad yellow sheets on smaller shoots. The new lower tips have six laterals and 144 curved blades per template. They take over from the same anchor between 10 and 5.6 m. A bent ring follows the lower leader through the elbow, keeping the lateral attachments clear. The larger shoots still exchange with the permanent layer out to 16 m. The main camera can use both layers, while mirrors and cached shadows keep their own stable representation. [Bark scan, cost and build](../../docs/history/ENGINE.md#compressed-wood-and-construction-cost).

The permanent mesh went from 700 to 698 triangles per form. The new terminal mesh adds 804 triangles per visible instance and at most one draw. Its shared geometry and instance buffer add 51,544 bytes. The geometry fixture uses 862,696 of 870,400 bytes, excluding texture storage. There are 15,788 large and 14,236 terminal anchors. The four batches peak at 102, 101, 100 and 150 against capacities of 128, 128, 128 and 160.

* **Adversarial geometry check.** Follow a 13 m retreat under Pomone in 131 frames. Maximum change in green coverage per 10 cm was 0.563 percentage points overall and 1.574 in any quarter. Disabling the terminal fade caused 7.455 in one quarter. Hard switching the larger shoots caused 3.400. Removing the small tips failed the near coverage check. This is a colour proxy at one crown. Both mirror times reproduced the full reference cutout before and after passing close.
* **Independent visual check.** Technical / aesthetic on a four-point scale for the walking links. Grain 3.1 / 2.7, bend 3.2 / 2.8, overhead leaves 3.0 / 2.7, low branch 3.2 / 3.0, into the light 2.8 / 2.6. The bent branch reads best. Straight Y junctions remain conspicuous against the sky. Some middle-distance sprays become horizontal strips. The lower edge of each blade clips the petiole. Rebuild those stems and check attachment at lower mip levels.
* **Lighting countercheck.** Fourteen rays from the trunk centre toward the sun hit solid occluders about 6.4 m away. Painted shafts of light here would contradict the model. Test contact and softened branch unions and inspect a separately exposed tree.
* **Plate check.** [A73764X measurements](../foliage/upstream.md) improved the skyline RMS from 10.75 to 7.24 px. The body sky result of 5.21% against 5.19% hides the dense right shoulder at 24.97% against 36.94%. Garden, Primavera entrance and dome body fractions held at 14.54%, 9.28% and 2.79% versus 14.62%, 7.66% and 1.27%. Keep the local and global diagnostics separate. On whole-frame edge recall nine comparable scenes range from −0.161 to 0 percentage points versus M53. The A47195 reference panel differed at pixel level so the automatic change map was skipped.

## Bridge and shop

[Door rails](../acropole.md#acropole-door-scrolls) are physically seated in the door leaves. An independent review rated the wires 3.25 / 3.1 and the door view 2.6 / 2.45. In the left comparison the upper pane median is about 105 versus 180 in the plate, while below the rail it is 166 versus 158. Separate reflected and transmitted light before judging the mounting depth. Inspect the empty rear surround and the pale object in the right case.

[Western key](../bridge-survey/portal/key.md) has a closed seat below the folded pendant, six short lips and a domed button. The modern oblique b2 lip control improves from 21.23 to 15.02 px RMS and frontal c10 goes from 11.72 to 12.02. These controls estimate highlights. The wider c17 residual is still 78.92 px. The flanking sculptures remain missing. The early beading study scored 3.2 / 2.9. It looked too shiny in motion. Keep the count provisional and reduce the normal response toward the rim.

Reproject visible casting hits while flying from 2.1 to 4.03 m at 1.45 and 3.6 m/s. Green channel excursions above 22 levels dropped from 1.66% and 4.16% with strong normals to 0.16% and 1.00%. A flat negative control lost local contrast, scoring 6.76 against a floor of 8.5. The current button scores 11.33 and 11.36. This checks displayed sparkle and detail, independent of timing.

## Timing

M5 Chrome on Metal, 1925 × 1246. The M53 fixed-batch trial preserved 146 RGBA controls, saving 4.48% of submitted triangles on the avenue and 1.62% on the river. The integrated build passed the 96 visibility checks. No shader or link activity on the measured routes.

| Walk | Completed fps | Late callbacks | GPU p95 ms |
|---|---:|---:|---:|
| Pomone | 59.81 | 0 | 13.40 |
| Primavera | 59.81 | 0 | 11.25 |
| DELZA backwards | 59.85 | 0 | 13.98 |
| DELZA diagonal | 59.17 | 3 | 16.03 |
| Avenue | 58.87 | 4 | 14.67 |
| Crossing | 59.77 | 0 | 15.47 |
| River | 59.35 | 2 | 14.51 |
| Garden | 59.55 | 1 | 12.50 |

Diagonal and avenue exceed two late callbacks. A separate diagonal repeat had one. City plus worker wait took 84.8 and 86.2 ms versus the 100 ms limit. The separate DELZA pass benchmark failed. Contact medians were 5.26 and 6.12 ms against 5. The repeat also missed the scene and sum limits at 8.75 and 17.93 ms. Keep these failures open.

## Reproduction

Run each timing command alone on the target laptop. Retain failures before rerunning.

```sh
npm run check
npm run test:canopy
.venv/bin/python research/foliage/light.py .test/canopy
.venv/bin/python research/foliage/skyline.py .test/canopy
node tests/keyMotion.mjs
npm run test:visibility
npm run test:depth
npm run test:river
npm run test:britain-floor
npm run test:glass-motion
PYTHON=.venv/bin/python node tools/probe.mjs --check
node tests/snapshots.mjs lowBranches treeGrain trunkBend leafStudy sunward riverTrees doorPlate doorWire doorReturn quayPendant quayFlower
node tests/motion.mjs --m5
node tests/motion.mjs --m5 canopy
node tests/performance.mjs
```
