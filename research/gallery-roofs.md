# Rooftops between the bridge piers

## Revised west gallery, M37

The earlier constant-height hypothesis below is superseded for the west row. The east row remains provisional. Coordinates are in the [four-cap bridge frame](bridge-survey/axes/README.md). Run `.venv/bin/python research/bridge-survey/south-gallery.py` and `.venv/bin/python research/bridge-survey/north-gallery.py` from the root.

### Independent heights from the river

[Rol 751](../public/photos/full/751.jpg) and [Léon A73764X](../public/photos/full/A73764X.jpg) see four successive crowns from very different bearings. Intersecting their rays in the horizontal plane gives two independent heights at the same station. Using the old [gallery marks](bridge-survey/leon/gallery.csv) and a second reading reveals the uncertainty due to which point on a scallop is chosen. The largest difference between the two heights in either reading is 8.4 cm. This measures internal agreement only. Systematic camera or survey errors can affect both solutions.

| Pier | X | Z | Y Léon | Y Rol | Built Z | Built Y |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | −13.99 | 12.17 | 10.24 | 10.22 | 12.25 | 9.95 |
| 2 | −14.06 | 22.41 | 9.15 | 9.20 | 22.61 | 9.20 |
| 3 | −14.03 | 32.65 | 8.29 | 8.32 | 32.81 | 8.31 |
| 4 | −14.07 | 43.06 | 7.38 | 7.31 | 43.01 | 7.41 |

The last two columns are a working fit. The first crown is about 27 cm lower than the river estimate. The near street silhouette and ridge constrain this choice. A single height scale for every part distorted the awnings and changed the last ridge-to-cap interval by 21 pixels. We now preserve the doors at walking scale, carry the fixed cross-roof clearance separately and cut each wall to the profile of its own coping. The west central opening is centred at Z +2.27 m and the northwest one at −44.92 m. [North registration](bridge-survey/north.md) and [north study](bridge-survey/north-gallery.md) explain the differing certainty on either side of the central opening.

### Street controls and unresolved errors

The earlier DELZA and Lina close-up projections supply priors. In [A47154](../public/photos/full/A47154.jpg), the solver uses 20 close samples from the old Lina lettering and window, five end-wall controls, four crest and curb pairs, and two pylon landmarks. The estimated optical station is (2.9465, 2.3393, −3.705), with a 36.1936° vertical field, zero roll and a 0.2396 frame shift. The end-wall shift of 2.2697 m is conditional on a 2.27 ± 0.1 m prior. It does not resolve the absolute position of both galleries to millimetres.

The working centre-line model has native RMS errors of 24.8 px at the crests, 17.4 px at the curb and 34.7 px at the pylon. The 0.85 px close-control error measures change from the previous model. The independent letter check is `research/lina/strokes.py`. The near and far awnings have measured wall-to-front vectors (−145,132) and (−117,120) in the scan. The revised geometry gives (−145.6,132.6) and (−117.0,106.4). The far roller still starts about 14 px to the right. Moving it farther down the row to fit that one corner puts the cloth through stone.

### Local visual checks

At x1540–1803 y315–639 of [A45530](../public/photos/full/A45530.jpg) the lamp sits under a curved cover. A47154 x1514–1735 y170–438 gives the opposite view. The first open shell exposed a black strip and a floating-looking globe. The second design hid the lamp with a solid cheek, but the stem missed the inner radius. The test now follows every stem generator into the curved casting, checks the lower tip against the glass and verifies a clear opening beneath it. The short sloping return remained visible on both scans. Its depth and finish remain estimates.

Under the last western scallops the old repeated relief compressed to a shredded strip. At Rol x5460–5555 y2260–2332 the lamp overlaps several light strokes. The second view at A73764X x1191–1217 y855–873 is inconclusive. We leave that band clear pending a legible view. A large cast clearly survives at x4890–5050. The tight corners, hood shade, dark shop glazing from the quay and coarse repeated forms still need a walking-distance review.

## Earlier working model

A steep roof crosses each shop row from one tall pier to the other. The evidence for this arrangement comes from comparing different directions. The absolute heights, eave width and colours remain estimates.

[Rol 100132](../public/photos/full/751.jpg) on 21 April 1925 seems to show an almost uninterrupted roof above the west row. Look closely at columns 4470–5710, rows 1720–2370. The eave runs into the side of the next partly concealed capital. In this view the perspective compresses the gaps between different pairs of piers. Across the river, [Léon A73764X](../public/photos/full/A73764X.jpg) in May shows sky above the scalloped bays. On [A47104S](../public/photos/full/A47104S.jpg) in September the nearer and farther piers separate. At columns 1580–1636 the lit sloping face and the thin dark line below it run between them. A longitudinal ridge at the same height would close those gaps.

## Checking the fit from the quay

On Rol, use each near pier top as a local height reference. The film registration is less certain than these short offsets. Project the 5.5 m separation across the shop at each pier and measure down to the crest and eave. With a half width of about 0.72 m, the three estimates give a ridge near 8.1–8.2 m and eave near 7.05 m above the local deck. The following numbers are pixels in the full 8470 × 6167 plate.

| Near pier column | Pier, ridge and eave rows | Observed drop from cap to ridge | Model drop |
|---:|---|---:|---:|
| 4041 | 1854, 1953, 2048 | 99 | 97.1 |
| 4551 | 1825, 1945, 2057 | 120 | 113.7 |
| 5235 | 1766, 1905, 2045 | 139 | 134.7 |

These three points informed the shape. We lowered the ridge from 8.20 to 8.13 m when revising the pier capitals. The table uses the revised tips. The cap positions themselves are still 144–203 px too far left across the two long rows in Rol. No pier or camera was moved.

## Checks from the street

The reverse side above SIEGEL on [A47154](../public/photos/full/A47154.jpg) gives a separate edge check at columns 1125, 1140, 1160 and 1180. On the full scan the visible roof begins near rows 718, 720, 722 and 724. Before adding the links the matching view first met the shop at rows 793, 779, 757 and 731. With the roof it meets the shop at 719, 721, 724 and 726. The mean absolute vertical discrepancy on those four adjacent samples falls from 44 to 1.5 px. It describes only the exposed section of one ridge.

[A45530](../public/photos/full/A45530.jpg) shows another dark pitch framed by two pier tops above GIMEL at x193–429, y1045–1180. [Rol 100313](../public/photos/full/753.jpg), x3200–4570 and y1300–1900, supports a transverse pitch on a terminal block. Its short bay and the number of terminal piers need further study. Repeating the link over all existing pairs is an inference. The pale edge below the pitch is visible on Rol, but its construction and any slope seams remain unresolved.

The [physical checks](../tests/galleryRoof.mjs) run with `npm run test:geometry` on the street already built for that test. They check the pitch, lip, low spaces, three Rol offsets and visibility from the Lina camera. The 20 static assemblies add 800 triangles and two opaque batches to the street. In eight initial browser checks each view used two additional draws and up to 800 extra triangles. There is no alternate model for individual pictures.

## South gallery height check

The gilded group in [A47154](../public/photos/full/A47154.jpg) stands clear between two shop towers. In the model only 28% of its projected silhouette clears the shops. Moving the portal centre from 49.875 m to either 46.25 or 51 m did not reveal the figure. The second pier at 21.25 m blocks most of it. Moving the portal south also improves the horizontal fit in [Rol 751](../public/photos/full/751.jpg) while worsening it in [A73764X](../public/photos/full/A73764X.jpg).

We checked equal reductions of 12–32 cm per pair of shops on both southern rows, allowing for the bridge deck’s 48 cm fall. The model still exposed only 27–28% of the figure and lost all three sightlines to the [transverse roof](../tests/galleryRoof.mjs) above SIEGEL. A camera refit exposed 37% but left the figure low and slightly weakened the full-frame match. Keep the current physical heights and portal station pending a separate check on the pylon height, camera and gallery scale. The visible fractions depend on the current simplified sculpture.

## Relief checks

A47154 x1440–1998, y144–970 shows the curled leaf repeating down the arch shoulder. The two 0.96 m × 0.98 m cycles lie on a taller curve. The old mesh redistributed every row to fit that curve and derived all slopes from the result. This smeared small nested hooks and gave repeated leaves visibly different lighting. We keep the measured footprint, sample the native 96 × 96 physical height field for slopes, preserve triangle normals on the actual rim cuts, and keep a constant pitch for the first 68 rows. Only the upper 22 rows adjust to the changing rim height. Each horizontal repeat advances 48 positions, each vertical repeat 36. The regular lateral arches also use the same native slopes on the broad faces. Their inclined strips keep geometric normals because a handful of source normals faced away from their supporting triangle in those much narrower regions.

In the central left shoulder interior x −8.994…−6.854 m, y 4.383…6.283 m, 470 × 400 orthographic samples compared against the native shape reduce RMS depth error from 2.79 to 1.97 mm. Normal error against full-resolution central differences falls from 14.63° to 7.02°. Angle differences between adjacent repeats in that region fall from 3.06° to 0.88° RMS. These figures describe interpolation error relative to the modeled cast. The historic relief depth remains unknown. The original still carries narrower and more abundant secondary cuts. The geometry increase is 475,360 bytes in the district CPU test and no new render passes. Capture views with the Lina Mouton camera and direct hashes 1,-5,5.3,1.72,-114,44,0,-1,explore and 1,-2.1,7.3,1.72,-100,30,0,-1,explore.

The carving itself is no longer drawn by hand. `tools/sculpture/bridge_casts.py` lays eight copies of the tile in A47154 over one another and solves their heights, then does the same for the hanging panel on the wide piers from three views, one in A47154 and two in Rol 753. One set of constants fixes the repeat over every opening. At the left end of the middle arch, 0.33 m inside the pier, the tile is 9.3% across, and its first rosette stands 0.72 m over the ledge. A smooth margin about 17 cm wide runs round each opening, as A45530 shows beside the arris. The figures above this paragraph describe the earlier mesh.

Open: two rows above the lowest rosettes, the plate shows the tile moved half a width sideways. We keep a straight repeat. The depths, 20 to 24 mm at the deepest, are estimates from the width of the shadows.

The painted panels in the ceiling are one casting. `tools/soffit.py` averages the four that A45530 shows (they agree at 0.81 to 0.95) and sets their greys by the ribs beside them. A47154 shows the same panel in relief from the side. The leaves stand about 1.7 cm out of the ground and the flowers and the pale branch about 3.4 cm, as solid shape (`src/places/bridge/shops/soffitBoard.ts`). Both depths are inferred from that view.

## The short block beyond the last opening

The west side of the short southern block can be tested against two plates. Use the original scans, not their screen previews. On [Rol 751, 21 April 1925](../public/photos/full/751.jpg), follow the crest down from the peak above the outer lamp toward the right edge. Daylight is visible behind the coping. The drum at x7970–8303 is cut off by the black edge of the negative. That edge gives no usable right limit. On [Léon A73764X, 12 May](../public/photos/full/A73764X.jpg) the same drum appears just right of the broad portal, a light patch against trees near x1660–1694, y804–806, about level with pier 4. The silhouette against trees is uncertain by several pixels.

At x8200 the upper boundary in Rol falls around y1249. The earlier model places the first solid surface at y1009. Its fifth tower stood full height exactly midway between the portal and the last end wall. Intersecting the rays from the apparent centres at (8170,1255) and (1677,804) gives X−14.27 Z56.79 and independent heights 7.33 and 7.45 m. Those are apparent points on a round surface. The drum axis need not coincide with them. Checking the mesh on both registered cameras favours a station around Z56.56 and the 7.32 m top level already used at the other end. A change of roughly 10–20 cm is within plausible reading and registration uncertainty.

The resulting roof and two piers share that station. The river pier projects 16 cm farther out than the first four so it receives the overhanging coping. The transverse roof extends by the same amount, retaining its 34 mm bearing at each end. The last lights stop short of the pier so no bulbs or sockets emerge from the shaft. The opposite pier stays on the street axis. The shop endpoints stay at Z54.075 and 61.5. The two solid fluted returns are unequal, both overlap the pier, and a continuous slab seats the roof between the headers. No new window, shop assignment or ornament is assumed. The southern passage keeps the existing opening, relief and lights. The high rims stand on either face above a lower solid roof. Its section between them and the backing thickness are construction estimates. The same evidence does not establish a different section on the other portals.

| Native image column | Approximate boundary row | Earlier | Revised |
|---|---:|---:|---:|
| 751, x7520 | 1545 | 1337 | 1539 |
| 751, x7630 | 1554 | 1343 | 1565 |
| 751, x7710 | 1549 | 1346 | 1573 |
| 751, x7800 | 1557 | 1350 | 1567 |
| 751, x7870 | 1419 | 1354 | 1428 |
| 751, x8110 | 1257 | 1365 | 1255 |
| 751, x8200 | 1249 | 1009 | 1249 |
| 751, x8270 | 1266 | 796 | 1240 |

The table measures first intersections with the assembled western gallery, excluding the rest of the city. At x7520 the bright edge is substantially lighter than the dark line below, so compare by eye. For the darker sections, read down from y1180 until the median across seven columns is less than 190 on an eight-bit grey image. Thresholds 180–200 give similar results there. In Léon, rays at x1663, 1677 and 1685 reach the revised crown around y807–808. A73764X still favours a slightly higher and more southerly tower. The left onset in Rol is around x7970 but obscured within a few pixels by the dip at the left of the upper band. Do not chase either alone.

Run `node --test tests/model.test.mjs tests/arcade.test.mjs` and `node tools/geometry.mjs`. The assembled geometry test sends rays above and below the surviving outlines in both images, checks bearing across the eave and roof coverage at the two end returns. The walking test checks the changed pier and both terrace passages. Revising the cast shadow geometry requires `npm run bake -- shelter`.

The second review found the outward carving on that drum still started far too high. Extending the flutes 0.88 local units lowers the relief about 0.71 m. In Rol, the five estimated starts at x7965, 8005, 8038, 8074 and 8120 are y1972, 1980, 1988, 1970 and 1945. Absolute residuals fall to 15, 8, 14, 1 and 6 pixels, median 8 from 170. Four control rays in Léon land within one pixel. This constrains the onset much better than the bottom, which is partly obscured. The model stops at 2.17 m with a photographic estimate near 2.04 ± 0.15 m. Keep the carved subject and nearby sculpture open for separate review.
