# The quay rail in June

[Auguste Léon, A45420S](../../public/photos/full/A45420S.jpg), 10 June 1925. At native x96–1326 y1140–1620 the rail follows the lower promenade. Each post has a foot extending towards the Seine and a diagonal brace to the lower end. The two long horizontal members run through the post line. Look for the interruption near the blue mast. Several short boards and loose objects obscure the line. No lettering is legible on them.

## Estimate a viewing direction

Run `python research/bridge-survey/june.py` with NumPy and SciPy. This exploratory view remains outside the scored ten. The approximate controls are the cropped sign ends, an eave, the ends of the balcony and two posts, the blue mast and two points on the stairhead. Fit a shifted pinhole to the 1280 × 950 half-size scan using the [same convention as the two western plates](optics.py). Use a soft L1 loss with a scale of six pixels on each coordinate. The angle priors keep the camera near level. Some controls are hidden by the edge of the emulsion or may have changed between exposures. The near tip of the stair and some posts miss by 70–80 half-scale pixels. Do not treat this as a verified pose.

The original skyline used (−1395, 476) for the base of the Eiffel Tower. Transform the [approximate object location on Commons](https://commons.wikimedia.org/wiki/File:Eiffel_Tower.jpg), longitude 2.294510 and latitude 48.858410, from EPSG 4326 into Lambert 93 with longitude first. Subtract the [cap datum](axes/README.md) to get (−1401.53, −572.29) m, rotate to local coordinates and round to X −1351, Z 683 m. Preserve the existing schematic silhouette. The [history of the tower](https://www.toureiffel.paris/fr/actualites/histoire-et-culture/de-300-330-metres-lhistoire-de-la-taille-de-la-tour) distinguishes the 300 m structure from the top mast. The June tip is soft and its exact height unresolved.

With the tower withheld, its 305 m model tip projects to (780,49) before and (555,63) after moving the base. The approximate mark is (575,70). This tests direction independently of the tower control. The low standing sky view still needs a more accurate lattice and a distant skyline.

## Spacing and support

Refit with a 300 m tower mark. Fixing the rail top near y −4.95 and back-projecting the first ten marked uprights gives a median separation of 1.675 m. A ±15 cm height change gives 1.64–1.71 m. Estimated transverse positions drift by over a metre along the run. Retain the existing edge and align the physical feet with its paving. Keep a gap at the photographed blue crossing, and align the two farther gaps with the existing gangways. Divide each continuous run into approximately equal bays. Neither the exact number of posts nor the finish is established at the far end.

The first trial stopped the rail abruptly beside the blue deck. Seven additional intervals require a wider quay. End the broad apron at a −43.32 and the last post at −43.47. Its strapped foot has about 10 cm of support before the edge. This keeps the raised strip just short of the April coping near a −43.28. At half scale the first complete upright projects near (116,758) against a reading around (115,737). The subsequent six positions miss horizontally by 2–11 pixels but still sit 13–21 pixels low. The width, angle and changing construction state remain uncertain.

## The lower promenade screen

The timber runs **along the river**, separately from the existing return across the quay under plot 55. In [Léon A73764X, 12 May](../../public/photos/full/A73764X.jpg) an interrupted top edge crosses the lower posts. Three small round heads lie near (2285,1060), (2388,1063), (2504,1076). The first is faint and partly hidden. In [Léon A45420S, 10 June](../../public/photos/full/A45420S.jpg) the likely corresponding tops are (762,993), (954,967), (1106,950). The breaks in the upper rail give two further checks. There is light-coloured planting in front in June. The May view shows much more bare boarding. A single summer reconstruction cannot establish the same condition on both dates.

Intersect the two rays in plan, then recover the two heights separately. Use A73764X in the existing 2560 × 1899 frame. The auxiliary A45420S camera on 2560 × 1900 is a rough fit from the existing hall and boat, with an Eiffel Tower check. Its parameters for [optics.py](optics.py) are (−21.88198, 1.59832, 38.133728, −113.648365, −3.195449, −1.156161, 34.108529, −0.0028332). That pose misses some hall and boat marks by about 150 native pixels.

| Feature | June u,v | May u,v | a | s | y June | y May |
|---|---|---|---:|---:|---:|---:|
| Head 1 | 762,993 | 2285,1060 | −73.39 | 63.84 | −2.44 | −2.14 |
| Head 2 | 954,967 | 2388,1063 | −82.78 | 63.99 | −2.57 | −1.98 |
| Head 3 | 1106,950 | 2504,1076 | −92.27 | 64.06 | −2.77 | −2.08 |
| Shoulder 1 | 798,1015 | 2302,1077 | −74.97 | 63.89 | −3.00 | −2.63 |
| Shoulder 2 | 984,987 | 2411,1088 | −84.59 | 64.07 | −3.14 | −2.66 |

The five points support a first trial at s≈64 (d=7.96), with the three heads spaced by 9.4 m. Use the better constrained May height, y=−2.08. The five nominal controls then miss by at most 7.3 px on the May plate. All five are 19–28 px high on the June plate. Changing the June camera yaw by 1° alone moves the median intersection by 1.7 m along the bank and 0.6 m inland. Its resulting head pitch ranges from 9.2–9.7 m. The small in-sample errors do not imply centimetre accuracy. Exact board widths, ends, colour and joinery remain uncertain.

At June x700–1160, the shrubs rise about halfway up the panel field with a break by the pale structure at x850–910. Model a row of irregular volumes in front with a gap, preserving an open walk to the river rail. Individual shrub count and species are unknown. Omit the pale structure itself pending a better depth estimate, and omit unresolved poster art and text.

Run `python research/bridge-survey/screen.py` to reproduce the two-view intersections and perturbation check with the same June fit.

## Blue landing

In A45420S native x960–1260 y1190–1300 the double rail stops at the light gangway below the mast. A handrail and intermediate member follow the inclined deck. Use the break in the rail and the mast for orientation. The camera above is exploratory. At half size the crossing starts near (516,642) and reaches the boat around (610–627,634). The model projects near (542,636) and (623,624). The direction, attachment on both sides and interrupted rail are more secure than the exact skew, width or number of stanchions.

In the [bank frame](plot55.md) the estimated foot rests at a −62.325, d −3.100, on the raised coping at y −5.73. The head reaches a −63.091, d −5.406, on the boat deck at y −5.43. The landing slopes about 7° in the 2.43 m horizontal run. A 1.12 m plank gives at least 11 mm overlap margin inside the coping at each foot corner. The opening required a break in both the deck rail and the planter. The nearest brace strap and oblique plank have overlapping axis-aligned bounds. Projecting the two boxes on the plank width axis separates them by 0.272 m.

Run `node --test tests/quayBoat.test.mjs` and `node tools/geometry.mjs`. The first check probes the sloping surface, deck contact and an 80 cm wide route clear of the two handrails, planting and seats. The assembled check verifies the two rail heights either side of each of the three openings. From inside the coping, upward rays also intersect the underside of each landing below the top surface at ±35 cm across the opening. The red and white planks have at least 32 and 21 cm clearance respectively from their nearest pair of quay uprights. These are physical clearances in the model. The mode of boarding and mooring fittings remain uncertain.
