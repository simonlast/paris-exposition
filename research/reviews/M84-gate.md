# Pomone · light inside the open gate

M83 is the starting point for the October comparison.

## What the plates establish

[The two October exposures](../atlas/pomone.md#pale-strokes-and-the-gate) agree about a deep shadow beside the western stile and a darker gap between the fine ribs. They share a viewpoint. At native scale, after a one-pixel Gaussian, medians for 52/53/M83 are:

| Region in 52 | 52 | 53 | M83 |
|---|---:|---:|---:|
| x781–822, y1260–1437, outside |108|138|131|
| x827–834, y1234–1437, rear edge |64|69|117|
| x835–843, y1210–1434, bright stile |119|150|144|
| x872–916, y1234–1364, behind upper ribs |73|91|118|
| x874–917, y1374–1433, lower folds |66|75|114|
| x927–951, y1276–1435, jamb |85|105|105|
| x968–1063, y1248–1435, exit |58|64|48|

Use the ratios to the exposed plaster for judging a new capture. The upper gap is .67/.66 on the plates, .90 in M83. Do not equate photographic intensities to linear radiance. A darker exit would go the wrong way.

For y1240–1439 the west minimum and peak are x829/838 on both plates, x831/840 on M83. A trial decrease of 0.5° in bearing moves the free stile about two pixels left. It also loses **all four** independent comparisons of the 4× rasterized metal silhouette against the actual scans. Signed correlations of the stem silhouettes fall from .52/.55 to .27/.24 and shoulders from .44/.38 to .14/.06. Keep 84°. The dark free-edge return projects as a width of 2–3 px at the east behind the bright stile, followed immediately by a second bright edge, the hinge-side stile. A deeper stop on both sides would consume that secondary edge. No evidence for a door-sized dark panel. [The contemporary plan and section](https://www.chartes.psl.eu/sites/default/files/public/media/document/2026-02/08-napolitano_cjm2020-23-02-2026.pdf#page=13) help with the stair enclosure, not the infill. See also [the M72 joint checks](../reviews/M72.md).

## What the geometry contributes

The line of sight through the gate moves over the inward +X plaster face at X−3.115 m for x843–895 and then across the connecting +Z return at Z7 m. The October sun is screened from most of this area. The coarse grid samples 370 mm outside the plaster, beyond some of the actual gate members. At y3 m, z8.05, it gives .656 including estimated return vs .436 from the local transport study. Across the turn on Z7 with X−2.97 these are .582 and .479. The exposed bevel near x795 is .816 and .897.

The independent estimate traces 4096 cosine-distributed paths per point. It samples a standard overcast profile proportional to 1 + 2 sin(altitude). With zenith normalized to one, diffuse irradiance divided by π is 7/9 on horizontal ground. On an open vertical plane the sky contributes 1/6 + 4/(9π) and the ground .27 × 7/18 for assumed far-ground reflectance .27. The total open reference is .4131. The old D1 trial halved the gradient term by mistake. The corrected test uses the full term. Local blockers use the assembled two-sided triangles, with up to four diffuse bounces, instance/vertex luminance capped at .72. Excludes thin transparent planes, leaf cards, other buildings and direct sun. Treating bright metal as diffuse, unresolved local textures, and assumed exterior paving all add uncertainty. This is an approximate scale for indirect diffuse in a recess. It is not a photometric measurement of the building.

The revised transfer fits 24 spots per height at 2.1/3.0/3.9/4.6 m on two opposing walls. Ratio of estimated irradiance to shelter averages .649/.716/.795/.866. Linear least squares over height projects .606 at y1.66 to .994 at y6.14, rounded .61 and 1.0. RMS ratio error .260→.043. The held-out y5.3 mean is .876 vs .927 predicted. At y5.94, 50 mm below the coping with an 80 mm projection, it is .492 vs .983 predicted. That isolated contact zone warrants a separate study. Do not fit the whole gate to the coping. There is still a deficit of closure on the broad return in the plates that indirect light alone may not explain.

Only the two tagged, inward-facing lower stair surfaces interpolate this multiplier. No new texture, draw or geometry, one varying float and one indirect diffuse multiply. Keep direct light, roughness, specular, all metal and painting unchanged. Review the east screen and plaster at full light, the upper region, both obliques, steps and exit as negative controls. Check especially that the rib strokes gain separation without burying the actual wall pattern.

## Reproduce

Run `node research/pomone-gate.mjs` from the checkout with the current shelter and compare with `node --test tests/pomoneGlazing.test.mjs`. Each point records local xyz, mesh and instance, district fraction, simulated fraction, sky, exterior ground and one to four local bounces. The fitted rows exclude the bevel and rear turn. The additional high probes are kept separate. The renderer uses one interpolated value on the two inward faces and multiplies only diffuse indirect light.

## Matched capture

In the M84 matched image the western rear edge, upper openings and bends move from 117/118/114 to 101/109/104. Free stile contrast rises 7.3→12.2 and correlation to 52 improves .69→.78, without moving any rib. The opening is still too light and the exit too dark. Above six levels per channel changes are confined to x802–894 y1062–1463. The x781–799 reference stays at 134, but x808–822 lies on the corrected return, so the broader “outside” region is not an unchanged control. The east cheek is hidden by the geometry at this camera. It needs its own oblique review. Maker grade 3.25 technical, 3.0 aesthetic.
