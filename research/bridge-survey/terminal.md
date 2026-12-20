# The western end of the ironwork

The final bay and narrow return appear together only in the modern viewpoint rendered by the study. [Rol 751](../../public/photos/full/751.jpg) resolves the penultimate opening. [Léon A73764X](../../public/photos/full/A73764X.jpg) resolves the secondary uprights against the dark bays but compresses the return into roughly ten pixels. The [earlier survey](portal/stripes.md) established the shelf beneath the shoe. The scans do not establish additional joints, decoration, or a transverse X over the blank end wall. The short stepped fascia continues to the terminal post at station 55.8, screening the exposed deck edge. Its thickness follows the preceding moulding.

## The lower elbow

The heavy tube at x6410–6670 y3910–4090 in Rol is separate from the much thinner upright at the west passage. The bend and two couplings are visible. The working estimate of 28 cm outside diameter comes from a 60–65 px section at the inferred depth. The low point is just inboard of the outer arch. Its bend control is at transverse −19.24 m, Y −4.725 m and station 49.66 m in the [survey frame](axes/README.md). End the runs inside the two adjacent pilasters at 13½ and 14½ pitches. These hidden connections, the fit to a weak diagonal glint at x1573–1600 in Léon and the exact depth are interpretations. There is no evidence for copying the elbow across the bridge or connecting it to the separate upright. The thin diagonal in the next bay near x1659–1688 remains unresolved.

## Secondary post positions

Use the registered lenses and native pixels. The values below are approximate column centres where the narrow shafts disappear behind the rib. For Léon, average the intensity of vertical strips above the junction, near rows 1013–1047, 1013–1059 and 1015–1074 respectively. Foreground iron and grain obscure the exact centres. Project the nominal centre of each foot at the top of the outer rib. At fixed transverse −19.55 × 20.14 / 19.78 metres, the last three secondary posts move 0.225, 0.225 and 0.450 m towards the shore. Other ends use the same pattern by symmetry. The surveyed lamp axes and main supports stay fixed.

| Rol target x, y | Léon x | Initial Rol x | Revised Rol x | Initial Léon x | Revised Léon x |
| --------------- | ------ | ------------- | ------------- | -------------- | -------------- |
| 5703, 3667      | 1430   | 5623          | 5648          | 1425           | 1431           |
| 6140, 3895      | 1514   | 6054          | 6083          | 1511           | 1516           |
| 6695, 4160      | 1606   | 6561          | 6631          | 1596           | 1607           |

The horizontal RMS falls from 103 to 59 px in Rol and from 6.7 to 1.4 px in Léon. Both were used for fitting. Free triangulation puts the shafts near transverse −19.54 m, about 15 cm inboard of the current flange, leaving the feet unsupported. Keeping support costs 55–64 px of horizontal error in Rol. In particular the last post still crosses the rising tube too early. Neither the fit nor the regression tests imply exact registration.

## Contacts and reproduction

At 1440 × 900, X −17.4, Z 60, eye 1.72 m, yaw −65°, pitch 0°, vertical field 55°, the dark triangle at pixel 623,833 was the top of the skew return at Y 0.190 protruding through pavement at 0.177. Lowering the buried course to 0.155 and extending the standing panel to 0.115 restores contact. The small dark rectangle beyond the plinth at 589,495 is the top of the separate upright, seen from behind.

Run `node --test tests/{abutmentIron,bridgeIron,candelabrum,ironRelief,quay}.test.mjs`. The new checks intersect the actual tubes through both cameras, verify foreground occlusion, check the fascia in the main and reflected batches, test five former penetrations and probe the skew return at 85 positions. Compared with the prior model the paired cornice extensions add 200 main and 32 reflection triangles in existing batches. The two elbows together use 592 triangles, up from 532, in one draw.
