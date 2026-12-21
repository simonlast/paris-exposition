# Pomone · the small sweeps and two centres

**T10, local maker assessment 3.35/4 technical and 3.1/4 aesthetic.** The oblique cut now turns across the full upper-left corner of the group above the first O. The two bright centres have different outlines and lean in opposite directions. Several thin bright points remain too regular outside this area. The glass at the doorway still loses much of its contrast on approach.

## What is visible

Use the 534 × 435 cm chart of [A47152S](https://collections.albert-kahn.hauts-de-seine.fr/document/l-exposition-des-arts-decoratifs-au-bon-marche-pavillon-pomone/617a7a42cf8b8968b337a5d0) and [A47153S](https://collections.albert-kahn.hauts-de-seine.fr/document/l-exposition-des-arts-decoratifs-au-bon-marche-pavillon-pomone/617a7a42cf8b8968b337a5d1) described in the [first study](M46-twins.md). Both photographs informed the fit. They show the same arrangement and do not resolve cut depth or distinguish a reflection from a separate piece of glass.

* Five highlights run diagonally in x188–205 y259–275. The longest span roughly 10 cm. A sixth short light at (191.5,260) separates from the leading. On the vertical through x191.5 the grayscale at y256.5, 258 and 260 is 148, 102, 139 in A47152S and 180, 146, 183 in A47153S. The intervening trough supports a short raised end. Its exact boundary is uncertain.
* The five short ridges descending at the left end of the lower band return to a small highlight at (182.5,316.5). At the far end, the long slanted tongues reach (230.5,318) and (233.5,319.5). The bright marks near (214,313) do not securely identify another ridge.
* The centres are now traced tapered shapes. The foot under (204,280.5) bends towards (203,287). The smaller one under (221,278) turns towards (222,283.5). Each six-point outline has a raised rim 7 mm below its peak and a skirt seated in the surrounding field. Depth and curvature are modelling estimates. The construction uses the existing cut glass colours, with no added material, draw or image.

## Checks and losses

T6 tested the short groups. T7 added the elongated centres. Its lower-left return overlapped the adjacent relief near (186,305), so the last contour is pulled back into the backing. T10 also added the short upper light. T11 narrowed the smaller centre too far. T12 tried another low diagonal and produced two inverted triangles. T13 corrected their winding by moving the hub, but the extra strip and a flatter left return weakened the measured fit.

Use the registered captures and correlation method in the first study. Values below compare the two scales in the stated chart windows.

| Area (cm) | T5 | T10 | T13 |
|---|---|---|---|
| x177–249 y263–314 | .651/.640 | .683/.701 | .679/.703 |
| x188–205 y259–275 | .605/.584 | .723/.797 | .723/.797 |
| x178–187 y300–319 | .709/.686 | .863/.927 | .751/.887 |
| x212–242 y309–321 | .593/.501 | .708/.713 | .696/.687 |
| x198–209 y277–288 | .952/.958 | .991/.960 | .991/.960 |
| x216–225 y274–285 | .795/.486 | .915/.776 | .915/.777 |

At 1.4, 3.2 and 7 cm the wider twins test rises from .619/.786/.698 to .644/.798/.771. T7 scored slightly higher at .649/.801/.772 but retains the intersection. T10 has 52 bright ridges in this cluster. On each photo all 52 centres exceed the mean of the two flanks. The median excess is 26.1 and 27.3 levels respectively. All 468 crest sightlines clear the leading. The first return of the left sweep meets the neighbouring skirt below z7.031. The assembled pavilion uses 49,995 triangles. Run `node --test tests/pomoneGlazing.test.mjs` for the measured crests, narrow tips and adjoining fields.

The standard twins test in `research/pomone-score.py --against` gains .025, with losses in two of nine shifted comparisons. Its contrast ratio increases from 1.20 to 1.31. Dark fields around the tips still read too strongly against the pale edges.
