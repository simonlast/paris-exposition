# Pomone · corners and coping over the high lights

The [October front](M84-drum.md) retains its painted fan repeat. A different construction is visible at the corners. Three shaded slots enclose two narrow light members and end under the projecting cap. Two exposures from the same viewpoint corroborate each group. The modern reconstruction previously put three bronze strips **in front** of a pale ground. The photographs favor raised light members with shaded intervals. [Contemporary construction accounts](M79-plaster.md) support decorated plaster. Neither the exact material nor the depth here is documented.

| Native section | Three minima, px | Observed pitch, px | Projected pitch before → trial |
| --- | --- | ---: | ---: |
| A47152S / A47153S west | 970,983,995 / 960,973,986 | 12.5–13 | 6.6 → 10.3 |
| Same, east | 1520,1529,1538 / 1512,1521,1530 | 9 | 7.1 → 11.1 |
| A45587S / A45588S right | 944,954,967 / 955,966,978 | 11.5 | 6.8 → 10.7 |
| A45588S chamfer left | 678,685,693 | 7.5 | 7.3 → 11.5 |
| A47096S centre left / far right | 1158,1164,1169 / 1587,1593,1600 | 5.5 / 6.5 | 3.5 / 2.8 → 5.5 / 4.5 |

Projection uses the spacing of the grooves in the fixed cameras, before occlusion by the ribs. A47096S is a lateral check only. Its provisional camera has a 6.9 px radial error on 13 architectural landmarks. The single 107 mm pitch overestimates the left edge of the short June face. The right turn still falls about 22 px right of the photograph, consistent with broader [uncertainty in the footprint](M65-pomone.md). The fixed camera and aperture widths remain unchanged.

The ratio of the darkest strip to the field below uses a median following the slope of the coping at native resolution. Encoded image values include plate response and the different weather. October x1090–1440 gives .74/.73. June broad x305–532 gives .73/.55 and short x742–909 .82/.57. September x1260–1419 gives .57. The old .38/.40/.39 made a heavy dark band even on the bright façades. The trial uses the existing pale facing on the lower 105 mm instead of the dark casing colour. Keep the 120 mm projection and real shadow.

Two 65 mm ribs stand 46 mm forward of a matte strip and terminate under the eave. Their peak projection is 98 mm. The first trial left a few painted marks visible in a deep slit where the pairs met. A thin plain turn between the groups, visible at x655–673 in A45588S, is approximated with one 132 mm wide member on each bisector. Projection onto either facet stays below 109 mm. The unseen returns, depth and precise tone are inferred. Relative to the starting geometry this saves 96 triangles, using the same materials and draw calls.

Use native A47152S-drum.png and A45587S-drum.png crops from the comparison tool. A scan line can include other edges such as adjacent jambs. Read the three minima near the joint and confirm the exposed sides in oblique views.

```sh
node --test tests/pomoneGlazing.test.mjs
.venv/bin/python research/pomone-reeds.py "$BEFORE" "$AFTER"
.venv/bin/python research/pomone-drum-paint.py "$BEFORE/A47152S-drum.png" "$AFTER/A47152S-drum.png"
```

The final seam render gives a coping ratio of .673 in October and .710/.706 in June. The October west three troughs now sit at 978,988,1001 and east at 1525,1536,1548, with two weaker marks on the receding flank. Painted fan strength remains 11.07/10.86, unchanged from M84. The June corner still reads somewhat wider and more regular than in the photograph. The dark slit is gone on the oblique checks drumPost, drumPostEast and drumGarden. No stray linework is visible between the ribs. The short window in drumGarden looks dark and flat, independently of the ornament.
