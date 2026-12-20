# How high was the upper crest in 1925?

**A compact dark group rising to about 3.6–3.75 m in the survey frame is credible.** The much taller clear cylinders in later photographs have no independent confirmation in these two 1925 exposures. Slender dark stems may disappear in the architectural background. A transparent object against a bright wall is particularly difficult to rule out. This test constrains the visible mass. It cannot prove the date of a fixture or its absence.

## Independent plate measurements

Run `python research/bridge-survey/cartouche/crest.py` from the repository root with NumPy, SciPy, Pillow and the project's Node installation. An optional first argument gives the path of a different TypeScript casting. The test uses the two original scans and [frozen camera poses](README.md). All coordinates below are native pixels from the upper left.

* In [Rol 751](../../../public/photos/full/751.jpg), the pale pillars and boundary of a dark window complicate the reading. Look at x3037–3111 y2550–2690. A narrow black mark at x3012 y2605 is set apart from the crest.
* In [Léon A73764X](../../../public/photos/full/A73764X.jpg), look at x384–419 y860–910. The central mass darkens first. The two sloping sides darken five pixels farther down. The bright ship sits below, around x400 y931.

Convert the scans with Pillow L and smooth at σ 1.2 px. Per row in each inclusive strip, take the 20th percentile. Count the first of three consecutive rows below the listed threshold. Starting rows avoid the adjacent building edge. Varying the thresholds by ±5 gives the onset ranges below. The spread measures sensitivity to one choice, not a confidence interval. The two scans have different contrast, grain and lighting.

For geometry, project each triangle of the isolated key. At every selected column centre take the first vertical intersection with a triangle edge, then the 20th percentile across the strip. The table compares this prediction to the observed central threshold. Positive errors are too low on screen. Inputs are the existing low crest at Y 3.06, a first trial at 3.712 m and V11/V12 at 3.713 m. The final two versions share all seven measurements to the displayed precision.

| Plate and columns | Start | Threshold | Onset (range) | Low crest error | First trial error | V11/V12 error |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Rol 3037–3048 | 2550 | 130 | 2643 (2640–44) | +64.8 | +6.9 | +11.7 |
| Rol 3056–3063 | 2550 | 125 | 2643 (2640–45) | +68.1 | −0.9 | −3.7 |
| Rol 3073–3084 | 2625 | 165 | 2665 (2664–65) | +50.6 | −6.4 | +11.9 |
| Rol 3099–3111 | 2634 | 165 | 2649 (2648–49) | +69.8 | +21.5 | +6.9 |
| Léon 384–393 | 860 | 85 | 889 (889–90) | +9.1 | −1.7 | −6.1 |
| Léon 397–405 | 860 | 85 | 885 (884–86) | +12.2 | −1.9 | −1.8 |
| Léon 411–419 | 860 | 85 | 890 (889–91) | +9.5 | −4.3 | −4.0 |

These are controls used to guide shape. They are not held-out validation. V11 brings the last Rol strip closer, but shifts the opening in the centre and a thin left edge in Léon farther from the visible mass. The background edge and the head of the right-hand figure overlap the projection. No isolated stem can be triangulated there. In Léon, 1 px spans roughly 42 mm at this distance. The partial coverage of a subpixel tip cannot reliably indicate its exact height.

## Later images

In [C10 and B2](sources.csv), the number of pale tips varies with viewpoint and possibly date. B2 at x2370–2615 y1060–1160 shows about five flutes including the partial margins, rounded overhanging lips and transverse bands. C10 shows dark seed heads surrounded by curling blades. Exact number and depths of stems, rear attachment and cast colours are unknown.

Intersect six C10 sightlines with X −20.8 and −19.6 m, deliberately spanning a broad depth bracket. The following ranges propagate that choice only. Camera uncertainty, correspondence and later repairs matter more. No glint in the period photographs was used to locate a modern tip.

| C10 samples | Survey Y | Rol row | Léon row |
| --- | ---: | ---: | ---: |
| Upper glass tips (2436,277), (2659,277) | 4.36–4.38 | 2568–2574 | 866 |
| Just below glass (2466,365), (2605,367) | 4.09–4.12 | 2596–2600 | 872 |
| Dark heads (2504,502), (2604,511) | 3.66–3.70 | 2638–2644 | 882–883 |

The dark head projections agree most closely with both photographs. Omit the tall spray until a clearer period image establishes its form.

## What the walking views reveal

The two 1440 × 900 views use x, z, eye height, yaw and pitch. Inspect the main section from (−24, 2.2, 1, 90°, 0°) and the low approach from (−26, −1, −2, 117°, 23°). The latter is an inspection pose. Choose V12. The V10 forked tips and exposed crossbar give way to an overlapping cluster seated on the five shell lips. The dark bronze still separates from the gold at the low angle. In the main view the small crest scrolls lack the modelling inside their centres. V12 narrows the fluted fan and gives its five lips the double ridge seen in B2. The wider shoulders fit better in the low view. The abrupt end of the left stem near (595,130) remains visible. The close frontal photograph suggests a deeper overlap around the central rib and finer texture across the flutes. The earlier, much taller glass silhouettes remain unverified for the exhibition.

For material comparison, take the median of 8-bit Pillow L in half-open rectangles. The V10, warmer gilding trial, V11 and V12 values at the main sail (600,230)–(736,307) are 151, 138, 141, 141. On the lower apron (660,542)–(746,575) they are 51, 32, 35, 35. In the low view at the changed crest (716,200)–(770,259) they are 51, 36, 43, 39. Both the material and shape change at the crest in V11. The checks describe visible contrast rather than verifying an archival colour.
