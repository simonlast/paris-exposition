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

## Follow-up on the upper scales and lower cups, P30

The field average hid local losses. The upper scales at x290–357 y99–155 cm and the pair below the arch at x177–249 y263–314 cm lost detail across all nine positions in the first comparison. The follow-up trace moves the pale crescents relative to their dark rims, fills in the radial folds where the photograph resolves them and moves the crossing struts away from the ridges. The triangular wedge boundaries follow shifts in tone. The interpretation as separate glass pieces and the folds' precise depth remain uncertain.

The revised model has 124 cut glass sections, 490 leading segments before the applied inscription, 92 swept groups, 18 modelled inner fans and 49,820 triangles in eight batches. The added detail uses about 1.6 kB. Regenerate the same way as above. To test for local losses, retain the original file from each run under a different name.

```sh
python3 research/pomone-score.py --against old/A47152S-entrance-grille.jpg new/A47152S-entrance-grille.jpg
```

Each of nine fixed regions compares signed detail correlation at the registered location and at the eight adjacent 1 cm offsets, pairing old and new at the same offset. A drop of at least .03 at centre and a loss at seven or more positions **fails** the command. The threshold is a study tolerance. Comparing the original JPEG against its lossless rendering changed the tested correlations by at most .016. UNRESOLVED marks r below .10. CONTRAST flags ratios of local detail standard deviation to scan outside .70–1.45. These last two flags request inspection even if the change passes. The offsets are sensitivity checks on the same exposure, not nine independent photographs.

| Local detail r | P23 | P30 | Losses |
|---|---:|---:|---:|
| Scales | .124 | .240 | 0/9 |
| Larger lower field | .067 | .095 | 0/9 |
| Upper cup | .235 | .284 | 0/9 |
| Lower twins | .021 | .264 | 0/9 |
| Right arc | .110 | .262 | 0/9 |
| Dark centre | .275 | .297 | 0/9 |
| Oblique spray | .261 | .235 | 6/9 |
| Shoulder | .111 | .096 | 6/9 |
| Upper arch | .115 | .113 | 6/9 |

P30 field correlation rises to .469, detail to .154. The larger lower field remains worse than the original .127. The scales have 1.64 times the local contrast of the original. Some flatter panels still obscure the character of the thin interior cuts, especially at a low viewing angle where the reflected sky dominates. The test is for registration and local legibility. It cannot identify the precise glass composition or validate the tilt of each cut.

## Two-plate shape checks

In A47153S the same corners fall at (930.87,745.29), (1494.81,712.33), (1490.40,1194.23), (931.46,1202.05). The projective fit used glass outside the name. Omitting the left and right thirds in separate fits moved the corners by less than 0.2 px. Decimals preserve resampling and imply no such precision in the actual building.

With NumPy, Pillow and SciPy installed, run the following from the repository root.

```sh
python3 research/test_shape_layers.py
python3 research/pomone-score.py --layers .test/comparisons/A47152S-entrance-grille.jpg
python3 research/pomone-slivers.py
```

Append any additional candidate files in order. For the sliver check use the lossless 1280 × 950 render specified above. Each trial uses the same geometry projection with no per-region alignment. The short PNG clips the foot, so the layer check omits the lower inscription and trims inputs before filtering if any PNG is supplied.

At blur radii σ = 1.4, 3.2 and 7 cm, compare local curvature and direction. The directional second derivative discards linear brightness ramps. A change of contrast polarity still counts against a match. The weight at each point is the positive part of the dot product of both photograph responses. This discounts marks that fail to repeat. Read each row as reference repeatability followed by signed agreement, the average when shifted ±13 cm horizontally, and relative response magnitude. A repetitive pattern may also score well shifted. Near-zero agreement, reversal of polarity, or a result weaker than its shifted control warrants inspection. Use both images for fitting. These measures do not independently grade beauty, material or the three-dimensional profile.

For the name, pick visible ridge ends in A47152S with up to 1.2 cm centre adjustment and 16° angle refinement. Check against A47153S. Measure 11 samples along 5 cm of shaft against tracks 2 cm either side. Nine of 27 marks overlap letter faces at a majority of samples and are excluded from the exposed count. A visible ridge needs a difference above eight grayscale levels. This fixed check is insensitive to the continuity between neighbouring cuts, so also inspect their contours.

Capture the model directly in Chrome, without resampling the human comparison page.

```sh
COMPARE_IDS=A47152S npm run compare -- --raw
python3 research/pomone-score.py --layers .test/comparisons/A47152S-transom.png
python3 research/pomone-slivers.py .test/comparisons/A47152S-transom.png
```

The same capture path supports the 751 stone probe. Add new fixed windows in tools/crops.mjs. The [M42 review](reviews/M42-pomone.md) records three scales and the failures they exposed. The current generator uses Shapely 2.2 with GEOS 3.14.1. Each pane is identified by one interior chart point so splitting a neighbouring pane cannot change its rolled surface. Update the marks when a new division genuinely replaces an old pane.
