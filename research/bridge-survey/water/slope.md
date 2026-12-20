# Reflected light beneath Alexandre III

At the viewing angle in [A73764X](../../../public/photos/full/A73764X.jpg), subpixel slopes redirect reflected sky toward the underside of the span. Three evenly spaced samples of the reflection lobe miss this boundary. The trial partitions it into rays below, through and above the bridge envelope, samples the existing planar mirror in each interval and combines their radiance by projected weight.

Use [the existing control strips](README.md) and [facet quadrature](rays.py). Transform the horizontal ray into the oblique survey frame, intersect transverse limits ±20 m and stations ±53.5 m, and take the angular range from the far soffit to a nominal upper deck 9.15 m above the river. Hold azimuth fixed. For each slope distribution store the reflected weight, mean elevation offset and elevation deviation in a 128 × 32 table. Approximate the vertical direction cosine distribution by a cubic cumulative function over ±2 projected deviations, clipped at the horizon. Its integral and first moment give the fractional weight and representative ray for each interval.

For 7,164 directions in columns 80–259, every fifth column, rows 371–569, the blocked fraction has RMS error 0.023 against 401-point facet integration. Three unpartitioned rays at the mean and ±1.31 deviations give 0.150. Both tests assume all slope bands unresolved and mean gust. Neither measures colour. The first trial used two iterations to find the underside. On 12,000 seeded directions at varied bearings, a residual over 5 cm remained on 5–9% of blocked rays. The second trial solves the positive quadratic root starting at the entry plane and checks reflected depth to reject nearer objects.

These are green-channel medians in the 942 × 699 comparison, with exclusive row ends. The last column finds the minimum of row medians in rows 400–545 after Gaussian smoothing at σ = 2 px.

| Source | 371–395 | 422–446 | 545–569 | Minimum row |
| --- | ---: | ---: | ---: | ---: |
| Léon | 163 | 109 | 136 | 435 |
| M21 | 191 | 176 | 142 | 489 |
| First trial | 135 | 138 | 142 | 419 |
| Second trial | 179 | 151 | 142 | 454 |

The first trial reflected the foreground span on water beyond it. The second removed most of that wedge but retained a broken line and a bright central band. Near row 415 almost all outgoing rays clear the deck. At row 435 about one third intercept it. One mirror depth layer cannot recover scenery hidden behind the bridge from the reflected camera. The model omits angular spread across the river and uncertain distant reflectors. Keep the experiment out of the walking scene pending a verified eastern backdrop, separate sky and body-light tests, and new motion and timing checks.
