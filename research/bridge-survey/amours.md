# The arches and nets of Amours

The white vessel between the blue and red Poiret barges has two useful views. [Auguste Léon, 12 May, A73764X](../../public/photos/full/A73764X.jpg) shows the whole river elevation from the Pont des Invalides. [A47104S, 24 September](../../public/photos/full/A47104S.jpg) looks along the other side, towards the bridge. The hull, deck, gangway and positions of the two small rectangular openings at either end were held fixed during this comparison.

## Count and spacing

Read the May image at 2560 × 1899. Coordinates begin at top left and increase down and right. In x1800–2020, y1190–1310 there are ten arch openings between two stretches of plain paint. The dark boundaries slope slightly, with roughly 2–3 px uncertainty. The following are hand readings of the horizontal axes near the middle of each opening, in order from bridge towards Invalides.

| Measurement | Native x coordinates |
| --- | --- |
| May photograph | 1829, 1845, 1860, 1878, 1896, 1914, 1933, 1953, 1973, 1996 |
| Twelve bays at 2.04 m | 1787, 1801, 1815, 1831, 1846, 1862, 1879, 1896, 1913, 1931, 1950, 1969 |
| Ten bays at 2.26 m | 1794, 1810, 1826, 1844, 1861, 1880, 1898, 1918, 1938, 1959 |

The reference spans about 167 px in nine intervals. Using the registered camera, 2.21–2.32 m pitches all fit within 2 px RMS **after subtracting a common horizontal displacement**. At 2.26 m the centred RMS is 0.8 px and the RMS of the nine pitch differences is 0.9 px. Matching the central ten of twelve gives 5.6 and 2.3 px respectively. Even taking just the ten nearest openings of twelve gives 4.2 and 1.8 px and leaves two openings without counterparts.

The absolute alignment still misses by 35 px to the left on average, roughly two bays. Matching just the nearest ten would cut this to 19 px while retaining the two unsupported openings. The first and last rectangular port centres read about (1784,1210) and (2065,1287). The corresponding model discrepancies are (−14,+1) and (−72,−13) px. The projected port span is only 223 px against about 281 px observed. Scaling the observed 167 px of arches by the model port distance would instead suggest about 1.8 m pitch in a simple frontal approximation. That fails the registered view at 11.2 px centred RMS. Berth, angle, shape, length and camera all remain possible sources of error. The observed count is stronger evidence than either dimensional estimate. Neither the boat nor the camera was displaced to hide the disagreement.

## What the close plate constrains

- In A47104S the upper light and dark openings around x800, 1200, 1460 and 1660 show a deep reveal, visible sill and overlapping curved bands extending to the spring. The five or six visible courses are clearest at x740–1100, y1340–1800. The precise strip widths, count of rays, cast profile and alternating backing colours are estimates. The 0.82 m sill above the water and 0.85 m rise give nearly semicircular openings. The repeated module fills the same proportion of its bay as in the earlier model. The September plate does not show the entire side. Transferring the May count to this face is an inference.
- In x1246–1462, y739–977 the wire guard sits below a clear opening under the top rail. The diagonal boarding at x2040–2390 shows similar mesh. Wires are thin two-sided ribbons with an inferred pitch, not round wire cross sections. The mounting and trim were estimated. Verify at normal walking speed that fine lines do not break up or dominate.
- In x2090–2250, y900–1200 a small framed opening sits above the lobed lower apron. In May the scalloped edge also reads against the river. The silhouette's depth below water cannot be recovered from either view. The current trim sits against the original buoyant hull, so its shadow contrast is limited.
- The upper flower row hangs below the guard. A lower strip trails along the sill. Exact species, planting dates, chairs and parasol positions are not established. The small numbered plaque, tangled mooring loops, loose gear and individual shadows have not been inferred as permanent fittings. No sign text is claimed from this detail.

## Repeat

From the root run `node --test tests/quayBoat.test.mjs` to project the actual model through the registered May camera. The extra tests count the bays, separate pitch error from overall displacement, check both end controls, cast through the 20 recesses and check both ends of all 1,080 wires against the physical supports. Recreate the mooring cut with `npm run compare -- --west`. The unchanged hull controls remain 26.0, 12.8 and 19.6 px from the blue, white and red waterlines. The June and April boat checks cover the blue hull independently.

## Exploratory September sight line

A low aerial view at (−99.589, −3.542, 66.185) looking east at yaw 52.608° and pitch −5.679° provides a repeatable approach beside the hull. It is outside the graded set. The shared link uses the normal walking field of view. The fitted lens trial used 45.28° vertically with −0.43° roll. The eight approximate arc crowns, read on a 1150 × 854 reduction from left to right, are (357,742), (541,655), (665,595), (753,550), (817,523), (865,498), (903,480), (930,463).

A least-squares trial taking these as the final eight openings gives crown residuals of up to 8 px at that reduction. The upper boarding connection misses by about 45 px horizontally and 32 vertically. Exploratory far bridge controls miss by more than 70 px. The precise station, correspondence with the May row and possible movement between dates remain unresolved. Neither the number placard in September nor an identical arrangement of the parasols can be assumed for the summer.

## The stone edge joins the fit, 22 December 2026

The camera had been solved on the lamps and arch crowns alone, and put the pale edge of the quay at the lower right 59 to 118 px too far right. The edge is now part of the solve in `amours-close.py`. The camera moves 0.57 m and the edge comes within 3 to 11 px. The lamps stay within 3.3 px and the crowns within 9.8 px (RMS). The farthest crowns now read up to 18 px to the left.

The press photograph of October 1925 and A73764X read as if the arches stood 3 % too far apart, at 2.185 m instead of 2.26 m. This plate does not support that: with 2.185 m the crowns miss by up to 25 px instead of 18, and the lamps get slightly worse too. The photographs disagree by less than the cameras are worth, so 2.26 m stays.
