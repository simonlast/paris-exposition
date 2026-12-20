# M43 and M44 · Pomone glass profiles

The three studies below isolate the smaller folded shapes inside the broad arcs. M43 combines L3 and R5. M44 builds H6 on that result. Keep the fixed scan coordinates across all three and use the paired lossless controls in [the previous review](M42-pomone.md). No change to the finish, exposure or sun was used to fit the outlines.

## Four small crescents left of the heart

The same horizontal courses on the four crescents are visible in Léon's [A47152S](https://collections.albert-kahn.hauts-de-seine.fr/document/l-exposition-des-arts-decoratifs-au-bon-marche-pavillon-pomone/617a7a42cf8b8968b337a5d0) and [A47153S](https://collections.albert-kahn.hauts-de-seine.fr/document/l-exposition-des-arts-decoratifs-au-bon-marche-pavillon-pomone/617a7a42cf8b8968b337a5d1). At chart x145–222, y124–192 cm M42 shows narrow glints with deep black gaps. The photographs have broader light faces above short troughs. Both views informed the design. They have little stereo separation and cannot resolve the profile in depth.

The shoulder profile retains the endpoints of all 33 measured ridges. It turns down 2 mm from the crest at 53% of the way to the upper valley, then runs more steeply into the fold. Those proportions are estimates. This adds four triangles per tooth and changes neither glass finish nor stroke locations. There are no extra draws. L3 keeps all four dark returns. L5 buries the upper two returns and sharpens only these two crescents. It leaves the smaller low crescent dim and the lower right end oddly heavy.

Both-plate ridge agreement from the fixed chart in `research/pomone-score.py --layers` is tabulated below. These are scores for the four groups alone. The trial choice used these views, so the scores measure the fit.

| Variant | 1.4 cm | 3.2 cm | 7 cm |
|---|---:|---:|---:|
| M41 | .070 | .255 | .433 |
| M42 | .257 | .361 | .289 |
| L1 recessed webs | .206 | .259 | .302 |
| L2 recessed webs and moved lead | .246 | .237 | .205 |
| M42 and moved lead | .297 | .343 | .225 |
| L3 four shoulders | .310 | .482 | .442 |
| L5 upper pair | .291 | .441 | .482 |

**Prefer L3 of these captures.** Its whole-panel scores move from .171 / .308 / .403 to .172 / .312 / .409. The lower facets are clearer. The web behind the top-right crescent remains much darker than either plate.

### Optional short divider

In both plates the pale branch descends along the left edge of the small bottom cluster near (166,170), (165,179), (164,185), (163,191), (162,197) cm. The M42 divider crosses five raised teeth of the taller right cluster instead. L6 combines L3 with a branch from (171,159) through (167,166) to (160.5,207.7), moving the old upper joint down 5 cm. At nine equal interval midpoints along each crest, rays from the A47152S station to the actual local triangles find 14 of 297 samples covered by leading on M42 and L3, none on L6. The contact evidence favours moving this line. The changed reflection on the three adjoining panes has to be compared in the combined render before adoption.

The divider cleared the samples but lost broad contrast in the combined view, so L3 retained the existing divider.

## Right shoulder of the Pomone transom

**Prefer R5.** A47152S and A47153S show the broad overhead arch meeting the crossbar near (413,69), with no matching broad highlight or edge below it. At the supposed continuation through x439 the fine teeth continue across the footprint. The separate outer arch near x477 remains clear. R5 keeps the earlier cubic samples through y64.8, stops at the crossbar and joins the lower crosspiece to a narrow diagonal. The exact endpoint under the crossbar is inferred. R4 retains an unsupported pale bar cutting through the return.

Coordinates in cm from the top left of the 534 × 435 cm chart. Source quadrilaterals, clockwise from upper left, are (940,741) (1503,709) (1498,1190) (940,1197) and (930.87,745.29) (1494.81,712.33) (1490.4,1194.23) (931.46,1202.05). These exposures corroborate shape at nearly identical viewing angles. They cannot independently establish relief depth.

For each segment, average grayscale along its tangent. Measure range across a ±2.5 cm normal window after 0.48 cm blur. Values below are 8-bit levels in the two plates.

* The retained crossbar (409,69)–(444,71.5) gives 31/36, the separate outside bend around (475,150) gives 25/30.
* Along the removed arc, sections y74–96, 96–122, 122–152, 152–168, 168–204, 204–244 give 5/5, 3/4, 6/6, 17/22, 5/4 and 6/5. The exception crosses the dark rim of a fluted return. Neither scan shows a continuous pale rail.
* The measured diagonal (438.7,162)–(413.6,207.2) gives 61/75 with a peak 1.1 cm from axis and trough at −1.5 cm. The seam running (423,150) through (451.5,171.8) toward (475,189.5) gives 34/40 then 25/31. Treat these as metal bordering panes. Two fine rear seams crossing the tips lack clear support and were removed independently of pane generation.

| Region | M42 | R4 | R5 |
|---|---:|---:|---:|
| x430–518 y127–205 | .245/.202 | .348/.226 | .409/.258 |
| x398–518 y60–245 | .146/.248 | .177/.235 | .213/.260 |
| x485–516 y161–211 | .332/.332 | .477/.663 | .477/.665 |
| x438–469 y135–176 | .025/−.088 | −.025/−.025 | .057/−.128 |

Pairs are image correlations with A47152S after subtracting Gaussian blurs at 1.4 and 5.6 cm, then at 3.2 and 12.8 cm. R5 opens up the principal ridges and retains the folded fields and downward tips of the two smaller groups. The isolated large C still has poor broad contrast. A too-pale pane below it and an exposed bright point near (426,98) deserve separate review. The latter region had been hidden in R4. No exposure or material changes in this comparison.

CPU checks in R5 give 317 of 324 clear samples along 36 crest edges from the A47152S station, against 303 in R4 and 287 in M42. The 15 glazing tests pass including joints, relief and the new six-ray sightline check. R5 alone has 49,613 triangles and substrate area 18.5903 m².

## Nested folds beside the heart

Auguste Léon’s [A47152S](https://collections.albert-kahn.hauts-de-seine.fr/document/l-exposition-des-arts-decoratifs-au-bon-marche-pavillon-pomone/617a7a42cf8b8968b337a5d0) and [A47153S](https://collections.albert-kahn.hauts-de-seine.fr/document/l-exposition-des-arts-decoratifs-au-bon-marche-pavillon-pomone/617a7a42cf8b8968b337a5d1) both show five pale slanting cuts at x290–305 y103–116, a high arch at x309–331 y95–107 and a wider U at x324–356 y128–145. Coordinates are centimetres from the upper left of the rectified glass. The strips turn along the border. In the U they stay close to vertical while their ends follow two curves. Both plates were used to fit the drawing. Their viewpoints are too similar to establish depth independently.

In M43 the eight radial groups overlap at the high arch. H1 traces individual ridges and H2 widens their upper faces. H3 places the thin diagonal beside the U. Along (325,91)–(362,140), average grayscale across a ±2.5 cm perpendicular strip varies by 40 and 49 levels in the two plates, against 8 and 8 along the old (311,86)–(367,168) line. H4 ends the bright ridges at the inner edge instead of extending the bright face to the triangular tip. H5 drops the 6.6 cm lower rail by 2.8 cm, preserving the slope. Both sources show a third short horizontal stroke at x301–305 y174 immediately above this rail. H6 corrects the upper-left group, drops an unsupported tooth and refines the small ridges below. The web folds, depths and finishes are interpretations.

| Trial | 1.4–5.6 cm | 3.2–12.8 cm |
|---|---:|---:|
| M43 | .358 | .558 |
| H1 | .417 | .583 |
| H2 | .437 | .590 |
| H3 | .499 | .624 |
| H4 | .571 | .687 |
| H5 | .625 | .690 |
| H6 | .651 | .712 |

These are local A47152S correlations on x265–362 y85–168. Use the four source and 1280 × 950 render corners from `research/pomone-score.py`, rectify grayscale to 1068 × 870 with bicubic sampling and subtract Gaussian blurs with the listed sigmas before clipping to the window. No exposure fit or shift search. The existing `--against` controls improve from .271 to .629 for scales, .308 to .593 for upper cup and .093 to .370 for shoulder, with no regional regression. The shoulder still loses broad shape agreement at 7 cm (.686 to .650 in `--layers`). The scales have 1.63× source detail contrast and the smooth fields behind the bright cuts look too regular.

**Prefer H6.** Of 468 rays from the A47152S station to nine equal-interval midpoints on each of the 52 new ridges, six meet a rail first. None are completely hidden. The new test samples both ends of nine crests through the built glass and lead. With `python3 tools/pomone.py` and `node --test tests/pomoneGlazing.test.mjs`, all 17 checks pass. The 121 pane IDs are unchanged. Outlines 8, 10, 79, 94, 95, 96 and 102 change. The substrate covers 18.59765 m². The isolated assembly uses 49,884 triangles, up 139, with no new material or draw.
