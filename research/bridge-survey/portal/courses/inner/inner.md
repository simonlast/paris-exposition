# Four visible joints inside the southwest passage

Rol 751 native crop x7200–7600 y3450–4500. The clearest two pale vertical bands across the returns are at about (7429, 4334) and (7489, 4228). Two more lie partly in shade above. Count courses upward from zero, the first roll above the −4.816 m bed. In portal coordinates the exposed wall has x < 0. Depth d = −z is measured behind the front groove plane. The code's parameter run is d + q.z, which adds about 84 mm at the peak of a roll.

| Course | Nominal projection u, v near roll peak | d, median [quartiles] mm | Apparent width mm | Above surroundings /255 | Retained sections |
| --- | --- | --- | --- | --- | --- |
| 1 | 7429, 4335 | 527 [524, 533] | 41 | 35 | 16/16 |
| 2 | 7490, 4228 | 764 [759, 772] | 50 | 38 | 16/16 |
| 3 | 7452, 4145 | 514 [506, 547] | 40 | 26 | 11/16 |
| 4 | 7527, 4050 | 732 [720, 740] | 49 | 13 | 14/16 |

For the four joints use depths of 0.53, 0.76, 0.53, 0.735 m respectively. The two weaker courses agree with the stagger within several centimetres. Keep depth constant on the local z plane through each curved profile and let the joint close toward the beds. The nearest current procedural joint on odd courses is at 0.29 m, about 50 pixels short. On even courses it is at 0.61 m, about 32 pixels short. Its x/y gate also clips the upper bands. The bright edge near 1.3 m coincides with the end of the lit return, so avoid interpreting it as another mortar joint. Applying the alternating guess at courses 0, 5 and 6 yields 3, 0 and 1 accepted sections. These do not support further repetitions. Upper areas are substantially occluded.

Verify the camera matrix with `node research/bridge-survey/portal/courses/camera.mjs`, then use `.venv/bin/python research/bridge-survey/portal/courses/inner/read.py` for a search from 0 to 1.45 m or `.venv/bin/python research/bridge-survey/portal/courses/inner/controls.py` for the measurements above. Projection follows the same fourteen facets as the current mesh. Sixteen sections at t = 0.20 to 0.80 test the initial peaks in a ±44 mm search. Width at half local peak uses a sloping baseline from 45–65 mm either side. Discard peaks at the boundary, contrast below six levels, and widths outside 10–80 mm. Each native pixel represents roughly 4.5 mm in this direction. Registration bias and common surface shape errors are larger than statistical dispersion, especially in shadow. The observed 9–11 px width includes film blur and bevels. It cannot determine true mortar thickness or incision depth.

## Comparing a render

Run `.venv/bin/python research/bridge-survey/portal/courses/inner/score.py "$render/751-stone.png"`. Pass only unaltered 975 × 1020 PNGs from the camera’s native (6520,2960,1950,2040) crop. A crop or exposure error invalidates the comparison. For each mark take 16 sections, at fixed depth and t=0.2–0.8. Subtract the straight-line brightness trend between flanks 13–17 native pixels either side along the projected depth line. Take the median of those sections and average the central five pixels. This measures signed local contrast, so a dark mark or a missing joint cannot earn credit from an absolute difference. Repeat at all combinations of ±2 and 0 native pixels of registration error in both axes. Positive centroids are measured over ±9 native pixels where there is a resolved bright feature.

| k | Native C and jitter span | Stock C | J1 and corrected J2 C and jitter span | Centroid error, native px | Native / model width, px |
| --- | --- | --- | --- | --- | --- |
| 1 | +29.9 [26.2,30.6] | −0.4 | +10.9 [8.9,11.3] | −0.6 | 9 / 10 |
| 2 | +34.1 [28.2,35.7] | −0.1 | +10.9 [7.1,12.4] | 0.0 | 12 / 8 |
| 3 | +7.3 [3.3,11.9] | +0.8 | +9.3 [5.0,11.8] | +0.4 | 10 / 8 |
| 4 | +12.1 [10.2,12.1] | +0.1 | +5.0 [1.2,7.6] | +2.6 | 12 / 6 |

Keep the four measured joint planes. Their polarity survives the registration perturbations. K1 and K2 remain faint relative to the photograph. K4 is only three rendered pixels wide. Before increasing relief, examine whether the matrix and the narrow arris physically share one smooth normal across the recessed lip. A harder break at the lip would concentrate the edge response without brightening the entire return. Do not adjust the plane alignment or globally tint the tunnel to attain the film’s contrast. The first J2 shader capture had no usable portal geometry. The figures above use the repaired capture.
