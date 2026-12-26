# M68 · Pomone stair windows

In [A47152S](../../public/photos/full/A47152S.jpg) and [A47153S](../photographs/full/A47153S.jpg) the three clearest peaks in the west light are about 32 pixels apart, near x535, 567 and 600. The lower valleys reach y1067. Short dark uprights rise from the sill between the long diagonals. In the east light the spacing is about 37 pixels. Both exposures inform the fit. Their near-identical viewpoint gives little independent evidence of depth.

## Fit and limits

Coordinates are native 2560 × 1900 A47152S pixels. The local A47153S shifts are approximately (−9,+6) west and (−7,+4) east. Read the two changes in brightness at the foot of the glass and the lower edge of the frame separately. At x560 the west pair falls near y1158/1164, against 1145/1151 in the previous model. At x1674 the east pair falls near y1130/1136, against 1119/1125. Picking only the strongest contrast can confuse the two edges.

Rays onto the modelled front plane, about 10.70 m forward of the hall origin, give a pitch near 28 cm on both lights and a sill around 4.18 m. The [model](../../src/places/pomone/pomone.ts) uses five 27.8 cm panes in place of five 30.5 cm panes. The staggered folds replace two rows of isolated points. Their exact turns, the height of the short uprights, the jamb section and the finish remain estimates. In oblique views extending the dark casing to the existing posts removed a conspicuous white strip on all three tiers. The upper lights retain their previous spacing.

Moving each lower light 12.7 cm towards the door keeps the surrounding wall and its painted field fixed. The projected east glass now spans x1620–1804, close to the observed 1620–1800. The projected west glass spans x488–645 against roughly 522–673. Its second through fourth peaks line up with the three clearest marks. **A one-pitch displacement remains on the west.** Moving the glass alone the full distance would push its jamb through the corner. Recheck the west stair enclosure, post positions and camera together before changing the opening again.

## Contrast and assembly

For a local contrast check, crop the greyscale images at (520,960) with size 95 × 190 on the west and (1620,910) with size 112 × 210 on the east. Use the shifts above for A47153S. Subtract (380,505) from both origins for the raw wall capture. Take the standard deviation of the difference of Gaussian blurs at σ 0.85 and 4 pixels, in levels out of 255.

| View | West | East |
| --- | ---: | ---: |
| A47152S | 5.0 | 4.0 |
| A47153S | 7.7 | 6.3 |
| Earlier openings | 4.1 | 5.0 |
| F6 dark strips | 13.3 | 11.6 |
| F8 softened strip and pane contrast | 5.2 | 4.1 |

The earlier strips read lighter than the panes despite comparable overall contrast. F6 restored the darker lines but they looked nearly black from the path. F8 preserves their direction of contrast. The bright sky reflection on approach and the regularity of the folds are still more emphatic than in the photographs. The numbers measure local contrast alone.

`node --test tests/pomoneGlazing.test.mjs` checks three points on the back of each of the 130 lower strips against the tilted panes. It also casts 180 rays at the seams, sills and jambs from straight ahead and ±55° to check for exposed cladding. The ten extra upright boxes add 120 triangles in the existing batch. The final jamb undersides sit 2 mm above the sill underside at the overlap to avoid coplanar faces.

## Submillimetre movement

The [courtyard test](../../tests/courtMotion.mjs) compares green-channel changes above 22 levels after a 0.6 mm step along +z, then returns to the original pose. At (25.04, 1.72, 103.55), yaw 134°, pitch 20°, a 29-pixel horizontal streak appeared at x253–281, y247. To test its origin, cast rays at pixel centres using the same 55° vertical field, 1280 × 950 viewport and 0.12–2500 m clipping planes. Bisect the pixel along the axis perpendicular to the edge, taking the first visible object and instance at each ray. Repeat after the step. Coordinates below are fractions of the pixel from its top or left.

| Pixel | Boundary | Before | After | Crossed |
| --- | --- | ---: | ---: | ---: |
| 267,247 | Transom glass and metal, vertical scan | .636 | .614 | 5/8 |
| 632,159 | Window head and glass, vertical scan | .914 | .874 | 7/8 |
| 598,840 | Light strip and post, horizontal scan | .645 | .544 | 5/8 |
| 610,840 | Case edge and body, horizontal scan | .407 | .308 | 3/8 |

These crossings are consistent with four-sample MSAA coverage changes. The CPU test does not read hardware sample positions. At the transom streak the two surfaces were about 39 mm apart along the ray. On the lower window, overlapping ends of sloping strips share the same front normal and finish. No competing coloured coplanar faces were evident there. Comparing two case finishes while keeping the windows fixed put all 305 additional changed pixels at x363–611, y659–877. The case edges deserve separate review from the stair glazing.
