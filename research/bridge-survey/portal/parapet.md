# Southern stone balustrade

[Rol 751](../../../public/photos/full/751.jpg) shows the southwest parapet obliquely, with the arch extending beyond the negative. [Léon A73764X](../../../public/photos/full/A73764X.jpg) shows both runs almost frontally. The centre reads as a plain rectangular tablet with narrow side faces and an interrupted lower reveal. I cannot resolve a carving, inscription or other motif. The revised stone leaves the face plain.

## Evidence and interpretation

Use native pixels, measured from the upper left. In Rol inspect (7080,2638), size 1390 × 702. Around y2867 the outer edges of the central stone fall near x7721 and 8153. The dark inner line is near x8047. The less distinct left break near x7770 is clearest under the cap at y2800–2820. The narrow horizontal line below the face near y2961 is interrupted at its shoulders. It repeats briefly on the right. It does not cross the turned stone. A black spot near x8225 sits across the next opening. The reconstruction omits it.

A trial treating x8047–8153 as the thick return of one slab fit Rol, yet the right edge ended near x1871 in Léon, about six pixels short of the bright strip. Léon x1720–1980 y920–1048 resolves the outer bounds near x1839 and 1877. Two short stepped ends on a plain centre accommodate both views. Their depth and the continuation around the rear cannot be determined uniquely.

In the [survey frame](../axes/README.md) take the portal plane at X −23.647, Z 63.600 m and set d = −23.647 − X toward the river. The modern aerial extraction has four returns in −24.30 < X < −23.06, 0.41 < Y < 1.05, 62.60 < Z < 64.40 m. Their rounded positions are below.

| X | Y | Z | flight strip |
| ---: | ---: | ---: | ---: |
| −23.684 | .530 | 63.975 | 40 |
| −23.636 | .580 | 63.569 | 41 |
| −23.670 | .480 | 63.402 | 40 |
| −23.645 | .430 | 62.838 | 40 |

The returns span d = −.011 to +.037 m. They are sparse, unclassified and potentially mixed with the lower ledge. They favour a shallow face near the existing plane over a proposed projection of +.17 m. They cannot determine the carving depth, course joints or a stone replacement date. The centre now projects to d = .046 m and the ends to .033 m. The two rows use local Z = −.061 ± (.944 + .249 i) m for i = 0…8, at d = −.171 m. The offset is an estimate, with correlated uncertainty in depth, station and camera. Neither the survey origin nor the arch moved.

## Projection checks

Run `node --test tests/parapet.test.mjs` from the repository root. The two tests use the actual mesh. They cut the measured scan row through every turned surface, take the midpoint of its projected width, and check that the ray reaches that baluster before any other part of the portal. Illumination can shift the bright centre relative to the geometric centre. The original Rol marks use a four-row horizontal average around row 2867, a Gaussian of σ 3 px and local peaks with at least 27 px separation. Check the marks against the necks by eye. Léon's much smaller image requires visual centres across rows 958–963. These are fit controls.

| Source and sample | Initial RMS (native px) | Revised RMS (native px) |
| --- | ---: | ---: |
| Rol y2867, nine on left | 27.20 | 1.59 |
| Rol y2867, three complete on right | 60.17 | 8.17 |
| Rol, including clipped fourth on right | 66.06 | 14.59 |
| Léon y960, nine on left | 2.87 | 0.96 |
| Léon y960, nine on right | 3.48 | 1.77 |

The rightmost bright patch near x8397 runs into the black edge around x8418. Keep its residual visible in the table and exclude that censored measurement from the pass criterion. The revised outside edges project to x7721.1–8153.4 in Rol and x1839.9–1876.2 in Léon. One pixel in Léon is roughly 42 mm. Subpixel residuals do not imply millimetric precision.

## Contact and limits

The wider bulb, stepped neck and foot remain approximate. The lower reveal is modelled in relief. The test shoots through its shoulders at six elevations and tests every vertex of the open top and bottom rings against the bearing blocks. These samples do not prove every hidden face. The stone arch, structural lamp bed, pier, coping, walkable boundary and the projecting cornice underneath were held fixed. The shared portal mesh goes from 40,116 to 39,972 triangles without another draw. Reuse at other portals remains a symmetry assumption. Confirm all four in the walk before accepting it.
## Sky between the shafts

The district sky volume samples approximately half-metre cells. The pitched row has a 249 mm interval and a minimum gap of only 31 mm between bulbs. The short-range visibility pass uses [cosineAccess](../../../tools/cosineAccess.mjs) against the upper masonry only, including each of the two rows, coping, stops, tablet and square blocks. Rays stop at one shaft interval. Only the turned surfaces receive this extra factor. The broad blocks would smear their corner shadows across open planes. The 7,038 samples occupy an existing colour channel, modulating indirect light. The direct sun, geometry, texture count and draw count are unchanged. As with the landing post the 12% diffuse bounce floor is an estimate.

Run `node tools/balusterSky.mjs` after changing the upper masonry, then `node tools/balusterSky.mjs --check` and `node --test tests/parapet.test.mjs`. At Y .642 the sides towards the solid outer stops have access .24–.28, interior facing surfaces .53–.55 and exposed fronts nearly 1. These local visibility values are estimates.

P3 compared with B3 at the same exposure. In the 900 px Rol comparison, left-hand bulb and groove brightness are medians over nine 5 × 3 patches at file rows 154 and 170. The projections retain the original Rol marks. Mean Pillow L over the paired runs changes from 137.84 to 135.53 in Rol and 131.83 to 130.63 in Léon. In the eye-level reverse view the near run changes from 97.58 to 94.38. The change is most evident in the small contacts under the head and foot. The groove-to-bulb ratio moves from .66 to .64, a little farther from Rol at .75. The negative is highly exposed and blurred.

The openings remain brighter than in the negative. Through the first four left gaps at Rol row 2867, district ray intersections fall on the lamp block at Z 60.18. Through the next three they reach the deck at X −9.42 to −9.26 and Z 47.97–48.64. The last left gap opens onto the stucco beside the portal at X −14.66 and Z 54.15. Sun rays clear the portal there. Above these gaps [Rol](../../../public/photos/full/751.jpg) shows signs, a timber frame, a tipped board and a small pitched cover under the portal. The arrangement and persistence of the temporary works into June are unresolved. No extra wall or darkening of the open street is supported.
