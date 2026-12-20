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

## Lamps and central relief

In [the Archives nationales collection](https://www.archives-nationales.culture.gouv.fr/archives-la-loupe/le-pont-alexandre-iii-raconte-par-les-archives), see CP/F/12/4445/M/3, pièce 3 for a 1900 planting plan and CP/F/12/4445/M/2A, pièce 48 for the preliminary sculpture design. The former constrains the bridge alignment and returns. The planting is not 1925 evidence. The latter shows the pair and ship but lacks the final reed lighting. Prefer photographs for their final contours.

The plan at 1470 × 1050 gives lamp centre = row centre + j × station vector for j = ±1.5, 3.5, … 13.5, taking both signs throughout. Measured by eye, fourteen top row marks give origin (696.57,371.43) and vector (29.888,3.470) px, coordinate RMS 0.54 px. The second row gives (695.57,697.36) and (29.880,3.479), RMS 0.60. There is a **three-post gap across centre**. The lamp rows are offset 36.7 px along the axis, about 1.22 pitches between rows. The two Ronde lamp bases on each side lie approximately 2.0–2.1 pitches beyond the ordinary lamp. The rail bends outward around ±15.05 pitches, passing through one intermediate post after the last lamp. Ronde is offset laterally a further 0.61 to 0.72 pitches. The southwest plinth in [the photograph with snow](https://commons.wikimedia.org/wiki/File:Pont_Alexandre-III_Paris,_France_-_panoramio_(12).jpg) shows this return in profile.

The 14 ordinary lamp tips in [Rol 751](../public/photos/full/751.jpg) at x 2133, 2228, 2334, 2455, 2592, 2752, 2928, 3255, 3506, 3838, 4235, 4721, 5365 and 6215 fit a single projective row x = (3079.116 − 14.511j)/(1 − 0.03972j), RMS 3.9 px. Holding the ordinary interval fixed and testing two or four posts across the middle raises that to 24.3 or 22.8 px. The first and last returns project differently in the photo because they are outside that line. Pitch in metres remains a separate question. Recheck plan orientation and image distortion before changing physical station coordinates.

[City of Paris, page 9](https://cdn.paris.fr/paris/2020/10/05/b61929c93301fc9455bb1d5046050a27.pdf#page=9) places the Seine and Paris ship downstream, the Neva and Russian arms upstream. Avoid transposing the casts. Some catalogue captions conflate them. In [Léon's A73764X](../public/photos/full/A73764X.jpg), x 296–514 y 886–997 gives the pair frontally. [Rol 751](../public/photos/full/751.jpg) x 2790–3260 y 2630–3050 resolves the projection, angled staff, thigh and shin in front of the lower band.

A later [frontal photograph](https://commons.wikimedia.org/wiki/File:Nymphes_Seine_Pont_Alexandre_III_Paris_1.jpg), [north oblique](https://commons.wikimedia.org/wiki/File:Sculptures_on_Pont_Alexandre-III_2,_Paris_2012.jpg), [south oblique](https://commons.wikimedia.org/wiki/File:Nymphs_de_la_Seine.jpg) and [ship detail](https://commons.wikimedia.org/wiki/File:Detail_6,_Pont_Alexandre-III,_Paris_December_2012.jpg) give complementary contours. With the two adjacent lamps as the baseline, the full group spans about 86% of that distance, the shield about 18%, and the reed tips to lower rosette about 44%. First block the large asymmetric arrangement of two seated bodies, each with one knee high and one leg reaching down across the rib. The left arm with staff stretches almost level, the right staff rises markedly. Resolve the curling support, two distinctive overturned urns, gilded staff heads and crowns, and bird over the right extended leg before modelling individual tendrils. The galley faces image left with a broad main sail, smaller sail, high stern, seven projecting oars and a small crown and pennant above. Below is one six-point gilded seed head. Four raised gold scroll centres lie each side between the seed head and nearest ordinary lamp. Reed tip counts differ by date. Their precise 1925 fittings are unresolved.

Rol 751 x 5150–6650 y 3230–4000 shows a thin upright partway between each pair of stout piers. Behind the fascia one sees a horizontal or gently inclined tie, small gussets and a diagonal face receding through the frame. The last dark elbow or pipe at x 6420–6690 is broader and is not evidence for repeating a pipe in every bay. [Coyau's underside view](https://commons.wikimedia.org/wiki/File:Pont_Alexandre_III_Paris_02.jpg) resolves a transverse X spanning rib to rib, two rectangular channels above and below, riveted gusset plates, and a repeated row of narrow floor beams overhead. Separate these from the lighter longitudinal stays. [Looking north from the river](https://commons.wikimedia.org/wiki/File:France-000486B_-_Alexandre_III_Bridge_(14893917832).jpg), x 1050–1900 y 2720–3530 shows the outer bearing boss and ledge in later paint. See the tilted plate, first three feet and ledge at x 1970–2460 y 3350–3510 of 751. The boss colour, exact profile and hidden overlaps remain estimates.

## Northwest landing

In [Rol 751](../public/photos/full/751.jpg), the arch at x1160–1370, y3140–3400 has five broad lobes overhead. On the left there are three graduated scrolls above vertical bars and a larger spiral near the ground. The right passage looks open. A foreground diagonal and wheel obscure its lower part. The spiral centres are about (1218,3261), (1234,3264), (1256,3250) and (1234,3343). Rol resolves a single covered urn at x1074–1168, y2835–2976 on the left end pier. There is no corresponding urn at the right end.

[Dennis G. Jarvis, 22 June 2014, CC BY-SA 2.0](https://commons.wikimedia.org/wiki/File:France-000486B_-_Alexandre_III_Bridge_(14893917832).jpg) shows the same lobe pattern at x177–450, y2855–3140 and the turned urn with two curled ears at x40–265, y2490–2700. The truck hides much of the gate. This supports continuity of the design, without establishing that the ironwork survived unchanged. The shell folds and silvery tone are interpretations of the later image. No historic colour, exact rod section, hinge mechanism, or decoration on the far surface is established. The number of folds is an estimate. The estimated 2.6 m urn height follows the ratio of urn to coping and quay in Rol. The modern silhouette constrains the rolled handles, lid, foot and waist. Lamp hardware in the background is omitted.

The gate uses 303 transformed rectangular bars, 3,636 triangles and one draw. A connectivity test against oriented boxes caught a floating end on the third rod. The final tests check both contacts, face normals, open passage, shell coverage and mesh cost. The 2,188 triangles of the urn share the surrounding stone batch. Projecting the contemporary and period profiles independently avoided adding a matching ornament to the other pier.

## Station sources

The [Archives nationales](https://www.archives-nationales.culture.gouv.fr/archives-la-loupe/le-pont-alexandre-iii-raconte-par-les-archives) catalogue lists CP/F/12/4445/M/3, pièce 3 as undated. Its [plan](https://s3.fr-par.scw.cloud/an-p0-bucket/an-public/files/D%C3%A9couvrir/Archives%20%C3%A0%20la%20loupe/Pont%20Alexandre%20III/visuel_pont_alexandreIII.3.jpg?VersionId=1780578787588331) is labelled for the 1900 exhibition. The north staircase, bend at the pylon and paired rows of ordinary lamps are legible. Positions on both rows independently support seven ordinary lamps on each side of the central interval. For exact station marks and the separate fit to Rol see the lamp analysis above. CP/F/12/4445/M/1, pièce 3 shows a preliminary perspective. CP/F/12/4445/M/2A, pièce 48 gives the preliminary central sculpture. Neither fixes the 1925 gate profile.

## Western girders in daylight

The photographs show pearl-grey iron substantially darker than the brightest plaster. To check this, compare median encoded luma (0–255, coefficients 0.2126, 0.7152, 0.0722 on sRGB) in the following rectangles of the full scans. Coordinates are x, y, width, height. Pool the pixels before computing medians.

| Surface | Rol 751 | Léon A73764X |
| --- | --- | --- |
| Plaster | 231 at (5640,2690,150,40) | 134 at (1278,864,36,17), (1352,865,18,27) |
| Pier faces | 145 at (6242,3465,45,435), (5794,3432,29,268) | 102 at (1467,1016,6,31), (1553,1025,6,43), (1637,1023,6,66) |
| Garland | 147 at (5913,3317,157,65) | 100 at (1491,1002,32,8), (1586,1006,17,10) |
| Lower rib | 174 at (5450,3730,80,30), (5605,3810,115,22) | 109 at (1409,1061,33,16), (1322,1040,33,11) |
| Recessed fascia | 61 at (5880,3080,100,23) | 67 at (1488,974,42,12) |

The source values include weather, camera response, exposure, ageing and scan processing. They constrain local contrast. They cannot yield a unique paint recipe. The simulation uses a rough dielectric grey coating, a darker recessed band and brighter metal leaf. Raking light breaks across the folded crests, ridged clasp and flared plate below the spiral shell. The 1925 plates and the later detail agree on those masses. Their exact curvature, sectional thicknesses, gold coverage and paint roughness remain estimates.

In the open bays the transverse braces cross from rib to rib behind the principal piers. The intermediate upright now stands free of the previous pair of oblique bars in the front plane. The exact brace count, gusset sizes, cross sections and repetition away from the photographed end remain uncertain. In `node --test tests/bridgeIron.test.mjs tests/ironRelief.test.mjs`, rays along the bridge meet both diagonals and pass through the clear space between them. The shell test checks the projection of each side of the flared holder above its neck.
