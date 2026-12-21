# Permanent crown, M50

Photographic controls use the native rectangles and exposure-relative thresholds in research/foliage/light.py. The measured feature is blue-channel openness to sky after Gaussian smoothing at 1.45 native pixels. The 64% cut is relative to the median sky and local dark body. A pale leaf or building can qualify and a dark branch crossing an opening can interrupt its connected region. Recheck at 77% and inspect A47152S-left separately for the Pomone sightline. A47102S is from a different season to the target.

In A45587S the photographed dark central mass extends below the crown into x1778–1848 y863–925. In stock the pale horizontal notch exposes a nearly vertical shaft just below a round tuft. Record its fractional openness and largest clear circle in addition to whole-body and perimeter errors. The circle uses the local box, whose edges can truncate a larger gap. The separate dome, garden, entrance and river samples serve as additional controls. Compare wind at three oblique walking poses and the supported top edge from the rigid wood triangulation.

The core has 10 branches, each bearing three fixed forks. Five of nine upper sprays grow from exactly the same terminal vertex. Out of 73 core sprays, 69 share one dense tile. The actual surface sees the tile through a cutout with alpha threshold .34 and derivative-dependent suppression at grazing angles. In a simple box reduction of the first alpha tile, isolated coverage grows from 45.4% at 512 texels to 56.2% at 16. This makes whole sprays look like compact separate masses. These area readings omit anisotropy, trilinear interpolation, motion and card tilt.

Spread growth down the existing leader and let selected lateral sprays leave their supporting shoots before the tip. Keep all planting coordinates, bark, lighting, atlas, motion and branch counts fixed. The exact spacing is an inferred support distribution for three generic summer tree forms. The sources do not identify individual branches or species.

## V23

V1 lowered all five top supports except the leading tip. Its garden centre improved but total body openness fell to 6.99% against 14.62%. V4 also redistributed all side shoots and missed the 30 px skyline gate (30.1). On upper boughs retain the outward pair at the tip and move the lateral on the inward-facing fork closer to its origin. V22 got the dome body to 1.08%, but overfilled the garden (11.36%). V24 left the river too open (11.72%). Recommend V23 as a limited silhouette improvement.

| Native crop | Sky in body, photo / stock / V23 % | Perimeter, same order | Strict body at 77% |
|---|---|---|---|
| A45587S garden | 14.62 / 16.19 / 13.84 | 45.88 / 41.74 / 47.54 | 8.54 / 13.59 / 11.96 |
| A47102S entrance | 7.66 / 9.97 / 8.57 | 57.48 / 50.67 / 50.92 | 5.67 / 8.56 / 7.50 |
| A47102S dome | 1.27 / 0.28 / 0.39 | 49.69 / 38.47 / 39.65 | 0.25 / 0.08 / 0.08 |
| A73764X Seine | 5.19 / 11.46 / 11.20 | 76.07 / 69.35 / 68.07 | 2.07 / 9.47 / 9.47 |

Four-region body mean absolute error falls 2.785→2.145 percentage points in the 900-pixel-wide lossless frame test. The unmodified six-point garden silhouette RMS falls 15.5→13.4 px. A47152S clear sightline moves from 397 to 410 px with minimum 350. The notch drops from 16.96% to 3.11% vs 0.69%, and maximum clear radius 9.0→2.8 vs 2 px. However the largest connected gap in the garden remains 12.96% of the sample vs 7.03%, and the river perimeter gets worse. Visual grade 3/4 technical, 2.6/4 aesthetic. The entrance shows cleaner interlocking, but the dome's rounded crest remains too far from the dormer. The planted shoulders still read as separate balls on approach.

Three walking cameras at -0.45, 0 and +0.45 m laterally. At 1280×950 sample x128–1151 y0–639, fraction of green-channel changes >22 from a 0.6 mm displacement. Mean per position set stock→V23 at under 0.261→0.267%, walk 0.056→0.057%, portico 0.100→0.099%. One centimetre under 5.103→5.101%. The wind-only 3s→3s+1/60 under is 0.022→0.023%. Identical green samples on all nine returns. These are whole-rectangle counts including buildings and sky. The small motion differences do not prove improvement. Core and fine counts remain 700 and 1320 triangles per form, same vertex layout and batches. No timing claim, individual overdraw and shadows can change. Close terminal sprays still look very flat at grazing angles. Revisit fine structure and transmission separately, including opacity through the mip chain and light beneath overlapping sprays. Keep alpha changes isolated from pots and climbing plants.

Run `node --test tests/{foliage,gardenCanopy,quayTrees,primavera}.test.mjs`. The attachment check fails on the previous layout and passes on all three current forms. Repeat the sky checks using [the four crop definitions](../foliage/light.py).
