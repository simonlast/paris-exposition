# M79 · Daylight under the central portals

Compare Auguste Léon’s [A45530, DELZA](../../public/photos/full/A45530.jpg) and [A47154, Lina Mouton](../../public/photos/full/A47154.jpg), Musée départemental Albert-Kahn. Retain the [surveyed panels and rails](../bridge-survey/soffit/README.md), including the pale raised turn. These colour photographs constrain brightness relationships within each exposure. Glass, archival reproduction, different sky conditions and the age of the plates limit absolute colour matching.

## Diagnosis and experiment

In the 1024-wide fixed DELZA view, source and model median pavement luma are 218 and 219. The disc measures 153 and 149, the sunlit facade 198 and 237, the ceiling field 79 and 58. A global exposure lift would worsen the facade. The sheltered arch sees little sky, yet a broad patch of sunlit stone lies directly beneath it. The existing daylight field includes a minimum diffuse fill but cannot respond separately to direct sun on that paving.

For a scale check, use a level patch at 1.155 m sampled every 4 cm from x 8.85 to 13.65 m and z −5.9 to +5.9 m. Check sun visibility through the edge of the portal at x 11.25 ± 2.91 m. Keep 24 cm below the inclined head and 35 cm inside the returns. For the vector r from underside to sample and unit surface normal n, sum `max(0, n·r) × (−r.y) × dA / (π |r|⁴)` over lit paving. At the nine combinations of x 9.94, 11.25, 12.56 and z −5.90, −4.85, −3.56 m on the DELZA slope, sampled sky visibility is .065–.169. The lit paving subtends .164–.210 of the cosine-weighted hemisphere. Mean transfer is .186 for DELZA and .122 after rotating the frame into Lina with its own [sun](../../src/light/parisLight.ts).

1. B1 adds a diffuse return to central arch margins, rails, ties and boards. Use the working paving colour #c9c0ae in linear light. Scale by sun intensity, sun elevation, receiver diffuse albedo, and an approximate transfer of `.25 × max(0, −n.y) × clamp(1 − .31 |sun.z| / max(.01, |sun.x|), 0, 1)`. This gives .183 and .122 on the slopes. The estimate varies with physical sun direction. No camera or image coordinates enter the shader.
2. B2 also changes the plain panels at these portals from #956b5c to #827167. The latter approximates the median inferred tint from the five plain-to-rail RGB ratios with the added light. Both plates informed this estimate. The floral texture is unchanged.
3. R3 shares full boards across the three runs. B1 and B2 added four possible submissions per side by splitting three painted meshes and one plain batch per side. The two originally identical upright meshes and the reversed mesh reduce to one per material. Turn the first run about local Y by reversing both width and depth. This preserves orientation, scale and winding. The two shortened ends retain their own geometry. Isolated street objects go from 578 to 586 and back to 578. This counts installed batches. Frustum culling, shadows and reflections can change submissions per frame. The new shader still costs arithmetic and material variants.

## Native results

Use the [registration windows](../bridge-survey/soffit/register.py) independently on the scan quadrilateral and the nearest projected board. At each panel compare the rail, plain field, artwork, curl, pale turn and ground medians. Mean absolute errors below give equal weight to each window. Y uses .299 R + .587 G + .114 B on the 0–255 image. RGB uses channel medians. The last column compares plain colour divided by the adjacent rail per channel.

| Exposure | Trial | Y | RGB | Plain / rail |
| --- | --- | ---: | ---: | ---: |
| DELZA, three boards | Original | 18.63 | 18.75 | .125 |
| | B1 | 8.77 | 11.57 | .116 |
| | B2 and R3 | 8.99 | 10.46 | .065 |
| Lina, two boards | Original | 13.60 | 15.88 | .155 |
| | B1 | 15.07 | 17.03 | .151 |
| | B2 and R3 | 14.81 | 16.19 | .067 |

R3 is a visible improvement for DELZA, especially the upper-left rail and field, now 72 and 72 against 75 and 73. The lowest field is still too dark at 73 against 93. Lina’s plain-to-rail colour improves while absolute luma error worsens by 1.21. Its pale turns reach 113 against 79 and 76, already too bright at 111 before the change. Minimum lamp contrast across both views remains 51 levels. Orientation correlations are .845, .820, .778, .555 and .390. In the upward walk the plain fields lose their strong brick red and the pale turn is clearer. The doorway close-up sees little change.

The estimate misses local shadows, occlusion by the opposite gallery, paving beyond this rectangle and positional variation under the slope. The horizontal transfer is an extrapolation. Better future work would measure separate floor visibility over the full opening including the adjacent street. Avoid solving the remaining foot error by raising the entire return. The door and bowed display remain distinct problems. The model’s actual pull mirrored across the angled pane predicts a secondary diagonal roughly 10 px left of the metal in A45530. Across rows 1500–1557 the two observed peaks are about 15 px apart. This supports a reflection as a possibility. It does not warrant a painted stripe.

## Reproduction and controls

Run `node --test tests/soffit.test.mjs` and `npm run test:geometry`. The assembled gallery test casts four rays from each spring in each central portal. The full boards must share one batch, with texture V increasing uphill and U turned across the opposite slopes. Removing the half-turn fails the slope test. Reverting to separate full-board meshes fails the sharing test. Across 9,798 transformed vertices, the sorted world positions, normals and UVs agree to seven decimal places with the original. The B2 and R3 full images and four raw crops are pixel identical. Separate B2 and R3 walk JPEGs differ by .079 and .010 mean RGB levels in delzaUp and delzaWalk.

Build each trial separately. Run `COMPARE_IDS=A45530,A47154 COMPARE_DIR=out npm run compare -- --raw` with the native soffit crops x272 y95 width1300 height1007 and x1810 y50 width725 height856 at scale 1. For each plate subtract the crop origin from the projected board and sample using the chart spans and sides in register.py. The existing JPEG checks remain separate. Run `COMPARE_IDS=A45530,A47154 COMPARE_DIR=out npm run compare -- --details`, then `python research/bridge-survey/soffit/register.py out`. Review `node tests/snapshots.mjs delzaUp delzaWalk` and recheck the baked street reflections after integration.

## Occlusion cross-check

Cast from 1 cm above the actual pavement profile on a 20 cm grid toward each sun, testing both sides of opaque gallery casters. Trace a second segment to each of the nine receivers above. In the initial 4.8 × 11.8 m rectangle all 1,416 samples see direct sun in June. At Lina in October 1,143 see it. The others mostly meet the local jambs and returns. The nearest October ray already reaches y 15.9 m by the opposite shop row, above the 11.5 m roof. Weighted transfer is .185 at DELZA and .133 at Lina. Additional blockage cannot explain Lina’s 1.21 error increase. The light adds 1.47 and the plain pigment recovers .26.

Low walking sun puts most of the central DELZA paving in the opposite gallery’s shadow. Check a wider strip from 6.56 to 19.56 m off the street centreline, plus the half-road from .10 to 6.30 m weighted by its .556 reflectance ratio to the footway. Retain ±5.9 m along the opening, include lamp castings and compare a continuous 1.165 m opaque parapet to an open edge.

| Sun and receiver | Narrow patch | Wider footway and road | Shader |
| --- | ---: | ---: | ---: |
| June, DELZA | .185 | .385–.399 | .183 |
| October, Lina | .133 | .254 | .122 |
| Walk, DELZA | .054 | .165 | .179 |
| Walk, Lina | .185 | .368–.399 | .179 |

This bounds the parapet assumption only. The near match in the DELZA walk partly reflects cancellation. The approximation misses how much of the return comes from outside the arch. The development-only reversed longitudinal sun yields .104 at DELZA and .353–.384 at Lina while the shader still gives .179. Ordinary camera motion leaves solar direction unchanged. Avoid adding the whole wider integral to the existing diffuse fill, which already includes reflected light.
