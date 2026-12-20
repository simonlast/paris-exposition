# Northeast landing

Viewed through the deck from the southwest, a long bright line used to cross the outlet of the north passage. In the old scene the upper ground reached the water-line at u = 27 m. A lower landing appears between the bridge and plot 62 in the historical evidence. Establish the geometry before considering the brightness of the facing.

## Evidence

[Plumet, Bâtiments et jardins, plate 1](https://cdm17210.contentdm.oclc.org/digital/collection/steedman/id/145), 3129 × 2521 scan, south up. Apply [the plan conversion](../../tools/plan.py). In metres in the skewed north bank frame set u = (x − 0.1(z + 56)) / √1.01 and d = −(z + 0.1x + 56) / √1.01. Increasing u points east. Increasing d points inland. The quay edge runs from about (1106,1525) to (1044,1534), u ≈ 23–53 m. The diagonal inland boundary runs from about (1111,1545) to (1091,1572) and towards plot 62. The outline supports this open strip but cannot tell us the exact grade, stair section or quay edge. The [1900 deck plan](https://www.archives-nationales.culture.gouv.fr/archives-la-loupe/le-pont-alexandre-iii-raconte-par-les-archives) shows a curved return behind the pier, three short flights with level breaks and a wider lower turn. The [period view across the deck](../../public/photos/full/A47104S.jpg) shows little more than a pale strip and thin verticals beyond the opening.

[IGN extraction and coordinate conversion](axes/README.md). Run `python3 research/bridge-survey/sections.py` from the project root in the survey Python environment. The sample uses Lambert 93 bounds (649663,6862889,24) to (649708,6862942,42) and contains 41,111 modern returns, all passing the standard filter. These constrain permanent construction. Modern grades are approximate guides to the 1925 heights.

At |Δu| < 1 m, the first two rows are median heights in 1 m strips about the indicated inland distance. The last row gives the 99th percentile of d for lower-level samples −6.5 < y < −5.5 m. The latter is sensitive to moored objects, steps and the definition of lower level. Use three flight lines at each station.

| u (m) | 27 | 31 | 35 | 39 | 43 | 47 | 51 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| y near d = 4 | −6.04 | −5.98 | −6.05 | −6.08 | −6.08 | −6.07 | −6.07 |
| y near d = 10 | 4.39 | −5.97 | −5.98 | −5.96 | −5.97 | −5.95 | −5.93 |
| Inland extent | 9.27 | 14.98 | 17.72 | 17.93 | 17.05 | 18.26 | 21.09 |

The high returns near u = 27 include the pylon. Three sloping intervals appear at d ≈ 19.7, u ≈ 34.4–37.8, 39.1–42.7 and 44.2–47.6 m. Median heights on 20 cm cross-sections at u = 35.3, 38.5, 41.3, 43.5, 46.1, 49 m are approximately −0.53, −1.81, −3.03, −3.81, −4.83 and −5.59 m. The intervening landings and the lower grade thus constrain the three descents separately. The survey does not resolve each individual step. The model estimates 11, 12 and 11 rises and borrows coping proportions from the opposite flight. The curved parapet and the lower flare interpolate the drawings. The guard line prevents unsupported movement. The stair itself remains outside walking bounds.

## Northeast pylon bed

At 1440 × 900 the oblique diagnostic from (36,−3.2,−39), yaw and pitch 0°, vertical field 55°, shows a green and ochre strip below the northeast pylon at x390–422 y356–364. The reverse stair view from (48.6,−4,−79), yaw 253°, pitch 7°, shows a slice of a distant building through the joint. The high paving in the terrain model starts at d=12.65, behind the river edge of the pedestal. The gap is present before the gable or shadow work.

Use the northeast IGN crop, four-cap transform, u increasing east and d increasing inland. Keep vertical-face returns in −5.5 < y < −0.3. These sample ranges and percentiles describe the present-day faces. They are not millimetre measurements of historical fabric.

| Window (m) | Measured axis | Strip | Returns | p10 | Median | p90 |
|---|---|---|---:|---:|---:|---:|
| 25.4 < u < 28 and 8 < d < 13 | d | 41 | 14 | 9.339 | 9.388 | 9.435 |
| 27.5 < u < 29 and 9.75 < d < 12.55 | u | 39, 40 | 13 | 28.284 | 28.339 | 28.366 |

The 1900 plan shows a solid rectangular support at the head of the curved return. Use a plain stone bed from u=22.80 to 28.34 and d=9.39 to 15.05. The concealed bounds follow the existing pedestal. Set y from −6.11 to −0.02 so the support joins the lower deck and overlaps the first plinth course at −0.045. The edge bevel, backing, actual stone joints and disposition beneath the paving remain estimates. Keep the aperture, lamp, camera and stair fixed. This support adds one solid to the existing masonry mesh and no new material.

The old downward probe at u=28 d=11 launched from inside the hollow pedestal and incorrectly required lower paving there. Probe both exposed faces at y=−5.2, −2.7 and −0.08 instead. Preserve the adjacent low checks at u=28 d=8 and u=29 d=11 and the pier clearance ray along d=6. No adjustment to walking bounds.

## Limits

The retaining face at u = 52.8 is an assumed foundation for plot 62, which starts at 53.14 in the model. Stone courses, backing and the narrow coping that continues east remain interpretations. The low ledge extends 1.3 m waterward by the lamp to meet its existing foot and blends into the provisional eastern bank. The new return faces the afternoon sun where the old longitudinal wall lay in shade. A lighter wall there is physically plausible. Any long-range correction for direct sun must now respect the new interval, including reflected views.

[A45712S](../../public/photos/A45712S.jpg) and [A46150S](../../public/photos/full/A46150S.jpg) show closed gables with pale infill and dark timber edges at Japan. This only supports the type of closure. Both plot masses, roof pitch, orientation, glazing and materials remain studies. The image records do not provide a measured river-facing elevation.
