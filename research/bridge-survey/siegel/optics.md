# Rear showcase on the Siegel frontage

The photographed second row of strokes can be produced by the back of the raised lettering itself. With the opening at x −8.50 m, the letter centres at −8.678 and the pane at −9.95, their virtual centres are at −11.222 m. This predicts a 0.793 scale at the fixed plate 32 lens. The physical rear pane sees both rows, including its own returns, the barrier and the sign. The merchandise is behind the near plane of that reflected camera. There is no second inscription in the mesh.

The first mirrored trial reproduced the shape but put the reflected baseline near y 305. After remeasuring the real capitals in both prints, the unchanged optical model brings it to y 295 ±1, observed 295. Plate coordinates (252,284), (270,285), (288,281) all cast through real letter surfaces. Their intersection points on the backs have x around −8.69 m. These illustrate the mechanism. The same strokes constrain the lens, so matching them is not an independent validation.

The pale arc below the letters remains unresolved. The nominal arc centre (260,318) hits masonry near (7.82,5.91,21.73) metres in world x,y,z. The opposing inscription near (292,439) hits the same pier at (7.84,3.66,21.14). A whole 5.75 m bay at that distance would project to roughly 303 px. The visible arc spans about 170 px with 20 px sag, possibly cropped at a pier. The modelled opposite wall is too high or misaligned to expose the corresponding sky here. A canopy and a different frontage remain possibilities. Do not brighten the wall or invent an opposite sign to force this match.

## Checks

Run `node --test tests/westShops.test.mjs`, `node tests/glassMotion.mjs` and, with the locally supplied original, the unchanged six-corner check in `plate32.mjs`. The CPU test recomputes intersections using each back-face vertex, independent of the mirror camera projection. At 1440 × 900, x −4.3, z 19.76, eye 1.72 m and yaw −90°, the region (596,197,230,67) encloses the reflected word. p99.9 second-difference errors in the green channel were 1.19 for ±0.01° yaw and 2.5 for ±0.5 mm lateral motion. Repeated poses were identical. At x −6 and −0.45 the same two checks stayed at or below 2.5 in the exploratory sweep.

A 288 × 480 target with a 4× multisampled colour and depth buffer and mipmapped 32-bit linear colour costs about 5.16 MB before alignment. A 192 × 320 alternative softened close strokes and reached 2.86 in the far yaw test. Additional positive mip bias softened them further. A 288 × 480 pane without added blur best retained the stroke ends. The plane-space projection permits reuse for any pure turn and requires a new view for translation or relighting. Sky motion holds between updates, as on the other windows.

The solid side strips extend 34.5 mm to 1.6815 m behind the front. At 50 mm in, rays from a visible rear corner cannot lie entirely outside the sides and inside their common height range. Reject only if all four rays must hit the same strip past the camera near plane. The two clearances are unequal because the pane centre is shifted 31 mm locally. A separate stress sweep found 192,975 blocked rays in 7,719 rejected poses out of 30,000, all hitting opaque side geometry past the near clip. In a targeted Chrome comparison 186/186 frames matched the ungated renderer, skipping 63 captures. At x −7.4, z 24, yaw −75° this removed roughly 704k submitted triangles.

Three untimed-build Chrome diagnostics per mode compared the same street with static glass and the mirrored pane. Each used 64 warm measured frames per pose with z increasing 11 mm per frame at 1440 × 900. These development measurements exclude load, five warm-up frames and graph changes between poses. They supplement the standard walks.

| Eye x, z and yaw | Extra median draws / triangles | Static whole GPU median range ms | Mirror whole GPU median range ms | Highest mirror p95 ms |
|---|---:|---:|---:|---:|
| −6.6, 19.8, −90° | 98 / 300,848 | 4.03–7.94 | 2.95–3.30 | 12.61 |
| 0, 19.8, −90° | 81 / 222,272 | 6.56–7.32 | 6.63–9.91 | 13.10 |
| −5, 11.5, −152° | 122 / 464,668 | 8.67–10.31 | 7.77–11.16 | 12.93 |

No extra capture on pure turns, the tested DELZA start or the occluded view above. The isolated query measured medians of 1.56–1.63 ms head-on and 1.15–1.55 ms grazing. The near isolated query was unstable at 3.81–6.77 ms, sometimes longer than the entire frame in other runs. Query scheduling and clock changes can distort stage attribution. Do not subtract medians to claim a speedup. Several transitions exceeded 16.7 ms with both materials. The provisional opposing row remains the biggest historical uncertainty.
