# Pomone · interlocking glass above the first O

**Prefer T5. Maker review 3.25/4 technical, 3/4 aesthetic for this cluster.** The two large dark fields and their intermediate crescent now meet the bright ridges. The three outlines stay legible under the brighter reflection on the approach. The top shell still looks angular. A larger empty wedge survives above and to the right of the central heart.

## Visible evidence

Compare Auguste Léon's [A47152S](https://collections.albert-kahn.hauts-de-seine.fr/document/l-exposition-des-arts-decoratifs-au-bon-marche-pavillon-pomone/617a7a42cf8b8968b337a5d0) and [A47153S](https://collections.albert-kahn.hauts-de-seine.fr/document/l-exposition-des-arts-decoratifs-au-bon-marche-pavillon-pomone/617a7a42cf8b8968b337a5d1) on the 534 × 435 cm transom chart from `research/pomone-score.py`. Coordinates start at the top left. Both exposures informed the trace. Their near-coincident views do not establish relief depth.

* Nearly vertical highlights turn along the lower edge from (188.5,302) through (205.5,310.5) to (219,302). The longest ones are at the two ends. Behind these runs a broad dark field enclosing a three-point light at (204,281.5).
* A second field higher on the right encloses the light at (221.5,279). Short diagonal ridges bend along its upper-right cheek. A narrower crescent fits between the two, its bright edge rising from (225.5,307.5) to (244,298).
* The lower band has short changes of direction at (216.5,313.5) and (240,306.5) before reaching the narrow name rail. The shorter ridges are close to the resolution limit. Three fine dividing lines crossing the earlier fields have no continuous trace across the two exposures.

## Construction and limits

The early radial strips converged on points and left the backing visible between the tips. T1–T3 replaced these strips with measurements of both ends of each ridge. T3 still overlapped older tips near the name. T4 trimmed the duplicate runs and continued each of the three interiors from the fluted edge around its own upper boundary. Each perimeter has a skirt dropping into the backing. T5 retains those positions and adds curvature to the normals of the inner surface. The estimated rise is 3 mm from hub to rim. A parabolic radial section gives an outer slope twice that rise divided by the local span. The exact polish, curvature and chip boundaries are unresolved. Material, sky response, substrate and draw count stay fixed.

At the registered camera the older overlapping runs make two intersecting bright combs above the M. Removing the second run in T4 restores a separate pale point at the lower edge of the first shell and the dark trough to its right. T4's broad areas look like flat discs. In T5 the narrow middle crescent catches a soft reflection, a little stronger than in the photographs. Looking up from the gate or diagonally across the façade, the change from T4 to T5 is slight. Both show more separation between the new inner contours and the lettering. The largest remaining discrepancy here is a smoother, more regular upper outline and darker, sharper grooves than the scans resolve. No comparable refinement is claimed for the other fields.

All 49 crest axes in x175–272 y256–322 have brighter centres than the average of their flanks in both exposures. Rectify to 2 pixels/cm, smooth grayscale at σ0.475 cm and sample nine stations from 10% to 90% of the length. Compare the centre ±0.3 cm with the two strips at 1.5–2.4 cm. This is a check on the location of the trace, not independent validation. From A47152S the 441 midpoints of nine equal segments per crest are visible through the assembled glass and leading. A pre-existing low bead at (251.5,326) meets the fine seam near the sign.

Run `node --test tests/pomoneGlazing.test.mjs`. The added test checks eight inner depths and both ends of fourteen representative teeth using first intersections from A47152S. The assembled pavilion uses 49,872 triangles, 105 fewer than the previous 49,977.

## Registration and tradeoffs

Use the 1280 × 950 capture of x900 y690 w640 h475 on the A47152S camera. Run `python3 research/pomone-score.py --layers old.png new.png` and `python3 research/pomone-score.py --against old.png new.png`. Columns give agreement at 1.4, 3.2 and 7 cm. The final column uses x177–249 y263–314 on a bicubic chart at 2 pixels/cm. Subtract Gaussian blurs of σ1.4 and 5.6 cm, then 3.2 and 12.8 cm, before correlating with A47152S in this fixed window.

| Trial | Whole | Twins | Local fine / broad |
|---|---|---|---|
| M45 | .209/.338/.446 | .389/.541/.578 | .431/.452 |
| T3 | .214/.344/.449 | .608/.790/.687 | .649/.610 |
| T4 | .217/.346/.450 | .618/.811/.743 | .669/.676 |
| T5 | .217/.345/.449 | .619/.786/.698 | .651/.640 |

T4 wins the broad agreement. T5 is a small aesthetic preference because the reflective gradient gives depth to the three interiors, despite slightly excessive brightness below the upper bead. The lower band x213–249 y293–322 improves from .209/.170 to .619/.668. The upper-right field x218–246 y259–304 improves from .371/.300 to .654/.562 but was stronger in T4 at .698/.638. The median crest excess in the photographs is 26.1 and 26.4 grayscale levels. Transom-wide contrast warnings on the scales and shoulder persist. The local result depends on the form of the traced objects. Applying the same curvature to every motif would be unsupported.
