# Southeast landing

The [1925 plan by Charles Plumet](https://cdm17210.contentdm.oclc.org/digital/collection/steedman/id/145) places an open strip between the bridge and Vitraux Mauméjean, plot 54. On the 3129 × 2521 scan the edge runs roughly from (1015,1301) to (1103,1291). The [plan conversion](../../tools/plan.py) gives a slope near −0.12 in local X,Z. It places the edge about a metre nearer the water than the modern survey. The [1900 deck plan](https://www.archives-nationales.culture.gouv.fr/archives-la-loupe/le-pont-alexandre-iii-raconte-par-les-archives) supports a return and steps behind the pylon. Neither plan determines the grade in summer 1925 or the construction under plot 54.

Use the [IGN source, filtering and coordinate conversion](axes/README.md) with Lambert 93 bounds (649654,6862755,24) to (649756,6862806,45). All 85,596 returns passed filtering. In the terrain frame let a = (x − 0.1(z − 56)) / √1.01 and s = z + 0.1x. In strips |Δa| < 1.5 m, the table gives median elevation within |s − 60| < 0.5 m and the inland 99th percentile of s for −6.5 < y < −5.5 m. Each median uses at least 48 returns from three flight lines.

| a (m) | 24 | 27 | 30 | 33 | 39 | 48 | 57 | 72 | 78 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| y (m) | −6.00 | −6.09 | −6.11 | −6.13 | −6.17 | −6.18 | −6.16 | −6.06 | −6.04 |
| Inland extent s (m) | 64.9 | 69.3 | 72.3 | 73.3 | 73.3 | 76.4 | 77.4 | 77.0 | 76.5 |

The model continues the low paving at about −6 m to plot 54, with coping near s 54.5. The stair is represented by a retaining face. The rail profile and three tree depths are estimates. The trees follow the sightlines in [A73764X](../../public/photos/full/A73764X.jpg) to supported ground at s 80. [The canopy test](../../tests/quayTrees.test.mjs) checks their projected tips and clearance.

In the 1440 × 900 mouth view, pixel (639,590) formerly hit a terrain slab at x 27.43, just beyond the exit. It now reaches the provisional plot 54 footing at x 78.40. Pixel (638,610) reaches the lower quay at x 55.20. [The assembled geometry test](../../tests/abutmentSightlines.mjs) checks the opening, landing, upper walk and guard. The view through the bore is a geometric prediction. No 1925 photograph from that camera has been identified.

## Continuation beyond plot 54

The M19 surface at a = 79 m stepped abruptly from s = 54.49 to 49.12. It exposed a pale wall in Léon's view. Plumet's line between (660,1346) and (835,1325) and the water edge next to the landing both suggest a continuous bank. The plan is uncertain at the metre scale.

The additional Lambert 93 query from (649706,6862755,24) to (649935,6862840,45) returned 229,257 points. Apply the same survey transform as above. Within 1.5 m of each station, select −6.5 < y < −5.5 m and compute the first percentile of s. Omit the middle reach with its modern floating structures.

| a (m) | 75 | 80 | 175 | 200 | 225 | 235 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| s (m) | 54.10 | 54.15 | 53.56 | 53.39 | 53.19 | 53.07 |

The proposed coping line in terrain coordinates is d = −1.5 − 0.0065(a − 23). The [assembly check](../../tests/abutmentSightlines.mjs) tests water sightlines and the supporting apron. On the 1896 × 724 paired image, the first intersection for (1443,420) moves from x = 78.10 at y = −7.07 to x = 105.13 at y = −7.85. The light patch from the provisional foundation of plot 54 persists at x1448–1456. The shape of the dark object at this position in the plate is unresolved.
