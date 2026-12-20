# Poiret parasols · profile and stability

**Keep the revised cut and the caster correction.** The evidence supports hanging fringe on the yellow parasols. The red ones overlap in the distant view, so the same treatment on Amours is an inference. Thread counts, material thickness, individual folds and colours remain estimates.

## Evidence and construction

In [A73765X](https://collections.albert-kahn.hauts-de-seine.fr/document/exposition-des-arts-decoratifs-le-port-des-champs-elysees-avec-la-peniche-delices-de-paul-poiret-le-restaurant-turc-la-corne-d-or-devant-le-grand-palais-et-le-restaurant-la-tamise-vu-depuis-le-quai-d-orsay/617a7a42cf8b8968b337dafb), x215–500 y990–1116 of the 2560 px scan shows about 60 px of rise in a 277 px diameter, then a skirt hanging another 19–39 px. The dark lower strip breaks into little vertical streaks. For a rough pitch check, take 3-row greyscale means across x318–394 at y1084, 1087, 1090, 1093, 1096. Smooth each line horizontally at σ 0.6 and detect peaks at least 3 px apart with prominence ≥5. Mean adjacent gaps range from 9.6 to 11.8 px. The next skirt at x787–863, y1054–1066 gives 9.2–10.8 px. An 80–85 px central scallop supports about nine visible groups. Compression, overlap and the pole all affect this estimate. Individual fibres cannot be counted.

* R3 uses four chords per scallop, equally spaced hanging tips and the hard-surface material.
* R4 reallocates ten intermediate dome vertices to give sixty hem segments, three chords per half scallop, and interpolates normals from the curved dome. Tip height varies by millimetres around the ten lobes. The revised drop of 10–22 cm fits the photograph. Mortar and stone grain no longer cross the canopy. The largest change of direction along the edge drops from 71.8° to 61.6°.
* R5 samples the spacing with a periodic antialiased gap. The openings read as regular triangular cuts. R6 varies length and phase but adds smaller secondary openings which sparkle in the yellow view.
* R7 isolates slope-scaled polygon offset on the cloth depth draw. The visible diagonal stripes disappear. Two larger shadow rectangles in the 1440 × 900 R6 and R7 JPEGs give identical 8-bit greyscale samples, aisle (362,467,290,254) and oak (803,338,292,184). That checks these lights and crops only. Sharp grazing angles still warrant inspection.
* R8 keeps one set of openings. Sub-strands change the normals. The nearest red edge still looks like rectangular tabs with broad slots.
* R9 tapers the openings towards their attachment and varies strand length and slope within each group. The ten panel normals vary around their radial axes. The canopy keeps the R4 silhouette and R7 shadow caster. At eye height the fabric looks more supple on both boats. The backlit red underside still looks flat and repeated scallops share a regular rhythm.

Each canopy retains 120 triangles, the existing pose, one two-sided membrane and an opaque depth silhouette. The tiny openings are integrated in the colour pass, with four-sample coverage in the main target. Fine openings do not affect the cast shadow. The full three-boat count remains 64,856 triangles in 31 batches. The six yellow crests retain their [A73764X](../../public/photos/full/A73764X.jpg) x/y RMS of 25.4/10.5 px. Width RMS improves from 3.9 to 3.1 px. The canopy height is outside the deck bake's 1.05 m reach and its signature remains valid.

## Motion checks

Run `NET_TAG=cloth npm run test:rail`. At 1440 × 900 measure nine 0.4 px camera phases in pitch and yaw around each fixed eye, then check two returns. Compare each interior frame with adjacent frames reprojected to that view. Each entry is the percentage over 12 luma levels and the percentage of 4 × 4 tiles with a mean signed error over four levels in absolute value. Lower is better. The fabric limits are 14% for both and zero pixels changed by over one level on return.

| Region (left, top, width, height) | Axis | R3 | R8 | R9 |
| --- | --- | ---: | ---: | ---: |
| Oak (462,134,484,96), includes water | Pitch | 19.32 / 22.72 | 21.82 / 25.83 | 21.43 / 25.24 |
| Water (532,198,96,28) | Pitch | 55.28 / 55.02 | 55.28 / 55.02 | 55.28 / 55.02 |
| Projected cloth inside the oak crop | Pitch | 3.75 / 4.88 | 7.57 / 9.81 | 7.02 / 8.96 |
| Oak central scallop (630,146,160,68) | Pitch | 3.88 / 4.87 | 8.16 / 10.57 | 6.52 / 8.21 |
| Yellow (452,6,444,52) | Yaw | 5.88 / 5.36 | 9.22 / 7.75 | 9.13 / 7.49 |
| Aisle (560,239,320,44) | Yaw | 2.23 / 2.24 | 5.32 / 4.29 | 4.02 / 2.97 |

**The original wide pitch measurement fails in all three.** A separate water control confirms severe specular shimmer on the river. Keep the raw crop and water results visible as diagnostics. Project the physical triangles of every canopy into a 4 px tile grid at all nine camera phases and retain every tile intersecting fabric, including openings, edges and a one-pixel margin. At R9, 68.5% of tiles remain in yaw, 69.4% in pitch. This includes the background through the slots. No colour selection is used. Only this additional region uses the mask. The central scallop, canopy top, deck shadow, yellow close and receding aisle use complete rectangles.

The full projected region, fixed fabric rectangles and deck-shadow control pass at R9. All returns match exactly. The plain roof has p99 of one level in both directions. More residual motion remains than on the smooth R3 membrane. R9 is preferable to R8 for the close edges and lower pitch residuals. The water still needs work. Small strand counts and occasional geometry repeats are especially apparent in low-angle light.
