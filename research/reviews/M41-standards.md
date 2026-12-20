# Painted Poiret standards in Rol 751

Read the lower edges of the four spotted collars at native (2574,4943), (3045,5209), (3618,4839), (4136,5044). Within a 29 × 70 px strip immediately below each, the grey structure tensor gives dx/dy of −.192, +.294, −.213 and +.200. Positive y runs down the scan. The two riverward bands rise to the right. The two quay-side bands rise to the left. Adjacent pale turns reappear earlier on the riverward pair. M40 applied one helical piece with the same phase and direction on all four, nearly invisible beneath these collars. Léon's A73764X overlaps the bow, and A45420S cuts it off. Both constrain the boat. Neither identifies paint chemistry or its exact hue. Retain matte pale grey over navy as an estimate from the hull and the contrast in the monochrome scan.

Keep the finials, collars, dots and deck seats. At the existing boat pose the apparent shafts are about 46–57 px across against roughly 61–78 px in Rol. Use 108 mm core radius inside the unchanged 110 mm collar. Lay a 0.65 rad wide band along a 2.25 rad/m twist. Split at the twelve actual facets, using a small rendering offset whose face-normal depth is about 1.7 mm. Compare only visible bands. Completing four starts riverward and three on the quay side is provisional. In the same head-relative crop the three-start trial lost a stripe on the first and third standards. Four throughout introduced a bright turn under the rightmost collar.

## Checks

Run `node --test tests/bowPaint.test.mjs tests/quayBoat.test.mjs`. The first-hit test shifts each window to the projected collar without changing pitch, roll, scale or the registered hull. A 9 × 7 mask samples x offsets −16 to +16 every 4 px at y offsets 18 to 138 every 20 px. Add .044 times y offset to x for camera roll. Threshold the mean greyscale in a 5 × 5 neighbourhood at 100/255. Actual mask overlaps on T5 are .63, .83, .52 and .60. Every painted triangle has a core behind it. The isolated Poiret scene takes 64,460 triangles and 34 calls, 522 fewer triangles than M40. Tip errors remain at most 36 px horizontally and 87 vertically. Waterline residuals remain 26.0, 12.7 and 19.6 px. These are fitting checks.

A denser comparison uses a native 1800 × 1000 crop from (2400,4550), with each collar aligned to its own target. Blur grey at σ1.3 px. Estimate dx/dy by −Σ(Ix Iy)/Σ(Ix²) on the central 29 columns at offsets 16–79. Threshold at 100 over the central 37 px following the roll, starting 14 px down and ending before offsets 168, 202, 199 and 144.

| From left | Slope Rol / T5 | Pale share Rol / T5 | Render overlap T2 / T5 |
| --- | --- | --- | --- |
| 1 | −.201 / −.187 | .35 / .41 | .68 / .68 |
| 2 | +.286 / +.281 | .44 / .47 | .73 / .74 |
| 3 | −.205 / −.186 | .36 / .45 | .58 / .59 |
| 4 | +.191 / +.243 | .21 / .21 | .35 / .74 |

The third still looks a little broad and the fourth is steep. Faceted upper dots differ from the flatter photograph. Exposure, moving water and probable trim differences limit inference. A nine-position local sweep with 6 mm lateral steps at .12 m near clipping showed no visible crawl in the first shaft. After fitting a local image translation on the 38 × 124 px interior at most 0.32% changed more than 35 grey levels. The normal street view also showed attached bands. A second 60 m walk test fell behind a wall and supplies no evidence at that distance.
