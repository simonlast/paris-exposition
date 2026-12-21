# Pont de la Concorde and the upstream bend

The QA view is the eastern rail at x 19, z 43, eye 1.72 m above the walk, yaw 88°, pitch −21°. In [Plumet’s 1925 plan](https://cdm17210.contentdm.oclc.org/digital/collection/steedman/id/145), the crossing ends near scan points (271,1274) and (159,1568), with south and north bends around (409,1327) and (347,1637). [The existing plan conversion](water/backdrop.py) gives a south turn near x 350, z 34 and a bridge midpoint near x 439, z −10. Use that for identification and direction only.

## Position and silhouette

[AFGC](https://www.afgc.asso.fr/history-heritage/pont-de-la-concorde-a-paris/) records five circular openings of 25, 28, 31, 28 and 25 m, and preservation of the profile when the bridge was widened to 35 m in 1930–32. [La Revue EIN](https://www.revue-ein.com/article/histoire-d-eau--les-ponts-de-paris) gives about 14 m before symmetrical widening. Use 14.7 m overall at the rail as an estimate. The [1844 description](https://fr.wikisource.org/wiki/Dictionnaire_administratif_et_historique_des_rues_de_Paris_et_de_ses_monuments/Concorde_%28pont_de_la%29) gives 3 m piers with engaged columns but differs by 1 m for each noncentral span. Follow AFGC, independently checked below. Use [one eighth rise](https://www.e-rara.ch/download/pdf/5186518.pdf#page=8) and a common assumed 2.35 m depth to the crown. The deck parabola through y 1.94 at centre and 0.31 at ±75 m follows the modern roadway.

[Period postcards](https://paris1900.lartnouveau.com/ponts/pont_concorde/pont_de_la_concorde_1900.htm) give a stepped capital below the projecting pier platforms, slender dark cornice recess and grouped open parapet. The view toward the Chamber of Deputies is particularly useful. [Caillebotte, 1891](https://commons.wikimedia.org/wiki/File:Martial_Caillebotte_-_La_descente_d%27un_r%C3%A9verb%C3%A8re_%28Pont_de_la_Concorde%29%2C_1891.jpg) resolves turned balusters. Their numbers, platform dimensions, stone colours and mouldings are approximations for a distant silhouette. Lamp spacing and the skyline remain unresolved.

Run `python research/bridge-survey/concorde.py --cache .test/concorde` with [the axis study dependencies](axes/README.md). Modern IGN strips 39–41 in the adjacent Lambert 93 tile 0650 give opposed rim lines x = 424.624 − 0.3977 z and x = 464.956 − 0.3981 z. Use x = 444.8 − 0.398 z for the axis, positive station northward. Confirm against below-deck returns outside the modern edges. The median station of a sparse sample on a curved nose need not be its centre.

| Model station, m | −48 | −17 | +17 | +48 |
| --- | ---: | ---: | ---: | ---: |
| Valid points | 35 | 26 | 44 | 9 |
| Median station, m | −47.75 | −16.62 | 16.81 | 47.57 |

## Where the banks hide the arches

In modern strips at x 310, 330, 345 and 360 the inland 99th percentile of low southern returns (y ≤ −7) goes from z 24.1 to 26.8, 31.2 and 37.3 m. This supports the turn. Modern and historical shore heights can differ. At along-bank stations a 389 and 404 the low landing starts near d 30.6 and 38.1 in the [southeast bank frame](southeast.md). Between a 389 and 401 its median level lies within 0.03 m of −5.85. The model retains the existing walk to x 366 and compresses the turn into the remaining space, beginning at a 370. Beyond the crossing the banks continue as simplified envelopes.

Plan rays from the QA view to the near face give the following clear horizontal lengths in metres. They ignore terrain height, foliage, vehicles, foundations and parallax through the bore. They are sensitivity checks, not visibility counts.

| Southern limit | South outer | South inner | Centre | North inner | North outer |
| --- | ---: | ---: | ---: | ---: | ---: |
| Low shore estimate | 0 | 0.7 | 31 | 28 | 25 |
| Plumet turn | 0 | 18.7 | 31 | 28 | 25 |
| Approximate high walk | 0 | 22.4 | 31 | 28 | 25 |
| Model turn | 0 | 0.5 | 31 | 28 | 25 |

All five bores stay open in three dimensions. At x 365, z −100, yaw 144°, pitch −8°, the shaded wedge on the right is the southern retaining wall and low landing. The [integrated rays](../../tests/bank.mjs) check both approaches to each bore and pier. The old straight-wall shadow must stop before the southern turn. The water visibility test preserves the mirror whenever its wide view may reach the newly exposed strip.

## Coverage when moving

The earlier occlusion proof assumed the water stayed within 57 m of the straight centreline. The new southern strip beyond that bound fits inside X 368.83 to 1601.10 and Z −102.22 to 98.24 m. The extra test in [riverCamera](../../src/renderer/riverCamera.ts) conservatively keeps the mirror if the camera could see this strip. The test cone with a lateral slope less than one cannot reach the extension from the bridge. The small camera regression projects a point at (490,−8,97.5) into both tall and wide views. The regression fails if the new frustum check is removed.

An audit clipped this strip to 61,880 walking poses, 50,000 shifted or rolled lens poses and the ten photo poses. Zero additional views skipped the mirror. Of the 300 poses that reopened it, 66 actually admitted the new strip ignoring occlusion. A nearer wall can still hide it. The shadow calculation and solid wall test share the same southTurn coordinate. The shadow approximation ends one metre short of the turn. The far bank needs its own shadow treatment, especially at low sun.
