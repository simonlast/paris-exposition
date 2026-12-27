# Plot 55 · Reopen the view under Éditions Albert Lévy

## Decision

Keep the hall, cameras, moorings and western bridge portal fixed for the first trial. Extend the low promenade west, move the retaining edge inland and put walking collisions on the same section. Retain the lower bank as solid ground. The current combination of high ground, coping and repeated pillars hides the braces even though the hall by itself passes its reprojection checks.

## What the photographs establish

- In [Léon A73764X, 12 May](../../public/photos/full/A73764X.jpg), the clerestory spans approximately x2180–2488, y824–863. At x2110–2520, y902–1190, dark diagonals cross above a low fence. The [present hall](../../src/places/quays/quayHall.ts) already places five eave and window controls within 4.4 px on the 2560 × 1899 image.
- In [Léon A45420S, 10 June](../../public/photos/full/A45420S.jpg), x140–1530, y720–1410, the balcony stands on exposed posts. A lower promenade runs beside the barges. The retaining edge with trees and fencing recedes behind it. This confirms the ordering in depth. The photograph does not locate the exact top of the cut in metres.
- [Rol 751, 21 April](../../public/photos/full/751.jpg) provides a negative control. The hall stays outside the frame. Keep the four visible standards on the blue boat registered and preserve the surveyed southwest passage.

There is a second, smaller question about the bracing. In A73764X the clearest dark X crosses near (2356,1020). After a 1 px Gaussian on 8-bit luma, samples below 66 at x2340 occupy y1010–1014 and 1023–1027, merging around y1017–1022 at x2356. A separate horizontal band occupies y1037–1046. The present rear X projects to approximately (2371,1041). At the assumed west frame x −63.44, the observed crossing would lie near y −1.01, z 75.33, versus y −1.725, z 75.83 in the model. This is a candidate correspondence. A second frame behind the first could produce those lines. Recheck the visible diagonals after the cut before changing any timber endpoints.

## Survey frame and limits

Use the [IGN source, licence and four-cap transformation](axes/README.md) and [west sampling recipe](foreground.md#why-plot-55-is-obscured). The Lambert 93 window from (649400,6862765,24) to (649591,6862810,42) contained 90,952 returns. No record triggered the synthetic, withheld, virtual class 66 or invalid return filter. The following are modern surface heights relative to 35.02 m IGN69. They include objects above the paving.

Follow the existing landscape rotation. Let `a = (x − 0.1(z − 56)) / √1.01` run along the bank, `s = z + 0.1x` increase inland, and `d = (s − 56) / √1.01` measure true inland distance from the bank origin. The ironwork station uses a different skew. For a point specified by a and s, use `x = a / √1.01 + 0.1(s − 56) / 1.01`, then `z = s − 0.1x`.

| a (m) | Median y at s 56 |  s 62 |  s 68 |  s 72 | Returns at s 56 |
| ----: | ---------------: | ----: | ----: | ----: | --------------: |
|  −130 |            −6.06 | −6.21 | −6.06 | −4.16 |              55 |
|  −115 |            −6.04 | −6.22 | −6.04 | −4.73 |              58 |
|  −110 |            −6.04 | −6.25 | −6.04 | −4.95 |              61 |
|  −105 |            −6.04 | −6.25 | −6.04 | −5.18 |              48 |
|  −100 |            −6.04 | −6.25 | −6.06 | −5.40 |              56 |
|   −95 |            −6.04 | −6.30 | −6.07 | −5.60 |              60 |
|   −85 |            −6.03 | −6.30 | −6.06 | −5.91 |              55 |
|   −65 |            −6.03 | −6.32 | −5.96 | −5.88 |              52 |

Each cell uses |Δa| < 1.5 m and |Δs| < 0.5 m. All 32 cells have at least 45 returns and three strip IDs. The median at s 72 changes gradually by about 1.75 m over 45 m, consistent with a modern slope behind the flatter band. The percentile break near a −110 in the [earlier study](foreground.md#why-plot-55-is-obscured) is partly the threshold at y −4.9 crossing this slope. Do not construct a step at that break.

At a −140 the median y at s 56 is −6.07. At a −145 the s 56 bin is sparse and s 58 reaches water near −8.0. This limits extrapolation westward. Treat the modern edge, low floating objects and access ramp as uncertain for 1925. The observations rule out the present high wall through the sightlines more strongly than they establish the original slope.

## First bounded trial

1. Define a single shared west bank section from a −140 to −65, continuing into the existing low apron to the east. Build a continuous solid floor from d 0 to d 21.4. Keep the adjacent mooring edge at d −3.1 and its fittings untouched. A low surface near y −6.04, with a shallow dip near s 62 and a smooth join to the existing slabs, is supported. Test a separate inland strip from s 69 to s 77.5 with the broad longitudinal trend at s 72. Round the joins to the lower floor. Exact historic ramp geometry is unresolved.
2. Keep the upper walk at y 0 behind d 21.4, matching the adjacent upper slab at s 77.51. For orientation, (a,s) = (−130,69) maps to (x,z) = (−128.07,81.81). The back of the cut at (−95,77.5) maps to (−92.40,86.74), and (−65,77.5) to (−62.55,83.75). Treat the western closure as provisional. Inspect a narrow transition west of −140 before extending it towards the Pont des Invalides.
3. Replace both of the old cuts in [landscape.ts](../../src/ground/landscape.ts). The high slab currently ends at a −92. The following 27 m section still reaches the high surface at d 11. Also relocate the high edge wall, top rail, square posts, repeated horizontal strips and upright stones that occupy the newly opened space. The separate group centred at (−133,69.3) has its own local origin, approximately a −133.66. Transform its boxes before comparing coordinates. Preserve the coping, short landing at the portal, trestle boarding and low mooring fittings.
4. Leave the structure of plot 55 unchanged through the first comparison. If the two crossings are then visible, test the candidate X against the near and rear posts, including diagonals behind the west frame. Preserve the balcony, eaves and lettering.

## Collision and navigation

The [walk mask](../../src/world/model.ts) excludes s below 67.4 between a −92.3 and −65.3, then below 77.98 east of that. Farther west the general flood limit is 58. Extending the cut with that mask would let a walker cross empty space at y 0. Use one section definition for the mesh and the upper-walk exclusion. For a straight inner edge at d 21.4, retain the east-side threshold s 77.98, about 0.47 m of clearance. Extend the same margin around the western end and sample the full transition. Preserve the opposite bank and the crossing exemption at Invalides. The existing low-flight allowance by the west portal stops at x −50. No new lower walking or flying route is needed for this fix.

The two western boat links currently open at (−82,76.2) and (−118,70.8), or s 68 and 59. Both would be unsupported. For the straight trial test (−82,86.5) and (−118,90.1), at s 78.3. Check actual support and the line of sight over the new rim, then aim at each deck. The blue boat already uses s 78.3. Also check the generated approach to plot 55 and the old west bookmark (−50.5382,85.5521). Keep the seeded tree sequence stable when moving the row at s 62. Its current creation depends on walkability and consumes both the height and crown samples.

## CPU ray plan

Use the camera setup in [quayBoat.test.mjs](../../tests/quayBoat.test.mjs) with full roll and shift. The current checks raycast the hall in isolation. Add an assembled test that uses the same section builder as the world, including both shallow and high geometry, all repeated trim, plot 55, all three boats, the sign, landing and retained structures. Flush the actual instances with a non-null ground material and update world matrices. The isolated hall test passes null because it has no ground boxes. Three needs a material to decide which side of each slab a ray can hit. Separate the hall instances from the occluders by identity. Ignore the mirror and shadow duplicates. No browser or lighting pass is needed for this test.

**Positive controls.** For each z₀ in 69.68 and 73.78 and direction k in −1 and +1, sample the brace axis at t = 0.2, 0.5 and 0.8.

    x = −63.44 + 0.1 k
    y = −2.94 + 2.43 t
    z = z₀ + 2.05 + 2.05 k (2 t − 1)

Cast from Léon's eye (−225,1.72,38.436247) to each point. Save the first distance with only the hall, then cast against all opaque geometry up to that distance. Accept the nearer brace at a crossing. Compare the first hit with the hall-only distance to within 1 cm. A CPU check of the actual hall and three barges found 12 hall hits, 0.10–0.30 m in front of the points, and no nearer boat hits. This is a reference for the future assembled test.

|    z₀ |   k | a at s 56 for t 0.2 / 0.5 / 0.8 | y range at that plane |
| ----: | --: | ------------------------------- | --------------------- |
| 69.68 |  −1 | −97.82 / −94.63 / −91.27        | −1.58 to −0.54        |
| 69.68 |  +1 | −91.16 / −94.52 / −97.71        | −1.75 to −0.43        |
| 73.78 |  −1 | −107.43 / −104.70 / −101.84     | −1.33 to −0.36        |
| 73.78 |  +1 | −101.74 / −104.59 / −107.32     | −1.48 to −0.27        |

Rebuilding the current high slab through the geometry kit confirmed ten occlusions in twelve rays. Only (69.68, −1, 0.8) and (69.68, +1, 0.2) clear that slab. Require the failing baseline, record the blocking instance and depth on every miss, then seek all twelve clear in the bounded trial. Confirm the observed opening in the actual photograph before interpreting exposure of either crossing as historical agreement.

**Negative and continuity controls.** Keep the two board and seam probes, the 26 px clerestory limit, the Rol frustum exclusion, boat gaps and waterline checks. Cast downward every 0.25 m along both edges and at every change in cross-section, also 1 cm either side of a join. Require solid ground over water at s ≥57 through the cut, consistent with [riverCamera.ts](../../src/renderer/riverCamera.ts). Check the top surface and positive normal at every walkable point near the edge. Exercise diagonal and parallel movement on both sides of each new corner. Test each boat link and all protected legacy camera poses. Compare A73764X and A45420S again after this test passes.

## Ranked risks

1. **Unsupported walking or an exposed water seam.** Couple the collision mask, approach links and physical ground in the same change. A visually clear brace does not establish safe navigation.
2. **A second hidden wall.** The linked slab, fascia, rails and repeated fittings occupy different groups. Preserve the first-hit diagnostics and test geometry from the complete assembly.
3. **Overfitting the present-day slope or the wrong X.** Record the low strip and aperture separately from reconstructed inland grades. Hold the camera and hall fixed while testing the first cut.
4. **Unrelated changes to trees, shadows and frame cost.** Maintain the planted sequence, rerun the daylight bake after the section is frozen and compare the deck, Rol, Invalides and shop performance routes.

## Assembled tests and setback trials

Run `node tools/geometry.mjs` for the assembled CPU check in [abutmentSightlines.mjs](../../tests/abutmentSightlines.mjs) and `node --test tests/quayBoat.test.mjs` for the existing standalone camera and boat controls. The first check builds the complete district, then builds a separate instance of the hall alone. It compares the actual first instance matrix and a 1 cm distance tolerance along each of the twelve rays above. A failed ray reports its starting bay, diagonal sign, interpolation parameter, blocking object and instance IDs, world coordinates and distance in front of the expected hit. IDs are local to the process.

The previous slab-only test found ten blocked rays. Including the full assembly brought that to **twelve of twelve**. In the diagnostic run one box instance blocked ten at x −107.87 to −91.82 and a separate instance blocked the remaining two near x −99.4. The hits were 28.85–45.59 m in front of the hall. In the first setback trial every ray reached the same brace as in the standalone control, but the exact western joint at a −140 was open along d 0.25–21.25. Samples 1 cm to either side passed. The second trial put a 2 cm overlap on the buried slab and replaced the level top with a shallow dip and inland grade. At a −65 and d 16–20, the new surface near −5.88 m met the older apron at −5.985 m. Horizontal rays passed through the gap under the edge at y −5.933 m. The third trial added a downward return.

The third trial passed the twelve sightlines, 3,282 vertical samples, six horizontal seam rays, 24 modern grade checks within 9 cm and 360 walking steps including diagonal contact. The tests extract the terrain instances separately from the deck and fittings. They check support at the three boat approaches, the generated plot 55 approach, the old west bookmark and the planted rows. An independent matrix comparison found seven trees moved inland and their dimensions and orientations unchanged. The photographs support an open view and a lower promenade. The specific closure at a −140, graded surface, tree positions and the correspondence of the rear diagonal remain provisional.

## Plot 55 · second trial with the frame visible

[Auguste Léon, A73764X](../../public/photos/full/A73764X.jpg), 12 May 1925, shows a dark X between x2285–2435, y987–1052. The brace intersection and the horizontal member below it are distinct. To repeat the line fit, blur the 8-bit luma with a Gaussian of sigma 1 px. At each x in 2290–2317, 2338–2349, 2362–2371 and 2388–2420, look for the darkest pixel within six rows of the integer part of y = 1020 ± 0.36(x − 2356). Ignore minima at the window edge, above 76, or with less than eight levels of contrast. Fit y against x with a soft L1 loss at 1 px scale. The windows skip two foreground uprights and the crossing. The prior slope limits the search, so this is a fit diagnostic.

| Trace | Accepted columns | Fitted y | Median absolute vertical residual |
| --- | ---: | --- | ---: |
| Falling right | 71 | 1018.36 + 0.429(x − 2356) | 0.50 px |
| Rising right | 76 | 1020.41 − 0.359(x − 2356) | 0.76 px |

The lines intersect at (2358.6,1019.5). Raising both 4.10 m diagonals together would bury their heads in the deck and leave the slope too steep. With posts at z 69.68, 72.98 and 77.74 m, diagonals spanning y −1.94 to −0.13 m and the lower tie centred at −1.795 m, six projected rear samples miss the two measured lines by **1.60 px perpendicular RMS**, previously 21.18 px. The measured clerestory and eaves stay within 4.4 px. The existing front post remains below the front corner. Extending the rear pitch to both bays instead pushed that post 1.46 m underneath the exposed balcony without improving the rear fit.

For the revised [assembled sightlines](../../tests/abutmentSightlines.mjs), use (z₀, half span) = (69.68, 1.65) and (72.98, 2.38). Shoot each diagonal k = ±1 at t = 0.2, 0.5 and 0.8 toward (−63.44 + 0.1k, −1.94 + 1.81t, z₀ + half span × (1 + k(2t − 1))). With the original deep fascia, four upper probes hit that fascia. A shallower 0.17 m member keeps the deck supported and all 12 probes on the braces. The nearer diagonal can hide its partner at the crossing. [The hall regression](../../tests/quayBoat.test.mjs) checks both diagonal directions and the projected rear lines directly from the actual instance transforms.

[Léon, A45420S](../../public/photos/full/A45420S.jpg), 10 June, x140–665 y720–1390, shows posts and an open balcony. It does not resolve the hidden front trestle span. The crossed frame might be behind the west posts. Its transverse position, opposite side and exact joints remain uncertain. The June sign and projected post locations still disagree with a common camera fit to the boats. Keep the lettering and balcony fixed until that is resolved.


## Plot 55, upper lights and cornice

In [May, A73764X](../../public/photos/full/A73764X.jpg), sample greyscale in image coordinates from the upper-left of the 2560 × 1899 scan. The dark gaps between the short projecting members under the eaves are periodic. Average y802–807 within x2190–2471. Subtract the mean and take the magnitude spectrum along x. The strongest peak over 12–39 periods is 24 cycles in 282 px, or 11.75 px per repeat. The fitted west side projects at roughly 30 px/m. A pitch of 39 cm gives 27 short ends including the outer pair over this elevation. [June, A45420S](../../public/photos/full/A45420S.jpg) also shows this upper row on the sign face, obliquely in x140–585 y445–525. A much closer-spaced small row above the lettering is a different detail. The thin stepped outline comes from both views. The exact joist sections, paint, and repeats at the back are estimates.

The May lights at x2190–2471 y825–860 have greyscale percentiles 47 / 71 / 111 at p10, median and p90. The panel below at y865–951 has 153 / 171 / 183. This is a contrast and rhythm check, not a photometric calibration. The dark frames are interrupted by patches of light and a second pattern of verticals, particularly near the far right. The previous opaque box produced 66 / 68 / 80 for the lights in the registered paired detail. Do not raise exposure globally to widen the tonal span. The lower horizontal change near y956 projects at about +1.10 m. A shallow joint above a darker base follows it. Whether the construction was boarding, painted sheets or another facing is uncertain.

Shoot every other native pixel across x2190–2472 y827–859 from the registered camera against the hall only. Of 2,414 rays, 320 hit the near frame first, 1,080 hit an internal surface behind one pane and 1,014 pass both sides unobstructed. The view through both sides ends at x2396. Light patches near x2450 cannot be explained by transmission across the two side walls. A reflection or an opening around the rear corner could account for them. The model keeps the unobserved rear face closed. All 8,236 rays at the same stride in y865–953 and y958–982 encounter the solid elevation. The opposite band, glass tint, transmittance and absence of interior displays are working assumptions.

The June doorway at x296–424 y630–790 has a dark inner return and pale narrow verticals in the lower half. The narrower openings at x150–210 and x490–540 start lower under their lintels. Keep these as plain recesses until other photographs resolve the fittings. The sign wording, balcony, front posts, brace controls and deck remain fixed. The small blocked areas beneath the balcony in June are not sufficient evidence to reconstruct additional capitals, lamps or lower doors.
### Plot 55 high glazing

In [Léon A73764X](../../public/photos/full/A73764X.jpg), two horizontal lines are clearest near the right end. Take the mean over x2455…2471 in the native scan. Greyscale drops to 97 and 106 at y843 and 847, with 120 at y845. The two bands agree roughly with glazing at two depths. The model places the near and far horizontal bars near y845 and 851. The opposite long wall ends near x2401 in this lens, so it cannot account for the rightmost light.

For the verticals, take each column's mean luminance over y850…859, using the greyscale conversion of Pillow. Smooth across x with a Gaussian of σ1.15 px. Look in x2405…2471 for local minima at least 8 px apart with prominence ≥5. Strong dips occur at x2412, 2427, 2447 and 2461. There is also a shallow dip at 2435. The spacings of 15, 20 and 14 px are compatible with a finer division of the 33.7 px bays. The two projected principal posts here are at x2416.2 and 2449.9. Their mean displacement of −3.55 px puts the predicted midpoints at 2429.45 and 2463.15, within 2.5 px of the narrower dips. This estimates agreement locally. No wall or camera was moved.

The upper row at y833…842 has additional or displaced dips at 2419 and 2436. Across the whole wall the signals at 17, 19 and 21 px compete. An extra narrow upright in each bay is a plausible interpretation with low confidence in its repetition and exact thickness. Adding the narrow divisions makes less visible difference than the dark backing. In x2404…2451 and x2456…2472, y834…859, the plate brightens from mean grey 81 to 129. The combination with dark rear infill falls from 55 to 54. A lighter closed rear gives about 71 and 73. Prefer the lighter return. Reflections, the missing background and transmitted light remain hard to separate, and a rear opening pattern cannot be reconstructed from this view.
