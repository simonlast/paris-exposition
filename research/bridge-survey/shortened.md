# Shortened supports and terminal rib

Read pixel coordinates from the native top left. Stations count from the centre of the river on the oblique row, in pitches of 3.627 m. The local transverse dimension scales by 20.14 / 19.78 before applying the skew. The east face remains an inferred repeat.

## Shortened supports

The earlier web built full ornament only where the available depth exceeded 1.85 m. As the rib rose toward the crown the supporting details disappeared. The omissions are legible in [Rol 751](../../public/photos/full/751.jpg), and in [Dennis Jarvis, 2014](https://commons.wikimedia.org/wiki/File:France-000486B_-_Alexandre_III_Bridge_(14893917832).jpg) at the other end of the west face. These are two related subjects rather than independent fits of the same object.

| Station | Rol x,y | Jarvis x,y | Visible form |
| --- | --- | --- | --- |
| 7½ | 4187,3065 | 2354,2378 | Mask and shortened plinth |
| 6½ | 3983,3052 | 2554,2308 | Rounded projection below tied leaves |
| 5½ | 3800,3041 | 2785,2226 | Spray against a short roll |
| 4½ | 3650,3030 | 3080,2160 | Low spreading leaf with a small centre |
| 3½ | 3485,3022 | 3371,2022 | Short bracket under the moulding |
| 1½ | near 3220,2970 | x4100–4300 y1580–1740 | Low roll, depth uncertain |

The moulding and knee shorten against the real upper flange. The first trial exposed a broad, alternating triangular intrusion over the waves where the continuous backing cut through. Terminating that backing against the flange clears the relief in the full geometry and the reflection proxy. The next two trials turned the rolls under the brackets and separated the leaves. Depth of the rolls, contact plates and undercuts are estimates.

## Terminal

[Chabe01, 2017](https://commons.wikimedia.org/wiki/File:Pont_Alexandre_III_Paris_8.jpg), x4130–4580 y2600–2895, shows a volute and leaf spray followed by **six** projecting tips around an inset centre. [Rol 7492, 1909](https://gallica.bnf.fr/ark:/12148/btv1b6913013p), x1320–2070 y570–1040, resolves turned points and folded leaves. Its exact corner remains uncertain. Neither the number of fine flutes nor the colour in 1925 is securely measured. Twenty-four flutes approximate the visible rhythm. The northern termination is visible against the support at x2040–2110 in Rol 751 and x1380–1550 y3080–3290 in Jarvis.

The final small scroll gives way to the larger volute centred at station 52.837 m, elevation −5.953 m. The boss sits at 53.774 m, elevation −6.168 m. A curved iron continuation turns down to the foot at 54.97 m. The first trial exposed a light triangle from the old backing plate. Setting its outer edge behind the recessed field clears this patch. Six points with folded ends, a raised rim and radial fluting replace the plain bulge.

To repeat the image check use the W29 pose in [the return study](return/poses.json) at 5184 × 3456. For gold vertices on the southwest boss, retain radial distance 0.517–0.536 m from its centre in the elevation and station plane. Project through the full bridge transform before cropping. Match these six observed tip locations to their nearest projected peak.

| x | y |
| --- | --- |
| 4412 | 2719 |
| 4451 | 2753 |
| 4445 | 2802 |
| 4399 | 2820 |
| 4354 | 2794 |
| 4360 | 2734 |

The RMS image distance is 4.16 px and the worst is 7.36 px. These are fit marks. The lens was solved independently of the tips. A modern photograph cannot settle hidden connections, restoration changes, or finish.

## Physical regressions

Run `node --test tests/shortSupport.test.mjs tests/ribEnd.test.mjs` after integrating the geometry and updating its existing access bake. The tests exercise both ends. There are three underside probes per support, eleven flange probes per layer, and separate first-hit tests through the rolling brackets, knot, mask, points and valleys, leaf channels, rim and flutes. Four cross sections and a vertical ray at 54.87 m check the return. The detailed shoe overlaps its seat by about 92 mm there. The reflected web omits this fine shoe but retains the continuous plate. Checks are sectional and cannot establish that all hidden surfaces of each historical casting have been recovered.
