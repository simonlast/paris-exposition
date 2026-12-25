# M60 · Reading the doors and walking through the trees

0 of 10 accepted. This review covers individual features. The gallery, shop interiors, planting and lighting still require whole-scene reviews against the plates and on foot.

## A47195 · L’Acropole

1. The former wires followed the dark marks but did not read as the name. Rebuild both leaves around their measured rail pitches. Keep the initial curl, terminal return and outward reading of the letters. The first trial had thin letters that disappeared behind reflections and lost separation between O, L and E.
2. W5 through W10 tested stroke gauge, dark metal and the R leg. A reviewer still read the last E on the right as F. W11 extends its foot. W12 bent that foot and read less clearly. Retain W11 and check the [reconstructed strokes](../acropole.md#door-lettering-w11) against the [full scan](../../public/photos/full/A47195.jpg).
3. The assembled doors have 50 ray tests for occupied strokes and empty gaps. An independent reviewer found that checks on the wire alone could pass behind an obstruction. Thirty more sight lines now start on the pavement and hit the assembled shop, including both sides of the second O and the ends of E. A test obstruction behind the outside viewpoint and in front of the right O made the test fail as intended.

Two independent reviewers scored the left door 3.35 technical and 3.20 aesthetic and the right 3.20 and 3.05, with a second assessment of the pair at 3.35 and 3.05. The tested reading is clear, though the apostrophe is tight on the right. The dark upright behind the second O should be reviewed against the lighter strip in the plate. Metal contrast is stronger than the scan and the interior objects remain sparse. The projected last curl ends around (1080,1195) against the estimated (1086,1194). No photographic claim for the exact small counters, apostrophes or tint.

## F02 · What moved when the viewer moved

1. A rigid tree with wind turned off should retain its shape. The old distance code contracted offset vectors by up to metres. Exact replay on a return trip missed it. Our new test holds the projection fixed, moves the distance input in 25 cm steps and reports surviving samples whose geometry shifts by more than 2 cm. It also compares real perspective frames to a control with the same projection and a frozen distance input.
2. Freezing all the geometry until its draw limit introduced an abrupt cut. Fading an entire layer together produced transparent outer edges against the sky. Keep each support fixed, phase the nine leaf cells separately per shoot and retire thinner spray edges before their stems. Upper branches retain full coverage. In a positive control, removing the tagged tips from the actual mesh changes over 1,200 pixels in the far image.
3. Three 12 m growth forms, four bearings, two ranges. Peak changes as a fraction of covered area, with local change in percentage points. Reversal counts half the excess of the total absolute changes over the endpoint difference per pixel. An orderly one-way transition adds no reversal.

| Measurement | Earlier near / far | M60 near / far |
|---|---:|---:|
| Peak step | 3.34 / 1.47% | 1.09 / 0.24% |
| Reversal | 41.82 / 21.78% | 3.81 / 0% |
| Excess perspective change | 4.45 / 1.73% | 1.28 / 0.21% |
| Largest local change | 5.52 / 3.15 pp | 5.15 / 1.36 pp |
| Visible displacement over 2 cm, peak pixels | 11,979 / 14,306 | 0 / 0 |

The earlier column uses the pre-fix M60 geometry. The controlled sweep isolates coverage and unforced motion. It misses hidden movement, colour, wind and the psychological impact of fading edges. The separate walk gave 25 exact eave repeats and a maximum change of 0.836 points per 10 cm across the whole crown and 1.451 in a quarter. Mirrors matched at both wind times. Run `npm run test:tree-stability` and `npm run test:canopy`.

## F01 · Appearance

All three leaf cluster sizes now use real scanned leaves. Multiple growth tiers give the clusters irregular sides. One 291,167-byte linear map carries the rolled blade slopes and roughness. The offline light calculation traces through the actual cutouts of all three main forms and their finer branch layers. The original light trial left the sky behind thin outer sprays too visible. The next, smaller leaf trial made more compact straight paddles. The rounded trial recovered breaks and cooler shade. A final grazing-angle and surface filtering pass corrected the 1 cm movement failure under the potted tree. Tests retain the earlier limits.

| Native crop | Sky inside crown, plate / M60 | Sky on perimeter, plate / M60 |
|---|---:|---:|
| [Pomone garden](../../public/photos/full/A45587S.jpg) | 14.62 / 18.35% | 45.88 / 51.26% |
| [Primavera entrance](../../public/photos/full/A47102S.jpg) | 7.66 / 8.54% | 57.48 / 60.96% |
| [Primavera dome](../../public/photos/full/A47102S.jpg) | 1.27 / 1.08% | 49.69 / 29.53% |
| [Invalides](../../public/photos/full/A73764X.jpg) | 5.19 / 6.06% | 76.07 / 76.04% |

Independent critique scored canopy 3.2 technical and 2.8 aesthetic. The right outer tips still stipple in motion. In the garden one large bright opening dominates. In the dome crop the interior is close but the silhouette misses the second hump and has only 64% mask overlap. The strongest compressed strips remain in walk x515–658 y265–508 and under x447–510 y255–365. Replace their broad planes with staggered branches at several depths. Keep the placements constrained by the ground and preserve the distance sweep.

## Fixed cameras

The [southern terminal](../gallery-roofs.md#the-short-block-beyond-the-last-opening) now has a measured roof gap and lower relief onset. Fixed 1024-pixel panels match byte for byte across the ten forward and reverse visits and a separate three-frame subset. For the M59 comparison the coarse outline score changes were as follows.

| Plate | M59 | M60 |
|---|---:|---:|
| A47195 | 84.10 | 84.10 |
| A45530 | 83.57 | 83.54 |
| A47154 | 86.03 | 86.08 |
| 751 | 84.93 | 85.06 |
| A73764X | 88.71 | 88.84 |
| A47102S | 88.35 | 88.01 |
| A47152S | 89.25 | 89.68 |
| A45587S | 86.80 | 86.97 |
| A45534 | 89.24 | 89.39 |
| A45536 | 85.00 | 85.12 |

The nearly unchanged score on the legible doors illustrates why the small-detail tests and human readings matter. Investigate the Primavera crown regression before accepting that view. The [engine guide](../../docs/history/ENGINE.md#order-independent-plate-capture) describes reproduction.

## M5 performance and integration

All nine route tests at 1925 × 1246 completed at 59.75–59.84 FPS, zero late callbacks, GPU p95 of 12.52–14.79 ms. The separate whole-frame runs passed at 59.88 FPS for DELZA and 59.67 for the river. GPU frame medians were 10.18 and 12.81 ms. The individual timer queries still failed. DELZA medians were 9.27 ms for scene, 6.48 for contact and 18.89 summed against budgets of 8, 5 and 16.7. The two isolated river sums were 18.43 and 18.32 ms, with 5.39 for contact in the latter. River motion, reduced motion, the still plate and downstream checks passed. The discrepancy between whole and split measurements needs another study. No change to the budgets.

The 392 unit tests, geometry, browser, touch, visibility, showcase, glass motion, Britain floor, gilding, west, depth and court motion tests passed. The reflection verification caught a stale probe after the final tree change. Regenerating all four then repeating the byte checks passed. The archive order check passed again on those probes.
