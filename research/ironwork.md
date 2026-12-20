# The Pont Alexandre III ironwork

## What the plates resolve

[AFGC's technical description](https://www.afgc.asso.fr/history-heritage/pont-alexandre-iii-a-paris/) specifies 15 cast steel ribs, a 107 m span and a 1:17 rise. Keep the existing spring elevation and approximate the profile with a parabola. The full bridge is 40 m wide.

- [Agence Rol 100132, 21 April 1925](../public/photos/full/751.jpg), x 5070–6720, y 2625–4425 on the 8470 px scan. Each short panel between a lamp base and a square post has nine balusters. The body swells low down, narrows near the top, then flares below the cornice. A stepped ledge, scalloped lintel and hanging foliage are distinct. Look through the opening for ties behind the outer posts. The lower arch has four wave crests and bosses per bay. At x 1995–3965, y 2900–3575, the contrast is low but the inside ribs have vertical stiffeners.
- [Auguste Léon A73764X, 12 May 1925](../public/photos/full/A73764X.jpg), x 395–1760, y 760–1125. Count seven ordinary lamps on the west railing from the central group towards the south. The first is about one and a half post intervals out, then they occupy alternate posts. The railing continues to the stone pedestal. A cloth covers this junction in Rol.

## Inference and outstanding error

[The model](../src/bridgeIron.ts) divides the span into 31 equal bays. It continues the observed spacing through the short end returns, carries the rhythm to the opposite side and locates the railing at 19.78 m from the axis. Four balusters on each short return, the precise inner rib sections, the spacing of internal stiffeners, the twisted leaves and colours are estimates. The alternating masks and shells capture broad profiles only. The central sculptural group is unfinished.

As an independent check, project the tops of the ordinary lamps at 5.675 m over the local deck. The following are approximate columns from the left in the full scans. The Rol lens here is the trial 47.041° vertical field of view at x −48.750, z 79.260. This table records that trial even if the camera is later refined.

| West railing south from centre |    1 |    2 |    3 |    4 |    5 |    6 |    7 |
| ------------------------------ | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| A73764X observed               |  533 |  699 |  870 | 1043 | 1213 | 1384 | 1555 |
| A73764X projected              |  533 |  699 |  865 | 1030 | 1195 | 1360 | 1525 |
| 751 observed                   | 3255 | 3506 | 3838 | 4235 | 4721 | 5365 | 6215 |
| 751 projected                  | 3222 | 3469 | 3761 | 4111 | 4537 | 5069 | 5751 |

The interval count is stronger evidence than the exact station of a given lamp. The growing error, particularly on Rol, warrants checking camera, pitch and end treatment together. The last lamp alone would need a longitudinal change of about 3.8 m on Rol but only 1.3 m on Léon if the transverse position held. The [survey](survey.md) describes the camera constraints.

## Reproducing geometry and cost checks

Run `node --test tests/bridgeIron.test.mjs tests/candelabrum.test.mjs`. The tests section the actual triangles and check the base contact at four points on each lamp foot. The underbridge layer is omitted only for low cameras safely inside the opaque deck. In the most exposed case, the ray to the outermost ornament intersects the solid sill below its top. The sun retains this geometry.

[Ordinary lamps](../src/bridgeLights.ts) share one matrix buffer per level of detail. The visible entries go first. The sun can draw the complete row at the same resolution. Mirrors retain their own static copy. A stationary camera or a small movement that changes neither visibility nor detail requires no new lamp matrices.

The CPU replay samples 181 poses spaced 6.25 cm apart from z 5.75 to −5.5 at x 11.25, 1.72 m above the paving. The view is 1440 × 900, 55° vertical field, yaw 0°, pitch 14°. With the initial lamp meshes, 6–10 of 28 lamps intersected the main view. The median ordinary lamp submission fell from 205,984 to 37,956 triangles. This measures submitted geometry for the main view only. Use the browser benchmarks for frame time and the cost of reflections, shadows and post-processing.
