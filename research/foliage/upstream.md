# Trees beyond the southern arch

[A73764X](../../public/photos/full/A73764X.jpg) shows two broad crowns separated by a shallow dip near x1410, and a lower, more broken group beside the right post. The earlier tree line had its first two peaks 10–15 px too high in the rendered outline. The left shoulder rose too late near x1275, the first dip was offset to the right and too many clear holes reached the roof.

Keep the ten existing upstream planting sites, width parameters, seeded layout and nominal 12 m forms. Seven trees change height by −1.35 to +1.15 m. Six turn by up to one radian. A turn can select a different existing branching pattern and changes the built-in crown aspect. These are estimates of the projected mass. One sightline cannot determine the individual heights, depths, rotations or species.

I measured the median upper boundary in 45 strips ten native pixels wide, starting at x1260. A coarse two-pixel projection of the three existing crown meshes and leaf cutouts narrowed the height and orientation choices. The first fits used alternate strips, then two of each three. The later selection used the full visible profile and the body openings. All values below are fit diagnostics on the same view. They do not establish out-of-sample accuracy.

| Trial | Body sky % | Edge sky % | Body sky at .77 % | Outline RMS px | Saddle sky % | Right sky % |
|---|---:|---:|---:|---:|---:|---:|
| Photo | 5.19 | 76.07 | 2.07 | — | 21.98 | 36.94 |
| Before | 8.78 | 67.94 | 7.34 | 10.75 | 29.05 | 18.78 |
| J3 | 10.08 | 75.07 | 8.93 | 7.39 | 46.59 | 20.75 |
| J6 | 5.48 | 75.47 | 4.24 | 7.63 | 18.97 | 20.88 |
| J25 | 5.21 | 75.03 | 4.01 | 7.24 | 18.97 | 24.97 |

J3 reduced boundary error but opened a bright slit between crowns. Turning the central crown in J6 closes most of the slit and restores a rounded peak. J7 had a slightly lower boundary error but a conspicuous central spike. Moving that trunk laterally gave inconsistent results across angles and lacks support. J25 retains J6’s centre, softens a second spike on the right and recovers some sky there. On the three other control crops (garden, dome and entrance) paired JPEGs remained byte-identical.

The western side of the central peak fits well. The eastern shoulder falls too fast at x1520–1540 and the right group still reads dense and high in contrast. Source blue separation is 38.65% versus 51.72% rendered. Grain, haze and bright leaves complicate segmentation. The mean absolute outline error drops from 8.80 to 5.16 px at .64, from 9.34 to 6.75 at .52 and from 12.80 to 9.72 at .77. The visual selection sacrifices a little .64 mask agreement relative to J7.

## Check

Run `node tests/canopy.mjs`, then `python research/foliage/light.py .test/canopy` and `python research/foliage/skyline.py .test/canopy`. Both accept more directories. Keep the native framing fixed. The latter measures the first dark boundary at x1258–1675, with missing columns clamped to y808. It counts .64 mask disagreement in y709–770 (14.17% down to 9.48%). The two local sky tests use y750–770 with x1390–1449 and x1590–1659.

Run `node --test tests/quayTrees.test.mjs` and `node tools/geometry.mjs` for the tip, clearance and population checks. Projected triangle centres at the three old controls land at y742, 726 and 752, within the existing ±16 px limits. Triangle centres are a separate geometric proxy from the visible outline. An additional local test placed an all-admitting frustum above each site at y6 and checked 610 instances including the near shoots against the two expanded pavilion bounds. No intersections. The archived 510-tree census still peaks at 102, 101, 100 and 150, with the largest horizontal offset increasing from 5.897 m to 6.049 m. The 24 m broad phase has margin for the 16 m detail range.

## M56 · Paired right crowns

Fit the two overlapping right crowns together. Two independent upper envelopes conceal each other's holes. For a coarse search use the union of their projected alpha-tested coverage in each strip, then check the lit render at native scale. Nearly matching the correct fraction with a deep notch was a failure. The selected orientation puts the right tip farther along the slope and reduces the notch. Retain all existing root positions and parameterized widths. The angle at station 52 selects a different one of the existing three forms.

Across about forty rendered trials, the right opening went from 25.37% to 36.60% against 36.94% in the photograph. The middle saddle remains 19.05% vs 21.98%. Native outline RMS changes little, from 7.24 to 7.21 pixels. Upper mask disagreement drops from 9.48% to 9.19%, the stricter .77 threshold worsens from 9.73 to 9.98 pixels MAE, and body openness rises from 5.25% to 5.53% vs 5.19%. The tree line still ends too soon before the post. The same reference was used throughout. Treat these as fit residuals from one sightline.
