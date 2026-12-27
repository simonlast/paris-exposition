# Primavera · Printemps

[Atlas](README.md) · [A47102S, 24 September · Auguste Léon](../../public/photos/full/A47102S.jpg)

## Evidence

Separate the shallow crown above the little dark openings from the much longer flanks. Compare individual rows of bright spots, the boundary above the hanging greenery and the sweep of the cornice. Look at the external shafts, the terminal baskets, the trailing strands and the low planter edge separately. The chairs in front give useful height cues.

## Interpretation and limits

A change in tangent near the cap is clearer than curvature along the roof slope. Measure both relative to the lens and the octagonal plan. Patout plate 48, plan 7 informs the [geometry study](../../src/places/primavera/primavera.ts). The original does not establish species or calibrated foliage or plaster colour. The September photograph and the simulated June planting can differ.

## In the simulation

[Placement and seating](../../src/places/primavera/primaveraSites.ts) · [Tests](../../tests/primavera.test.mjs) · [Shared vegetation](environment.md) · [Feedback P01, P02, F01](../../docs/feedback.md)

Check the summit and shoulder from the original lens. Then walk toward the shaft to reveal any flat plant sheets, exposed understructure, unnaturally regular trails or hard edges in the curved crown.

### Primavera roof profile

Use the 2560 × 1900 A47102S autochrome. Adjacent exposure A47103S and the two MAD photographs in research/pavilion-details.md help separate the pale sloped shoulder, raised dormer rims and dark roof. Only A47102S is registered. Its 35 sky contacts at x1003 through 1343 every ten pixels have y values

    515 507 499 489 484 479 474 471 463 461 459 454 453 451 450 450 448 445 445 449 450 450 451 453 455 456 461 466 471 475 482 483 489 500 508

A quadratic over those contacts puts the summit near x1178 y446. Replacing a half ellipsoid with a shallow curved cap and following its actual meridian with the narrow ribs reduces registered outline RMS from 23.66 to 13.80 pixels. The old summit y431.7 becomes y446.3. A hypothetical screen translation of +32.5,+0.5 would give 2.06 px RMS. No translation was applied. The projected centre of the building near the crown is still x1152. The nearest visible dormer, centred at x1209, is already about 21 px to the right of its apparent counterpart. Its dark opening changed from 47 × 50 to 36 × 35 px compared with ~31 × 30 in the scan. Both original counts of seams and vents remain estimates. The new shoulder moves the nearest edge of the dark cap down from y481 to 497 vs the observed rim near y500, with the same poles and aperture field as trial P3. The lower glass fields and cone are unchanged. Twenty-eight left edge samples x472…850 yield only ~5 px of sag compared with a straight line, not enough to separate from glass, ribs and grain.

Run `node --test tests/primavera.test.mjs` to check a 12-point subset projected from assembled triangles, coincidence of the two seating rings and existing site tests. The new 96-sector cap and 20 six-segment seams add 1,492 triangles and no new material batches. Finish, exact optical axis, and the rear arrangement remain approximate.

[Hanging shoots and crown](../reviews/M41-primavera.md) records the archive crops, four reach tests and the low pedestrian view of the base. The two sides have different silhouettes. Flower type, number and colour are provisional.

### Skyline above the right roof vents

In [A47102S](../../public/photos/full/A47102S.jpg) a narrow high fan rises immediately beyond the final visible vent. A taller group follows and a lower shoulder continues toward the wall. The three occupy visibly different heights. Nineteen upper edge samples at ten-pixel spacing distinguish the misplaced first rise from excess height farther along the same tree. [M56 controls](../reviews/M56-forecourt.md) keep the trunk position and height, adjusting orientation and spread. The uppermost spray, the final dormer and the depth between the two groups still need review.

[M57](../reviews/M57-aisle.md) shifts the estimated rear trunk by 37 cm, changes its height by 12 cm and opens the upper leader into two sprays. Inspect both the last roof vent and the lower notch in the 332 × 368 crop beginning at (1364,440). A solution with a closer upper outline left a conspicuous hole behind the shoulder. The surviving lower wedge is visible from the eave and needs a separate branch study. The September plate constrains the silhouette. The exact trunk base and the density of summer growth remain estimates.

M58 splits the secondary shoot on descending upper branches, keeping both attachments on the supporting wood. A47102S constrains the dome outline and the gap over the eave. The split and the 37% offset along the twig are growth reconstructions. A wider application to ascending branches lost the shoulder beside the dome. Check again from the west promenade at walking height.
