# D03 · DELZA incisions in the right and left jambs

## Evidence and limits

The [original A45530](../public/photos/full/A45530.jpg) records five broad openings in each of four alternating grooves. At 2560 × 1900 the two left-hand pairs open around y 1570, 1458, 1345, 1234 and 1125. On the right they open around y 1646, 1526, 1405, 1285 and 1164. The waves have narrow pale edges, distinct from the wider straight facets. Apparent widths vary with angle. The photograph alone cannot distinguish millimetres of depth or identify a different finish at these edges.

## Trial

Keep the 697 mm period, 37 mm lateral amplitude, continuous mineral surface, 140 mm channel width and adjacent straight facets. Soften just the two channels flanking each side of DELZA. The incisions are part of the same solid surface. There are no applied strips. No change to camera, sun, shader, topology, attribute layout or other shops. Recompute the DELZA indirect lighting from the changed geometry.

## Controls

Run `node --test tests/jamb.test.mjs` to probe both lips and the valley through the actual triangles from the front and check lip visibility from the registered eye. These checks retain the previous tolerances for twenty opening centres and twenty alternate closures and add a limit on the largest measured depth. The top of the left pair still drifts almost 15 px horizontally with respect to the plate. Local contrast is evaluated separately from registration.

For each groove centre a 15 × 14 native-pixel strip on each of its five open turns. Use the plate coordinates in the test for the photograph and the mean projected lip position of the corresponding turn for each render. Average vertically, then take the median of the five strips. Report the 5th, 50th and 95th percentiles across that profile in 8-bit display grey. The source was enlarged 2× for comparison with 2× cropped renders. These statistics diagnose the balance between the cut and the paired edges. They do not measure reflectance.

| A45530 open turns | Left inner | Left outer | Right inner | Right outer |
| --- | --- | --- | --- | --- |
| Léon | 94/120/175 | 87/106/147 | 108/123/182 | 104/113/181 |
| Previous | 61/108/140 | 64/105/134 | 62/106/137 | 53/105/138 |
| J4 | 88/115/144 | 85/114/136 | 85/112/144 | 83/112/144 |
| J5 | 97/125/152 | 93/119/139 | 86/114/149 | 84/120/150 |
| J6 | 94/130/163 | 87/122/154 | 90/116/158 | 85/122/160 |

J4 reduces the black trough but keeps the two steep walls. J5 softens the dark cut further at the cost of losing a distinct lip. **Prefer J6** for the two light lines with a visible central dip and a legible shallow cut at a grazing angle. Its 19 mm roll replaces the previous 32 mm roll. The groove runs 4.8 mm below a line joining the two edges at their midpoint, with a maximum drop of about 13.7 mm from the higher edge instead of 33.9 mm. The brighter line on the right remains dimmer and closer to its mate than in the photograph. The left median is slightly high. Preserve this uncertainty rather than painting a brighter line onto the surface.
