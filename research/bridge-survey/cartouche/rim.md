# Double edge of the western shell

The [modern C10 and B2 photographs](README.md) show a dark seam between two projecting lips. In C10 it sweeps down from the centre over the adjoining shoulders. In B2 the upper and lower edges catch separate glints, and the flute walls rise into their overhang. See [sources.csv](sources.csv) for the photographs and rights, and [fan.md](fan.md) for the body below the rim. The 1925 views only support the envelope at this scale. The outline of individual ridges, concealed attachments and finish cannot be dated from those two plates.

## Nine stations

The [geometry test](../../../tests/keyRim.test.mjs) lists the marks in native pixels relative to (2330,655) in C10 and (2296,944) in B2. Read them from left to right in groups of three. They follow the dark line between the lips rather than individual highlights. With the published poses, minimise squared horizontal and vertical errors across the two projections of each 3D point. The estimates place the middle dark seam near (−20.69,3.007,2.198) in survey metres, the two neighbours near (−20.686,2.949,1.974) and (−20.678,2.963,2.392). In particular the oblique image favours greater riverward projection than the first trial. These are constraints on the visible profile. Ambiguity of each dark band, camera pose and the oblique view all limit depth accuracy.

In the revised casting each of the five flutes carries a single closed rim. Its cross section rolls over twice and returns into the metal beneath. Seven sections describe the transverse arch. There are no new objects or additional draw calls. This saves 30 triangles from the previous two-part lips. The shape of the two outside ends, which disappear behind other castings, is an interpolation.

The test checks the actual exposed metal. Rays from the river at 2 mm height increments locate each recessed seam at its surveyed Z. Both lips must extend at least 5 mm beyond it at 20 mm above and below. Projecting those nine recesses back into each original gives RMS distances of 4.04 px in C10 and 4.26 px in B2. The largest residual is about 6.6 px. The photographs informed both the fit and this check, so these figures measure agreement with the chosen landmarks. They do not validate the fine contours independently.

```sh
node --test tests/bridgeKey.test.mjs tests/keyCrest.test.mjs tests/keySail.test.mjs tests/keyFan.test.mjs tests/keyRim.test.mjs
node tools/keyAccess.mjs --check
node tools/keyViews.mjs --check
```

Use the optical checks in [fan.md](fan.md) to render the physical study. The paired native crops for the seam itself start at (430,310) in the C10 render and (540,240) in B2. Each is 380 × 210 px.

### Shoulder check

The first continuous rim left a flat cut across each shoulder where B2 shows rolled metal. For the right two shoulders, inspect B2 rectangles [2481,2512) × [1060,1088) and [2564,2601) × [1100,1132) in native coordinates. Of 2,052 rays through those positions, 1,021 reached an end cap on the first continuous version. Turning just the inward ends of the four side lips up into the next flute reduces that to zero. The exact taper of each buried piece is an estimate. The longitudinal section and central roll are retained.

At the scale of the original 1925 photographs the correction is small. Comparing the previous casting with the first continuous version changed only 551 pixels in 751 and three in A73764X by more than eight code values in any channel of the registered crop. Evaluate the new profile at close range too.
