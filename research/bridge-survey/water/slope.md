# Reflected light beneath Alexandre III

At the viewing angle in [A73764X](../../../public/photos/full/A73764X.jpg), subpixel slopes redirect reflected sky toward the underside of the span. Three evenly spaced samples of the reflection lobe miss this boundary. The trial partitions it into rays below, through and above the bridge envelope, samples the existing planar mirror in each interval and combines their radiance by projected weight.

## Reproduce the angular and distant geometry checks

Run from the repository root with Python 3, NumPy and SciPy.

```sh
python3 research/bridge-survey/water/aperture.py
python3 research/bridge-survey/water/backdrop.py
```

[aperture.py](aperture.py) compares reflected fractions using moments from direct numerical integration. [backdrop.py](backdrop.py) projects the plan endpoints and evaluates the distant obstruction with the same bridge limits. The scripts share the frozen camera and surface model in [rays.py](rays.py). They require no image files or renderer. The shader trials and measurements of the rendered images below are historical observations. The scripts do not regenerate those trials or the seeded hit-distance test.

## Slope integration

Use [the existing control strips](README.md) and [facet quadrature](rays.py). Transform the horizontal ray into the oblique survey frame, intersect transverse limits ±20 m and stations ±53.5 m, and take the angular range from the far soffit to a nominal upper deck 9.15 m above the river. Hold azimuth fixed. For each slope distribution store the reflected weight, mean elevation offset and elevation deviation in a 128 × 32 table. Approximate the vertical direction cosine distribution by a cubic cumulative function over ±2 projected deviations, clipped at the horizon. Its integral and first moment give the fractional weight and representative ray for each interval.

For 7,164 directions in columns 80–259, every fifth column, rows 371–569, the blocked fraction has RMS error 0.023 against 401-point facet integration. Three unpartitioned rays at the mean and ±1.31 deviations give 0.150. Both tests assume all slope bands unresolved and mean gust. Neither measures colour. The first trial used two iterations to find the underside. On 12,000 seeded directions at varied bearings, a residual over 5 cm remained on 5–9% of blocked rays. The second trial solves the positive quadratic root starting at the entry plane and checks reflected depth to reject nearer objects.

The table reports green-channel medians in the 942 × 699 comparison. Both endpoints in the row labels are included. The last column finds the minimum of row medians in rows 400–545 after Gaussian smoothing at σ = 2 px.

| Source | 371–395 | 422–446 | 545–569 | Minimum row |
| --- | ---: | ---: | ---: | ---: |
| Léon | 163 | 109 | 136 | 435 |
| M21 | 191 | 176 | 142 | 489 |
| First trial | 135 | 138 | 142 | 419 |
| Second trial | 179 | 151 | 142 | 454 |

The first trial reflected the foreground span on water beyond it. The second removed most of that wedge but retained a broken line and a bright central band. Near row 415 almost all outgoing rays clear the deck. At row 435 about one third intercept it. One mirror depth layer cannot recover scenery hidden behind the bridge from the reflected camera. The model omits angular spread across the river and uncertain distant reflectors. Keep the experiment out of the walking scene pending a verified eastern backdrop, separate sky and body-light tests, and new motion and timing checks.

## Distant scenery

On [Plumet's site plan](../../README.md), the line marked Pont de la Concorde runs from approximately (271,1274) to (159,1568) on the original scan. In the plan frame this gives (X,Z) ≈ (415,59) to (469,−79) m, with the north quay turning at about (380,−111) m. The line alone gives no height. The projected waterline is around native y996–1007, close to or hidden behind Alexandre III. Dark shapes in A73764X around (160,1012) and (1320,1102) project onto the water near (328,−87) and (53,42) m respectively. These positions depend on those marks being water contacts. Neither establishes a fixed building or an identifiable vessel.

As a sensitivity test, [backdrop.py](backdrop.py) assumes a completely opaque crossing 10 m above the water and the same height along the north bend. Together they intercept at most 19.8%, 4.4% and 1.1% of the reflected weight in the three control strips above, within the assumed geometry and fixed azimuth. The estimates include any rays already reaching other bank geometry. An open span would intercept less. The large middle-strip brightness error warrants checking direct illumination, sky radiance, and the position of the reflected bridge before adding far scenery.
