# Five shop awnings

Read the original scans at 2560 × 1900. In [A47154](../../public/photos/full/A47154.jpg), the nearer white canopy curves down sharply at the wall before easing out to the leading bar. Its left and right arms show through the open side. The distant shade fills the opening by the last pier. Its near end is an opaque triangle with a separate short, almost straight hanging edge across the front. No trace securely establishes scallops. The fine descending line at the corner is ambiguous.

In [A45530](../../public/photos/full/A45530.jpg), the first canopy beyond the grilles has a taut, nearly straight edge. The second is warmer, narrower in projection and bows over a very flat arm. I read both starts as the narrow divisions between windows, with one large pier between them. The second station is less certain. Across the avenue, an awning beyond the GIMEL pier projects at a much steeper angle to the window than the old model suggests. The diagonal and marks on that canopy do not resolve enough letters for a trustworthy inscription.

## Checks

Take the visible near edge from the wall to the transverse bar. These are estimates on grainy material. The new positions are projections of physical mesh edges. The reference coordinates and M35 baseline are fixed. Positive v is down.

| Plate and order | Source root | Source bar | Source vector | M35 vector | New vector | New root error |
| --- | --- | --- | --- | --- | --- | --- |
| A47154 near | 891,1106 | 746,1238 | −145,132 | −174,92 | −147,118 | +50,+28 |
| A47154 far | 508,1182 | 391,1302 | −117,120 | −135,70 | −116,84 | +89,+32 |
| A45530 rail near | 2060,1335 | 2173,1449 | 113,114 | 183,91 | 111,104 | −68,+10 |
| A45530 rail far | 2167,1385 | 2275,1462 | 108,77 | 134,67 | 112,80 | −96,+2 |
| A45530 opposite | 521,1361 | 569,1439 | 48,78 | 106,70 | 50,79 | −153,−11 |

The RMS of the five vector errors using rounded endpoints falls from 54.6 to 18.1 px. This measures local shape only. The fixed wall positions still miss the camera rays by up to 153 px and the far side panel in A47154 is 36 px too shallow in projection. Forcing it to the photographed angle on this wall would lower the valance into the walking path. Recheck the absolute roots when the gallery layout changes.

[The CPU checks](../../tests/awning.test.mjs) project the shapes in their local bays, trace the two arm axes to the pivot plates and transverse bar, check the side seams and require at least 1.90 m over the walking surface. They do not check the rest of the gallery for occlusion. At street height inspect the leading roll and hinges from x −4.5, z 20, yaw 215°, pitch 17°, and the screened bay from x −4.9, z 36, yaw 215°, pitch 7°. The concealed opposite end panel, precise arm sections, canvas folds, colors and rolled return are construction estimates. The largely empty displays and uniform room reflections remain conspicuous.
