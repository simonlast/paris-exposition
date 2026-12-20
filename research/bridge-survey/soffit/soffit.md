# Central gallery soffits

The two close references are the full 2560 × 1900 plates A45530 over DELZA and A47154 over Lina Mouton. The third is A73764X across the river. Retain the registered cameras and 6.75 m half-opening, 5.112 m spring and 5.5 m transverse span. Measure the centre of each visible small light at a rib intersection. The lamps form three rows of four on the right bank of the opening in A45530 and only seven centres are legible on the opposite portal in A47154. Coordinates and poses are in the companion script.

| Trial | Half flat / height above deck, m | A45530 12 centres RMS, px | A47154 7 centres RMS, px | A73764X top flat, px |
| --- | --- | ---: | ---: | ---: |
| Earlier assembly | 2.12 / 8.24 | 67.3 | 96.2 | 97 |
| Close DELZA fit | 3.33 / 8.24 | 23.3 | 74.2 | 153 |
| Intermediate shared | 2.73 / 8.45 | 31.6 | 64.2 | 125 |
| Revised pitch and returns | 2.82 / 8.45 | 29.7 | 61.4 | 129 |
| Shared rise | 2.82 / 8.60 | 24.9 | 60.4 | 129 |

Changing only the central height raises the incline from 40.34° to 41.59°. Upper edge errors at (294,102) in A45530 and (2271,43) in A47154 fall from −53 and +60 px to −37 and +46 px. Spring errors remain −16 and −1 px. The highest Lina light is still 94 px right and 60 px high. Fitting only the two cameras' fields of view (±0.65°) and vertical shifts (±0.015) to minimise squared lamp error instead gave 19.9 and 40.0 px RMS but missed the DELZA drape and SIEGEL lettering by up to 29 and 9.7 px respectively. Their existing limits are 5 and 9 px.

The five panel centres were withheld from the lamp fit. Intersect each pair of projected diagonals from the full-plate corners in `check.py`. Compare those pixels with the centres of the downward faces of the actual first-hit meshes. RMS falls from 40.7 to 35.6 px over DELZA and from 72.2 to 69.7 px over Lina. The 38 and 73 px regression limits guard the larger DELZA gain and bound drift at Lina. The remaining offsets exceed uncertainty in picking the corners.

A73764X helps choose between heights. At x406–465 inclusive take the median grayscale on each row. The minimum is at pixel centre y751.5. Interpolating halfway back to the medians at rows 742–744 and 758–760 gives y748.3 and 753.9. Three upward rays at x = −13.99, −11.25 and −8.51 m on the western gallery axis measure the physical underside including applied trim. Their projected rows move from 753.7 / 755.2 / 758.2 to 750.3 / 751.8 / 754.9. These samples test the vertical position of a narrow band. Registration, blur and the source of its edges are uncertain. A height of 8.65 m also fits within 2.5 px, so this is a conservative estimate.

The visible flat appears only 106 ± 6 px wide at x375–481 in A73764X. Reducing half-width to 2.40 m predicts 110 px but pushes DELZA lamp RMS to 36.5 px. Expanding it to 3.04 m at 8.65 m height improves both close views at the cost of 139 px across the river. The central crown test measures a different contour. Rol 751 has occlusion near the crown and gives no reliable second width.

## Section

Rectifying the DELZA underside on the closer-fit plane at 200 px/m gives openings of roughly 175–179 px. Use 1.31 m transverse spacing and 0.418 m ribs, leaving 0.892 m clear. Measured from the spring along each incline the transverse joints lie at 0.35, 1.68 and 3.34 m. The lower image ends early where it meets the first crossbar. The light and narrow dark continuations on both sides of the bulbs support a recessed central strip with raised edges. The depth sequence in millimetres from the backing is 25 on the panel, 52 on the tie, 54 in the lamp channel, 73–75 on its edges and 67 across the shoulders. A 91 mm raised outer border meets the wall. Extending the lower ends 86 mm beyond the spring seats the projecting edges into the actual return. These depths and bevels estimate the visible section from the edge hierarchy. The plate alone cannot distinguish exact material, tooling or construction joints.

The impost thread follows approximately (700,1064), (1015,1047), (1520,1023) on A45530, with a deeper lower edge around y1088–1048. A 6 mm radius mineral edge catches light along the top arris. The subtler change near y974–1000 at x940 and x1030 breaks up and has only about three levels of intensity contrast at these samples. There is insufficient evidence for another continuous moulding or a metal inlay.

## Repeat

Run `python3 soffit.py` from this directory for signed horizontal and vertical residuals at the fixed poses. Run `npm run test:geometry` at the repository root for first-hit checks on the assembled gallery meshes, both section profiles, spring returns, impost edges and the 19 lamp projections. The script measures source fit, while the mesh checks also catch buried lights, missing steps and missing faces. Both use the same selected marks. The three-view discrepancy remains unresolved.
