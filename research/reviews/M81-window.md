# M81 · Daylight behind the upper stair glass

## What the exposures show

The east upper light contains a small, sharply bounded pale area behind the metal folds in [A47152S](../../public/photos/full/A47152S.jpg) and [A47153S](../../research/photographs/full/A47153S.jpg). The folds continue across the boundary. A sky reflection alone on the upright pane would also reach the darker glass nearby. In the second exposure, use the [M69](M69.md) right-hand registration, sampling 7 px left and 4 px down. The two bright cores span x1673–1740 y718–759 and x1671–1739 y717–758 in the first plate's coordinates. They overlap by .918 intersection over union. Both photographs share a viewpoint. This gives strong evidence for the extent of the light but weak evidence for its depth or cause.

[The plan and section reproduced by Napolitano, figs. 26–27](https://www.chartes.psl.eu/sites/default/files/public/media/document/2026-02/08-napolitano_cjm2020-23-02-2026.pdf#page=13) show the stairs adjoining a high room with upper glazing. Test a passage of daylight through the room to the opposite chamfer. The interior head, clear path and optical properties remain hypotheses. Neither the section nor the photographs resolve the obstructions along this ray.

## Placement and limits

Use the uppermost stair window on each side and mirror the local X coordinate. Trace the view through the existing short face of the drum, including both ends of its reveal, at clear heights 10.15–11.51 m. Keep the measured width. In the frontal photograph the outer jamb cuts off the leftmost part of the patch. Rays must pass under the stair roof at Z6.93, Y8.25. The top of the observed field additionally slopes down to the right. Projecting the two stretches free of lead onto the assumed near chamfer X+Z ≈ 7.752 m gives Y9.107–9.135 m. Use Y9.12 m, conditional on that assumed depth.

Before the foreground leading, overlap with the closed union of the bright cores is .337 for the inside opening, .323 for both faces, .533 including the roof and .556 including the inferred head. Moving that head ±4 cm gives .539 and .548. The main effect comes from the roof. The simulated patch still starts about 12 px late and extends 11 px too far right. No displacement is introduced to cancel this residual.

A sideways walk should also expose the broad rear light. It becomes visible through the same throat, with its two 45 × 69 mm muntins at ±.725 m. Treat the farther opposite chamfer and the central hanging fixture as unresolved. The simulated daylight replaces the backing contribution inside the sightline, leaving exterior reflection and foreground metal intact. It uses the scene sky, two sheet Fresnel losses, an estimated .68 forward component per sheet (.46 together) and an angular half-width of .006 radians for light scattered through both panes. Integrate the two edges of each bar separately. No photograph is sampled by the shader. The approximation leaves the solid shell in place and cannot show furniture, intervening structure, internal shadows or a reverse view.

## Luminance and motion

The [plate script](../pomone-passage.py) thresholds grey at 134 and 184 locally, smooths and closes the small interruptions from the leads, and samples the intersection of the two cores. Controls above and to the right distinguish a local change from a general exposure shift. These are image values, not linear radiometry. Rendered overlap uses a threshold of 1.4 times the right control.

| Image | Core | Above | Right | Core / right | Overlap |
| --- | ---: | ---: | ---: | ---: | ---: |
| A47152S | 161 | 84 | 90 | 1.789 | |
| A47153S | 217 | 124 | 137 | 1.584 | |
| M80 | 83 | 87 | 82 | 1.012 | 0 |
| Two exits, .64 forward | 175 | 87 | 82 | 2.134 | .556 |
| Two exits, .46 forward | 150 | 87 | 83 | 1.807 | .555 |
| Revised metal trial | 140 | 86 | 81 | 1.728 | .553 |

The last change mainly affects contrast against the metal. The outline scarcely moves. Across 21 walking views from world (8.614, 95.717) through (10.735, 93.596) to (12.613, 91.718) at eye 1.62 m, the rear light narrows, both exits briefly show with a dark interval, then the chamfer takes over. The [CPU guard](../../tests/pomoneGlazing.test.mjs) samples 384 points on the assembled glass every centimetre from local X5.84 to X18 at Z33. It checks positive and negative stations and limits the change in fraction of incident light per step to .06 per sample and .005 on average. This checks the analytic model using the compiled material hook and independently projected slopes. It excludes the foreground metal and pixel derivatives. Actual movement still needs visual inspection.

Run from the repository root. The Python tool invokes its [camera helper](../pomone-passage.mjs) and also works without a render for source measurements alone.

```sh
D=.test/passage
COMPARE_IDS=A47152S COMPARE_DIR="$D" node tools/compare.mjs --raw
.venv/bin/python research/pomone-passage.py "$D/A47152S-walls.png"
node --test tests/pomoneGlazing.test.mjs
```
