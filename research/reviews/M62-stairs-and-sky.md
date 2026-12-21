# M62 · Stair, cast and canopy

Compared with [M61](M61-acropole.md), 9e13adc3e6f0. These reviews concern individual parts of scenes. The marks below are technical and aesthetic, each out of four. No whole-scene approval.

## A47195 and A47154

1. Read the [paired doors](../acropole.md#how-much-of-each-wire-survives-the-room-behind-it) unaided at street distance. Two letters faded into similar values behind them. With the physical wire unchanged, lighten the side returns and inset by reference to the adjacent finishes. Exact colour is an inference. The close-up and left approach both improve. From across the road the initial on the right remains the weakest letter at a median difference of 22.3 display levels.
2. Inspect oblique and frontal [cast comparisons](../acropole-relief.md). C1 left pinholes. C2 improved the local gradient measure yet weakened the central curve. Keep the C3 folded lips, four caps and raised asymmetric line. At σ4, 46.1% of the strong edges are within four pixels of a counterpart after rectification, up from 39.2%. The majority still fall outside that tolerance.
3. First independent shop review 3.25 / 3.10. The casts read on both sides of the street. Check the white bulbs, side cut-outs and washed-out first painted pane. Second review 3.45 / 3.20 for door wire, 3.35 / 3.15 for overhead lettering and 3.10 / 2.95 for the cast. The letters read L’ACROPOLE. Recheck the little apostrophe from the right, the left terminal L against the upright, the thick wedge in place of a slender upsweep and the shallow lower recesses. The glazed reveals lack depth and the display objects remain sparse.

## Rol 751 and A73764X

1. Compare [Rol, PC26 and A45420S](../bridge-survey/poiret-pc26.md). A fit with the previous row spacing needs about eleven degrees of camera roll. A narrower arrangement with eleven planted treads, twelve risers and passages either side agrees with both row measurements. The fit leaves the identity of individual hulls and the exact finish uncertain.
2. From the Rol camera the dark lattice broke up as it crossed treads. Over 12 levels of change on 6.85% of probes fell to 4.62% on slate and 3.24% on the paler study. Judge the material in the source as well. Do not select the brightest trial based on this residual. In the integrated scene with the planted tubs the figure is 3.83%. Three nearer routes remain under 0.75%. Exact returns on all four.
3. Independent stair reviews 3.30 / 3.00 and 3.40 / 3.10. The narrowed width, repeated spacing and contacts hold up on the walk. The landing is weaker at 3.15 / 2.85. Dark backing panels in raised frames are too uniform from the passage. Rail returns look angular. The June apron partly hides the earlier opening. Keep the date conflict visible in the record.

## Canopy

1. [Descending shoots](../foliage/upperSprays.md) interrupt the flat band over Pomone. A shape with a sharper V looked hollow through the skylight. The upper fork still has a long regular trunk and too little subordinate growth.
2. Independent H3 reviews 2.50 / 3.00 and 2.40 / 2.85. The darker interior helped near Pomone but too many samples changed over tiny camera movements. Four paths failed despite perfect returns. Reducing only the broad sprays still failed low down.
3. [J9](../foliage/sky-response.md) limits the change to broad indirect light with a gentler response. Garden median falls from 179 to 167, still brighter than the plate at 144. All offsets pass. The distant Seine crown now reads 129 against 137. Entrance contrast is too strong. This needs another independent aesthetic review.

## Whole photographs

Fixed outline scores with identical framing and the same reference masks, before and after. These scores measure alignment and are insensitive to many errors in finish and detail.

| Plate | M61 | M62 |
| --- | ---: | ---: |
| 751 | 85.06 | 86.04 |
| A47195 | 85.36 | 87.48 |
| A45530 | 83.54 | 83.80 |
| A47154 | 86.08 | 86.33 |
| A73764X | 88.84 | 88.73 |
| A47102S | 88.04 | 88.13 |
| A47152S | 89.68 | 89.70 |
| A45587S | 87.03 | 87.10 |
| A45534 | 89.42 | 89.52 |
| A45536 | 85.10 | 85.10 |

## Cost of contact shadows

Two attempts to reject groups of four taps early matched 41,853,030 pixels across 21 views. One grouped the view-space offsets, the second tightened the directional bound. Compare 166-frame sweeps at 1925 × 1246 in both orders. The latter changed the whole frame by +0.193 and −0.491 ms depending on order. A repeated opaque draw was a misleading control because later draws can overwrite earlier work. With additive blending in both arms to retain every draw, the median saving fell to 0.042 ms against about 1.06 ms for the taps. Keep the shipping shader unchanged.

## Integrated checks on the M5

404 unit tests, geometry and asset checks, connected desktop and touch, separate tour and archive journeys, 23 snapshots, comparison order, gilding, visibility, showcase, west, floor, glass motion, depth and court motion passed. Rebuilt the shelter field, deck, crown exposure and four shop probes. Nine 1925 × 1246 routes completed at 59.75–59.84 fps with no late callbacks or missed frames. Highest whole GPU p95 among those routes was 14.64 ms.

At 1440 × 900 whole-frame DELZA measured 12.26 / 13.91 ms GPU median / p95, 59.68 completed fps. Seine measured 12.22 / 15.07 ms, 59.61 fps, with downstream, static and reduced-motion checks passing. **The split profiles still fail.** DELZA reported 10.65 ms scene, 7.07 ms contact and 20.69 ms pass sum medians against 8, 5 and 16.7. Seine reported 5.11 ms contact in the first pass. An isolated repeat measured 19.01 ms summed GPU and 8.2 ms p95 CPU submission against 6 ms, compared with 3.8 ms CPU p95 in the whole-frame run. The measurements change with instrumentation. Keep the gates and investigate independently.
