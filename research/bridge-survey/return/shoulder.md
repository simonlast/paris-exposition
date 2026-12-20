# Southwest stone return

At the outer southwest bearing of the Pont Alexandre III, the rounded water base supports an inverted carved fish. The stepped drum ends below its lower jaw. The fish rises against the 11 rusticated courses beneath the large lamp. An earlier design put a flat lid through the mouth.

## How the identification was checked

Positions below are native image pixels from the top left. The measurements are observations of silhouette and scale. Snow, glare, restoration since 1925, and the precision of the fitted lenses limit comparisons of surfaces.

* The BnF photograph [h38](https://gallica.bnf.fr/ark:/12148/btv1b69216261), 2744 × 2000, looks south from the northwest. The dome of the Invalides is to the right, the southern gateway and the western end of the arch are visible. The fish between them is on the **southwest** corner. At x2390–2450 y1140–1315, a narrow bent form reaches from the soffit to a rounded forehead, opening onto a short snout. The broad side fan, an eye, the split mouth and a vertically divided frieze under it are legible. Lower lip approximately x2416 y1257, ledge centre x2422 y1299. The nearby downpipe and the 1925 railing mask much of it in the 751 view.
* [Paris Musées PH59828](https://commons.wikimedia.org/wiki/File:Le_pont_Alexandre-III_sous_la_neige,_7%C3%A8me_et_8%C3%A8me_arrondissements,_Paris._PH59828.jpg) (mus8), 6284 × 5568, x3910–4070 y3680–4110. Both side fins, a centre crease in the paired forehead, a rounded mouth and a lower band are visible. The outer fin tips span about x3929–4045 at y3940 including snow. A broken fan of projections lies on either side of the body. Its individual leaves are unresolved. The two frontal pictures have little parallax. They constrain width and height far better than depth.
* [Chabe01](https://commons.wikimedia.org/wiki/File:Pont_Alexandre_III_Paris_8.jpg) (w29), 5184 × 3456, x4510–4690 y2170–2790. The left edge of the profile turns out under the forehead, projects at the upper lip around x4540 y2600 then turns inward toward the collar. The eye is near x4593 y2577, the crown near x4579 y2532. The masonry behind the figure is dark, and fittings over the modern support do not establish a 1925 arrangement.
* Rol 751, 8470 × 6167, x6500–6800 y3980–4790 is the southwest silhouette. At x6665 y4252 it is nearly tangent to the descending iron, and at x6670 y4610–4660 the uninterrupted lower stem becomes legible. This is a useful check on excess projection but a poor source for the shape of the face. A73764X likewise looks obliquely through iron and the moorings. Do not use the clear figure at x1820–1960 y3040–3420 in 751 as a second registration of this corner. That is the **northwest** return.
* The opposite northwest slope in [Jarvis, 2014](https://commons.wikimedia.org/wiki/File:France-000486B_-_Alexandre_III_Bridge_(14893917832).jpg), x1080–1380 y2640–3280, agrees with 751 at that end. This independently supports a forked termination, a scalloped fringe above the band and raised forms beside a smooth central shaft. An analogous corner in the [1909 Rol close-up h18](https://gallica.bnf.fr/ark:/12148/btv1b6913013p), x690–1560 y70–1080, clarifies the lip overhang, fluted triangular cheek, recessed ring around the pupil and blunt, split pendent ends. Neither establishes the exact number of lobes on the southwest stone.

## What the scan constrains

Use the common axes survey in metres, Y = IGN69 minus 35.02. Positive Z is landward at the southwest return. Keep original return numbers and exclude synthetic, withheld, invalid and bridge interpolation points. Filter to X within 1.03 m of −23.04 and Z from 56.26 to 58.24. There are 39 returns below −0.15 and above −7.9 m in that box. The depths in the tests are direct samples of the first stone surface seen from the river along +Z, independent of the projected images.

* At Y −5.81 and −5.77 the lower stem is well defined by two returns from strip 39, the latter a second echo. The old third point (−23.396, −4.660, 57.239) is on the jaw return, not the top of a plain cylinder. Preserve its original 65 mm tolerance.
* Strip 39 has a first return at (−23.018, −4.490, 56.828). This isolated forward hit was ambiguous until the overhang registered in profile. Points near −4.09 to −3.96 sample the outer fan and paired forehead, and the front retreats to Z57.379 at Y−3.76. Strip 40 has a first return at (−22.937, −2.460, 57.694), near the turn of the body.
* Keep the unmatched points visible in the interpretation. One strip 40 point (−22.653, −3.780, 57.360) is about 0.07 m forward of the matching corner in the model. The adjoining second echo at (−22.680, −3.590, 57.653) differs by about 0.14 m. The lateral profile in this area remains weak. Returns around Z58.0–58.23 at X−23.8 and −22.1 can land on rolls, trim or fittings. They cannot independently identify anatomical landmarks. The exact curl of the tail, count of paired leaves, undercut depths and termination in the wall are interpretations.

## Verification

Run `node --test tests/quay.test.mjs tests/quayCarving.test.mjs`. The existing lower stem, first-hit foot and oblique silhouette checks are retained. The new tests compare physical depth, the lip opening, triangle normals and projected spans in the three independent lenses. The width checks use the unobstructed carving. They do not score the whole image, the bank, or the match to historical illumination.

Version one reached the likely height but read as a flat horizontal bill and a blank stalk. The second raised the upper lip and added the flutes and upper branches. Close views showed open corners between the lower jaw and the collar. The third continued the collar into the lip and brought the raised branches into a common stem. Several triangles reversed sharply at the hinge. A continuous fourth profile removed inverted interpolation there. The fifth rounded the lower lip and gave the brow and side branches more relief. The central opening still looked like a seam. In the sixth, the centre of the snout rises over a deeper mouth with a rounded tongue. Three flutes sweep into the corners. A ray check found the front of each fluted strip incompletely buried, corrected in S6b.

| Trial | Technical /4 | Aesthetic /4 | Closest inspection |
| --- | ---: | ---: | --- |
| S1 | 2.4 | 2.0 | Main heights track, broad plain head and a smooth stem |
| S2 | 2.7 | 2.4 | Emerging forehead and fins, exposed lower edges |
| S3 | 2.9 | 2.6 | Collar better supported, overturned triangles near the jaw |
| S4 | 3.05 | 2.9 | Clean section, overly thin lower lip |
| S5 | 3.15 | 3.0 | Stronger brow and curled leaves, flat mouth opening |
| S6 | 3.2 | 3.05 | Better jaw silhouette and cheek ridges, imperfect strip roots |
| S6b | 3.3 | 3.05 | Both ends of each strip embedded. Exact lobe and feather counts remain uncertain |

These judgments apply to the sculpture only. A 3 is a close reading at the available resolution. A 4 would require no discernible discrepancy there. In S6b the nine section residuals in test order are approximately +50, +71, +36, −5, −20, +43, −63, −9 and +25 mm, positive toward shore. Mean absolute error is 36 mm for these selected fitting points. S6b’s lowest ridge remains a sculptural interpretation. Its 18 samples per end ring are buried at both ends, compared with 7 of 18 at the front in S6. At native row 1243 the h38 side span is 2398–2441 vs roughly 2399–2447. At row 3940 in mus8 it is 3924–4021 vs 3929–4045 including snow. At row 2610 the w29 leading edge is x4527, about 13 px left of the estimate. These tests include registration error.

S6b adds 5,175 vertices and 9,276 triangles to the existing bearing draw. It occupies 252,306 bytes in the isolated indexed mesh. In 751 the mouth still falls roughly 20–45 original pixels too far left at some rows. Translating the sculpture alone would lose the surveyed seat and shift both frontal registrations.
