# The Pont Alexandre III ironwork

## What the plates resolve

[AFGC's technical description](https://www.afgc.asso.fr/history-heritage/pont-alexandre-iii-a-paris/) specifies 15 cast steel ribs, a 107 m span and a 1:17 rise. The [common profile](../src/bridgeProfile.ts) uses that span for the parabolic intrados and the sun projection into the Seine. Mouton gives 110 m for the opening. The endpoints may differ. His rib depths of 1 m at the crown and 1.42 m at the haunches guide a smooth quadratic interpolation. The model crown is 0.52 m below the street datum, 7.48 m above the model water. This height is a photographic estimate, sensitive to the camera and river level. The full bridge is 40 m wide.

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

## Ironwork colour and carving

Benjamin Mouton’s [Pont Alexandre III conservation study](https://publ.icomos.org/publicomos/jlbSai?base=technica&file=1275.pdf&html=Bur&path=Fontes_fers_aciers_architecture.pdf#page=48) in *Fontes, fers et aciers dans l’architecture*, Les Cahiers de la section française de l’ICOMOS, Nancy meeting, 16–18 November 1995, pp. 91–93, describes the cast-iron masks, marine garlands, cornice and balustrade. The candelabra use copper alloys and the cartouches are worked copper. The polychromy section on pp. 92–93 cites Charles Duplomb’s 1911 description of pearl white, April 1900 records of gold leaf, and 1901 contractors’ statements. It distinguishes the originally honey-coloured copper alloys from painted iron.

Annick Texier at the Laboratoire de recherche des monuments historiques examined paint cross sections and X-ray fluorescence. Grey-white coats over an orange primer recur in ferrous ornaments. Samples also confirm the recorded distribution of gold leaf. The authors tentatively assign campaigns to 1900, 1925, 1936 onward and 1950. They do not date a specific repaint to either 1925 photograph. The model estimates pearl-grey values under summer light. The location of the accents follows later photographs where consistent with early highlights. Exact wear, reflectance and the extent of gilding in April and May 1925 remain uncertain.

[Rol 751](../public/photos/full/751.jpg) at x 6000–6450, y 2880–3480 shows the mask below the closest lamp, with a projecting forehead, cheek, curls and the bright strip of a ribbon. The next intermediate pier has a round boss beneath a curved fan. Michel Petit’s [frontal mask](https://commons.wikimedia.org/wiki/File:Detail_5,_Pont_Alexandre-III,_Paris_December_2012.jpg) and [spiral shell](https://commons.wikimedia.org/wiki/File:Detail_4,_Pont_Alexandre-III,_Paris_December_2012.jpg) (CC BY 2.0) and Thesupermat’s [oblique](https://commons.wikimedia.org/wiki/File:Paris_-_Le_Pont_Alexandre_III_-_248.JPG) (CC BY-SA 3.0) clarify the turn of the hair and individual shell and ribbon profiles. These later photographs are study references only. They do not establish every 1925 detail.

The [relief test](../tests/ironRelief.test.mjs) casts rays at the western mask, adjacent shell and cornice. The nose must project past the brow line and chin. The intermediate shell must turn out above a narrower stem. The cornice must project farther over each pier than over the gap. The numerical clearances are regression thresholds for this reconstruction. The photographs establish the order of those surfaces but do not measure their depths.

The foliage and locks resolve the large folds, with smaller creases, individual fruits, eyelids and ribbons still approximate. Close views show faceted relief and the steelwork beyond the garlands remains much lighter than the recesses in Rol. Neither a modern close-up nor a 1925 photograph made in a different light gives an absolute comparison for reflectance.


## Checking the span against both photographs

With the same camera and a transverse station of 19.78 m, inversion of the seven lamp positions gives a mean step of 7.40 m in Rol and 7.13 m in Léon. The 31-bay model gives 6.90 m. A 29-bay trial (7.38 m) helped Rol but moved the last lamp from about 30 to 78 pixels of horizontal error on Léon. Keep the unaltered 31 intervals until the inset, skew and lens can be better constrained together. The southwest bronze projects from that same structure, so moving the camera to align just the lamps would invalidate the other controls.

In 751 at x 6160–6820, y 3480–4820, the rib runs behind the rusticated courses below the last pilaster with no view of the river between them. The additional 34 cm at either end of the outer rib goes inside the stone. Its hidden bearing length and the depth of the intermediate ties are estimates. The farther bearings can be studied at x 1970–2470, y 3350–3510. The rays in the section test check both faces of each outer flange, including the small reflection mesh.
