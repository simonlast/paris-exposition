# The reflected opening

Compare [Rol 751](../../public/photos/full/751.jpg) with [A73764X](../../public/photos/full/A73764X.jpg). The first constrains a bank seen through the bridge and a reflection at a steep angle. The second constrains the same water at a grazing angle. Lens and exposure are estimates. The two cameras use the same material. No darkening based on image coordinates is applied to the model.

## Reproduction

Run `COMPARE_DIR=.test/river-pairs npm run compare -- --west` on each revision in separate directories. Then use `python3 research/reviews/river.py path/to/baseline path/to/candidate`. The script checks identical source panels and reads fixed rectangles in the original exported JPEG pairs. Each cell gives mean display luma and the width of the middle 80 percent. Larger width means more local contrast. The measure includes grain, silhouette and geometric errors in both panels.

| Region | Scan | M33 | Trial |
| --- | ---: | ---: | ---: |
| 751, opening | 28.2 / 7.0 | 53.9 / 19.9 | 45.6 / 14.9 |
| 751, west water | 161.8 / 30.0 | 131.5 / 31.3 | 131.9 / 30.0 |
| 751, reflected span | 35.9 / 29.0 | 66.3 / 29.0 | 66.2 / 34.3 |
| 751, waterline | 29.0 / 22.0 | 61.4 / 21.3 | 60.6 / 26.6 |
| A73764X, beyond deck | 164.9 / 18.5 | 186.4 / 19.2 | 155.1 / 16.0 |
| A73764X, reflection | 113.6 / 25.4 | 156.2 / 59.4 | 145.4 / 44.0 |
| A73764X, foreground | 147.7 / 29.8 | 128.5 / 55.1 | 125.0 / 51.9 |

## Path of light

Rays through the bright bars of 751 hit actual masonry near the north bearing, alternating with the interior iron feet. For example, at x395 y396 on the right panel the ray hits (5.68, −6.88, −56.56) m. Seven pixels to the right the iron is at (5.72, −6.77, −53.55) m. Part of each long path crosses a region sheltered from sunlight. The old air model lifted even a black surface there.

The new estimate projects the oblique bridge footprint along the sun onto a slab between the water and a mean deck height of 0.75 m. Intersect the viewing segment with that prism. A reflected segment folds at the river surface, so light blocked above the water is counted along both legs. Keep the same air density and transmission. Reduce the light scattered toward the eye by the shaded fraction, allowing more diffuse light under clouds. The coefficients are estimates. No per-camera fit or added texture samples. The sky exposure field previously faded out over the bottom three metres even though it extends one metre below the river. It now reaches full weight at water level. This accounts for the lower variation across the lit openings.

The aperture test in `tests/riverLight.mjs` reads back the real shader. It checks transverse and oblique distances, zero and full coverage, inclined sun, direct and reflected paths. Run `npm run test:river` after building. Use `npm run test:river-integration` for the separate small-patch motion diagnostic.

## Rejected effects

- A much paler return from suspended sediment brought the west water up to 143 but washed out the dark reflection to 78. The water near (−21.5, −8, 31.7) is sunlit and reflects the dark bridge. Moving the cast shadow to darken this area would place it on the wrong side of the deck.
- Tilting the reflected ray toward a mean visible facet introduced a hard triangle where the reflected depth switched from masonry to sky. Its smooth numerical profile in small windows missed an obvious full-frame defect. Reject both tilt strengths.
- A floating-point mirror produced less than one level of change across these patches. Retain the existing mirror format.
- The retained trial uses the projected surface footprint to estimate the lost slope variance at three physical wave scales. Use it for the effective angle of incidence and visible facet fraction. The existing mirror still supplies reflected direction and radiance. This reduces distant ripple contrast. Foreground A73764X is slightly darker than before, the photographed shadow strip is still too weak and distant buildings remain incomplete. Neither river view meets the visual threshold.
