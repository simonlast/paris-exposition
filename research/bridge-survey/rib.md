# Scrolls on the outer arch

The old band carried 123 identical leaves and discs at a spacing of 107 / 124 m. A row beneath the western posts shows fewer repeats. In [Rol 751](../../public/photos/full/751.jpg), follow the bright turn at the trough and a shorter glint under the next rise from x5216 y3650 to x6531 y4341. [Léon A73764X](../../public/photos/full/A73764X.jpg) resolves the spacing best, particularly x1343–1599 y1051–1103. Neither photograph establishes every fastener or paint boundary.

## Pattern

Here are ten successive controls in native pixels. In Rol the centre is estimated between the bright cap and its dark lower edge. In Léon use the peak of the small glint. Comparing those points mixes perspective, size and lighting errors.

| Mark | Rol 751 x,y | Léon A73764X x,y |
| --- | --- | --- |
| 33 | 5216,3650 | 1343,1051 |
| 34 | 5330,3707 | 1371,1055 |
| 35 | 5456,3772 | 1401,1062 |
| 36 | 5589,3842 | 1429,1068 |
| 37 | 5725,3907 | 1458,1073 |
| 38 | 5872,3982 | 1485,1078 |
| 39 | 6020,4065 | 1513,1084 |
| 40 | 6180,4148 | 1541,1090 |
| 41 | 6354,4245 | 1570,1096 |
| 42 | 6531,4341 | 1599,1103 |

Rectify the strip on the [surveyed row](axes/README.md), following the middle of the inclined rib at transverse casting coordinate 20.135 m. On the southern half from 4½ to 14½ pedestal intervals, both photographs have a dominant spatial frequency close to three repeats per interval. In a separate 360 samples per interval check using the middle 60 cm, Rol gave 3.002 on that half and 2.911 opposite it. Léon gave 3.010 on the southern half. The opposite side of Rol is highly foreshortened. We used a common 1.209 m spacing for both. The total of 43 motifs on each side of centre and their continuation to the ends are estimates. The central ship and figures are outside the fit.

The [frontal modern view](https://commons.wikimedia.org/wiki/File:Nymphes_Seine_Pont_Alexandre_III_Paris_1.jpg) at x3520–5150 y1440–1880 shows the boss curling back on itself, the projecting lower lip and a much smaller gilt return. [Michel Petit, Detail 7](https://commons.wikimedia.org/wiki/File:Detail_7,_Pont_Alexandre-III,_Paris_December_2012.jpg) at x2140–3940 y1690–2010 and the [2012 oblique](https://commons.wikimedia.org/wiki/File:Sculptures_on_Pont_Alexandre-III_2,_Paris_2012.jpg) at x3130–4250 y2200–2848 help distinguish the raised crest, the central hollow and the lower turn. The motif reverses hand across the middle of the modern western span. The thicknesses, east side and extent of gilding in 1925 are inferred.

## Fitting both cameras

For each mark let b = 1.209 × (mark + phase). Use a local height of arch soffit + half the rib depth + offset, and convert the trial transverse coordinate with the same signed scale and skew as the west web. Fit transverse coordinate, offset and phase to the ten pairs with fixed camera matrices. The diagnostic divided horizontal and vertical errors respectively by 5 and 6 native pixels for Rol, 1 and 2 for Léon, to account approximately for magnification. These are working weights. Fitting every mark separately gives transverse values 19.83–19.92 m. The common best fit is 19.87 m and phase +0.077, with a vertical offset of −0.053 m. The latter worsens the vertical error in Léon. The setting is poorly determined because these cameras already disagree about structural stations.

Accordingly the first implementation retained the former x20.09 backing and a cap near x20.24. This gave the correct count but located the eyes too far left in Rol and too far right in Léon. The second put the backing at x19.87, leaving room for the relief to stand forward to approximately x20.02. A 20.024 m flange clears the new shoe edges. The lower and upper flange heights, bearing stations and all post axes are unchanged. The back of the terminal bearing plate extends into the new web. The small horizontal phase and height offsets are estimates, shared with the unobserved side. No camera or image shift enters the errors.

| Model | Mean pitch Rol / Léon | Horizontal RMS Rol / Léon | Vertical RMS Rol / Léon |
| --- | --- | --- | --- |
| Former, 14 eyes in this window | 104.8 / 20.4 | Different count | Different count |
| B1 | 145.4 / 28.5 | 45.6 / 4.7 | 17.8 / 2.2 |
| B2 | 145.7 / 28.5 | 13.5 / 3.0 | 17.5 / 2.8 |
| B3 and C1 | 145.8 / 28.5 | 13.0 / 3.2 | 16.8 / 2.8 |
| Measured | 146.1 / 28.4 | — | — |

These are fit errors, not independent validation. Projecting the actual B3 tips also gives adjacent horizontal spacing RMS of 3.0 and 0.83 px respectively. The higher stations project progressively too high in Rol. A single vertical change makes the two views diverge.

## Contact and cost

The first narrower flange allowed the uphill corner of the rectangular shoe to break through the underside. In the 1440 × 900 edge check at X −23.7, Y −3, Z 42.4, yaw 98°, pitch −3°, horizontal pixel 924 rows 447–450 intercepted the shoe at x19.966. Its bottom now follows both ends of the rib, 36 mm below the local top. The rays now see the underside of the flange continuously. B3's 8,104 open mesh edges on the relief are backed by the plate. Probing both ends and midpoints found all 24,312 positions embedded by 5–12 mm. A detached scroll would be an open surface. No assumption of a watertight solid is needed for this assembly.

The fourth pass keeps the registration fixed. The three scroll turns use a cubic midpoint between each pair of crest knots and a coarser line of vertices buried in the backing. The eye has thirteen divisions instead of ten. All 19,410 border probes from this pass enter the plate by 8–12 mm. An angular transition remains at the lower turn. The detailed web now carries 103,966 triangles and 94,794 vertices. The reflected geometry is unchanged.

The scrolls gained 1,290 triangles by omitting 1,260 fully concealed faces elsewhere. The seven inner ribs used to have a lower face inside the continuous bottom flange. The upright strips running across them also had hidden lower caps. Intersect the old mesh with each interval of the corresponding flange along the rib. At each overlap endpoint, interpolate both surfaces. Checking these extrema is sufficient because both planes are linear across each interval, with constant elevation across the width. The 434 old core triangles have at least 5.45 mm of solid flange below and 91 mm above. The 826 old stiffener triangles have 58 and 22 mm respectively.

Run `node --test tests/{bridgeSteel,ironRelief,bridgeIron,abutmentIron}.test.mjs` and `node tools/iron.mjs --check`. The scroll test rejects the former spacing and B2's projecting corner. It checks the spacing and location against both photographs, the depth of the two turns, the handedness and all fourteen uphill seats. No new draws or textures. Refresh the [visibility bake](access.md) after any geometry change.

To check faceting independently of registration, sample the projected ellipse of the gilded eye at x19.995, the shoulder where the dome begins. A ray from outside finds the radial boundary at each degree on both hands at repeats 4 and 38. Use the design radii 0.048 and 0.045 times the pitch in the inclined plane. The maximum radial deficit, expressed along the major axis, fell from 2.84 to 1.69 mm. RMS fell from 2.09 to 1.24 mm. These are tessellation errors relative to the intended curve. Historical sources do not have millimetre precision here.

## Returns at walking distance

The first cubic version (C1) developed a bright V almost as prominent as the main eye, plus a sharp spur on the neighbouring pale turn. In the modern frontal view the small gilt tip sits behind a descending fold. The main eye and its gilded stem stay unchanged. C2 brought the pale tip 19 mm closer to the backing and carried the lower edge down over the short return. It produced a new sharp point on the lip. C3 spreads that dip over more of the fold and shortens the return. The longitudinal extent between its extreme control stations went from 0.161 to 0.090 times the pitch, or roughly 195 to 109 mm. Its most projecting control point now stands 97 mm off the plate instead of 109 mm. These are model dimensions, not measurements of the original casting.

C2 and C3 retain the C1 triangle count and eye placement. On both sides all 19,410 open-edge samples remained seated by 8–12 mm. Both versions passed the geometry checks on all 22,446 relief triangles and the access bake. The closest camera remains sensitive to angular changes between stations. The smaller fold and the continuation of gilding behind it are less certain than the pitch or handedness.
