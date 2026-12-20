# Pomone transom and stair, P23

[Auguste Léon, 5 October 1925, Musée départemental Albert-Kahn, A47152S](https://collections.albert-kahn.hauts-de-seine.fr/document/l-exposition-des-arts-decoratifs-au-bon-marche-pavillon-pomone/617a7a42cf8b8968b337a5d0), CC0. Use the [full plate](../public/photos/full/A47152S.jpg) with the origin at upper left. Rectify the corners (940,741), (1503,709), (1498,1190), (940,1197) to 534 × 435 cm. The fitted projection is unchanged. [Roux-Spitz, reproduced in figs. 26–27](https://www.chartes.psl.eu/sites/default/files/public/media/document/2026-02/08-napolitano_cjm2020-23-02-2026.pdf#page=13) corroborates the stair outline and the zigzags across its top.

The central structure has intersecting sweeps, a diagonal descending left across the sign, a dark angular cell, paired wedges and groups of overlapping pale combs. At (192–241,211–249) cm the spray runs in short oblique rows. Below it the dark divisions are visible between the crescent ridges. Separate raised runs of lead, 124 cut panes, 86 estimated groups of ridged cuts and their smaller sprays all catch the daylight. The exact cross sections, pane tints, tooth counts and metal finishes remain uncertain. The small seam layer sits behind the ridges so it no longer bisects the full depth of the cuts. The model estimates open sky from the reflected ray elevation. It omits individual buildings in that reflection. No luminous patch was transferred from the photograph.

In the lower stair at x550–1600 y1498–1678, a pair of dark bars separates progressively across the bottom four risers. The fitted gaps increase from 24 to 45 cm within a repeat of about 80 cm. The higher rows are denser. The floor plan shows nested chevrons and diverging lanes. Their exact correspondence over a tread and the transition to the platform stay uncertain. Thin raised surfaces approximate the inlay and clear the tread by 2 mm, about 1 mm over the platform.

## Repeatability

Run with Node 24. Outline regeneration needs Python and Shapely 2. Comparison needs Chrome and Python with Pillow and NumPy.

```sh
python3 tools/pomone.py
node --test tests/pomoneGlazing.test.mjs
COMPARE_IDS=A47152S npm run compare -- --details
python3 research/pomone-score.py .test/comparisons/A47152S-entrance-grille.jpg
```

The build tests check the old markers, 481 leading segments including the frame, seating of the cuts, separation across all 513 treads and meeting points for the 42 platform strips. The eight original batches now submit at most 49,498 triangles, including the changes to the front. This geometry uses approximately 607 kB of attributes, instances and indices using the CPU estimate. No new rendering pass.

The diagnostic undoes projection on the scan and model separately at the known corners. No local search or brightness matching. The 1 cm chart uses luma filtered at 1.1 cm for field agreement and the difference between 1.1 and 4.2 cm Gaussian radii for detail. These are **fit controls** on the photograph used for tracing. The paired JPEG is convenient but may differ slightly from the lossless 1280 × 950 trial crop at native (900,690), 640 × 475.

| Lossless field | Old | P23 | Target |
|---|---:|---:|---:|
| Grey p5 / p50 / p95 | 46 / 77 / 135 | 73 / 115 / 155 | 79 / 109 / 149 |
| Field correlation | .282 | .406 | 1 |
| Detail correlation | .085 | .152 | 1 |
| Dark centre detail | .043 | .275 | 1 |
| Oblique spray detail | −.120 | .261 | 1 |
| Shoulder detail | −.230 | .111 | 1 |
| Upper scales detail | .171 | .124 | 1 |
| Lower cluster detail | .127 | .067 | 1 |

Ridge hits compare the strongest positive 15% at ±2 cm in both directions against a ±13 cm horizontal shift. They are sensitive to the density of decoration. In the upper arch the hit fraction is .63 against .49 shifted. In the dark centre it is .59 against .68, so the fine centring is **unresolved** despite improved field contrast. The original glints centred at (337,77) and (491,76) average 163 and 147. P23 reaches 144 and 139, compared with 70 and 104 previously. The dark centre at (251,139) reads 78 against 97.

Earlier isolated pale marks left empty outlines. Larger rims and less glass tilt helped. Putting all the dividing wires forward made conspicuous straight cuts across the slivers. P23 drops the finer seams beneath them. The remaining gaps are the blank interiors of several crescents, overly continuous grey expanses, exact lead crossings and the apparent contrast of the upper scales, about 1.8 times that in the plate. A next trial should trace individual interior strokes in the two losing fields above and reassess the adjacent groups independently.
