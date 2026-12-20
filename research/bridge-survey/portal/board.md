# L8 sign width and angle, independent review

Use the original scans at [Rol 751](../../../public/photos/full/751.jpg) x7920–8180 y3940–4850, and [Léon A73764X](../../../public/photos/full/A73764X.jpg) x1935–2006 y998–1120. These are the observations used in [the fit](../../../research/bridge-survey/foreground.md). Neither is a held-out validation. A45420S confirms a later furnished quay but does not establish another measurement of these timbers.

## What reads narrow

In the L8 751-passage side-by-side use zero-based image rows 770–891. For each row y sample x = 669 + i + round(0.04 × (y − 770)) for i from 0 to 83 and repeat 912 px to the right. Take the median grayscale at each i. On the photograph the left edge is near i=21 and the trough between sign and shaft is near 56–57, a span of 35–36 px. The reconstructed front face is near i=18 to 51 with a 6 px end face extending to i=57. That makes the modeled front face alone slightly narrower than the distance to the trough, and the full timber slightly broader. The photographed trough is a diffuse shadow with no sharp edge. The shaft and board together are almost exactly the same overall width, 61 vs 64 px to the right edge near i=82.

The photographic front face, junction and shaft show grayscale values near 201, 143 and 225. The reconstruction shows 177, 225 and 170. The bright ends in the render read as part of the shaft and stop the gray front face short. The direction of light and the historical print response are uncontrolled. Do not force paint colours from grayscale. In A73764X-moorings rows 423–455, x348–385 plus the same 912 px displacement, the observed panel is about 20 px wide and the simulation 19 px. The edges are soft enough to make this a weak discrepancy.

## Sensitivity

Project the four points (−0.116, y, ±w/2) for y = −2.094 and −3.774 with the actual negative Y rotation and current shaft centre. Check distances to the four pairs from tests/quayBoat.test.mjs. These use the timber centres in depth and ideal rectangular corners, so may differ from averaged beveled vertices by fractions of a pixel. Widths in the following table are upper and lower X spans in the full scans. Errors are Euclidean per-corner RMS on the same scans. Shaft, height and camera are kept fixed.

| width m | turn rad | Rol top/bottom px | Léon top px | Rol RMS | Léon RMS |
| --- | --- | --- | --- | --- | --- |
| observed | | 74 / 71 | 21 | | |
| 0.92 | 0.67 | 73.2 / 74.3 | 19.7 | 8.90 | 0.98 |
| 0.92 | 0.65 | 81.3 / 82.4 | 19.9 | 10.06 | 0.92 |
| 0.96 | 0.67 | 76.4 / 77.5 | 20.6 | 10.06 | 0.77 |
| 1.00 | 0.67 | 79.5 / 80.8 | 21.4 | 11.56 | 0.77 |

Keep 0.92 m and 0.67 rad. Reducing the turn 0.02 rad changes the apparent Rol width by 8 px. Broadening to 1.00 m pushes the worst Rol miss to 16.45 px, beyond 14 px. At 0.96 m, the improvement in Léon is just 0.21 px RMS, well below its edge uncertainty. The Rol lower corners are obscured and the lower edge slope remains uncertain. In a future light study examine end-face incidence and the shadow cast onto the shaft. No new geometry is supported.

## M21 · Testing the end profile

The apparent width also depends on timber thickness. Use the negative local X face with the back at −0.099 m, keeping 3 mm engagement in a pole of radius 0.102 m. Intersect the projected riverward leading edge with y4434 in the native 751 scan. At the same 0.92 m width and 0.67 rad turn, a square 34 mm section starts near x7983 and an 18 mm one near x7990. The photograph changes from dark to light near x7990. The bright end narrows from about 15 to 8 px before rounding. The change in thickness is an estimate from a blurred edge. A smaller bevel also required scaling the occlusion ramp to stop the shadowed joint from dimming the full face.

The thin trial does not resolve the shadow on the shaft. In the fitted local frame, the April light direction is approximately (−0.322, 0.567, 0.758). Rays from the pole towards this sun still hit timber until x8110 at y4434. Rol shows a light shaft from roughly x8075. Pole and screen alignment, time and photographic response remain uncertain. No lettering or external fasteners can be resolved. The [contact checks](../../../tests/quayBoat.test.mjs) trace each board from both sides through the shared axis.
