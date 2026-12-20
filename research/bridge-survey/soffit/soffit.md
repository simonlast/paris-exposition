# Central gallery soffits

The two close references are the full 2560 × 1900 plates A45530 over DELZA and A47154 over Lina Mouton. The third is A73764X across the river. Retain the registered cameras and 6.75 m half-opening, 5.112 m spring and 5.5 m transverse span. Measure the centre of each visible small light at a rib intersection. The lamps form three rows of four on the right bank of the opening in A45530 and only seven centres are legible on the opposite portal in A47154. Coordinates and poses are in the companion script.

| Trial | Half flat / height above deck, m | A45530 12 centres RMS, px | A47154 7 centres RMS, px | A73764X top flat, px |
| --- | --- | ---: | ---: | ---: |
| Earlier assembly | 2.12 / 8.24 | 67.3 | 96.2 | 97 |
| Close DELZA fit | 3.33 / 8.24 | 23.3 | 74.2 | 153 |
| Intermediate shared | 2.73 / 8.45 | 31.6 | 64.2 | 125 |
| Revised pitch and returns | 2.82 / 8.45 | 29.7 | 61.4 | 129 |

The revised slopes project their upper outer edges 53 px left of x294 at y102 in A45530 and 60 px right of x2271 at y43 in A47154. Previously the errors were 145 and 141 px. At the spring, residuals are −16 px at y926 and −2 px at y689. DELZA lamps remain 15–27 px left. The uppermost Lina light is 102 px right and 53 px high. In A73764X the level opening appears about 106 ± 6 px wide near y749, x375–481. The compromise worsens this check by about 14 px in absolute error relative to the earlier assembly. Its endpoints are uncertain in the small photograph. Do not treat a successful crown test as verification of that width. Rol 751 has occlusion near the crown and gives no reliable second width. Different opening slopes could be studied if further views establish them.

## Section

Rectifying the DELZA underside on the closer-fit plane at 200 px/m gives openings of roughly 175–179 px. Use 1.31 m transverse spacing and 0.418 m ribs, leaving 0.892 m clear. Measured from the spring along each incline the transverse joints lie at 0.35, 1.68 and 3.34 m. The lower image ends early where it meets the first crossbar. The light and narrow dark continuations on both sides of the bulbs support a recessed central strip with raised edges. The depth sequence in millimetres from the backing is 25 on the panel, 52 on the tie, 54 in the lamp channel, 73–75 on its edges and 67 across the shoulders. A 91 mm raised outer border meets the wall. Extending the lower ends 86 mm beyond the spring seats the projecting edges into the actual return. These depths and bevels estimate the visible section from the edge hierarchy. The plate alone cannot distinguish exact material, tooling or construction joints.

The impost thread follows approximately (700,1064), (1015,1047), (1520,1023) on A45530, with a deeper lower edge around y1088–1048. A 6 mm radius mineral edge catches light along the top arris. The subtler change near y974–1000 at x940 and x1030 breaks up and has only about three levels of intensity contrast at these samples. There is insufficient evidence for another continuous moulding or a metal inlay.

## Repeat

Run `python3 soffit.py` from this directory for signed horizontal and vertical residuals at the fixed poses. Run `npm run test:geometry` at the repository root for first-hit checks on the assembled gallery meshes, both section profiles, spring returns, impost edges and the 19 lamp projections. The script measures source fit, while the mesh checks also catch buried lights, missing steps and missing faces. Both use the same selected marks. The three-view discrepancy remains unresolved.
