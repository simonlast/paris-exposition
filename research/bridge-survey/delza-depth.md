# A45530 depth and registration

[Auguste Léon, A45530](../../public/photos/full/A45530.jpg) shows the DELZA return, the nearest east windows, both gallery rows, the Grand Palais and the British lantern. All measures below use the native 2560 × 1900 scan. [North gallery](north-gallery.md) documents the initial walkable pose. The derivative changes one pinhole camera, leaving the two street widths, crowns, shop letters and the permanent roof fixed.

## Reproduction

From the repository root with the [IGN setup](grand-palais.md), run

```sh
.venv/bin/python research/bridge-survey/grand-palais.py --cache /tmp/grand-palais.npy
.venv/bin/python research/bridge-survey/delza-depth.py --cache /tmp/grand-palais.npy
node --test tests/{matches,westShops,eastShops,model,arcade,jamb,awning}.test.mjs
COMPARE_IDS=A45530 node tools/compare.mjs --details
```

The first command uses the original gallery pose. The second prints both, then repeats the nonlinear solve. Its Y is absolute, 2.56470313 m. Subtract the local walking surface to get the photographic eye height, 1.47723006 m. The free walking eye remains 1.72 m. The camera moved 0.107 m east and 0.590 m south from the initial fit. Vertical field of view narrowed from 38.525° to 37.435°.

## What enters the fit

- The initial [gallery study](north-gallery.py) supplies the return corners, glazing, crown marks and sixteen near model points. These last points limit the change in the projected DELZA scale. They are model priors.
- The measured GIMEL jambs and sill share the geometry of their opening. The opposite canopy observations use both ends, with the centre line of each roller as a proxy. A drop-dependent fabric thickness can change the projected hem by a few pixels. The four eastern top heights are approximated by a linear trend during fitting. The script also reports the actual deck-relative heights.
- Six approximate roof tangents come from the scan between x591 and x700. For each inward normal the solver compares its dot product at the marked point to the least dot product over the projected southern hull of the [modern IGN returns](grand-palais.md). This compares perpendicular distances along the sloping edge while allowing the visible surface point to change as the camera moves. Modern repairs and the partly hidden ends limit precision. The additional vertical-envelope diagnostic samples all valid returns within three pixels horizontally, a different residual.
- [Door controls](delza-door.csv) freeze projected correspondences from the initial model as X,Y,Z in metres and marked u,v in pixels from the 32-sample check in tests/matches.test.mjs. Pull and scallop points are nearest projected vertices at the initial pose. Door ornament centres are vertex means. The final test searches the actual geometry again. Local hinge penalties also protect the lips of the two jambs, east glazing, far cloth displacement and a point on the loop beside the right tassel. These close checks informed candidate selection and are not independent evidence. The zero-roll lip penalty duplicates the local jamb test frame. Other projections include roll. Weights reflect approximate mark reliability and working margins rather than calibrated error bars.

## Results and remaining conflict

RMS in pixels per measured coordinate, model minus photograph. The ship, ring and three spires were excluded from the loss. Their placement on the pavilion plan is itself approximate.

| Constraint | Initial | Revised |
|---|---:|---:|
| Near DELZA prior | 0.80 | 1.29 |
| Four return corners | 10.35 | 10.56 |
| Glazing | 2.73 | 2.44 |
| Eastern crowns, actual stations | 46.96 | 49.59 |
| Eastern awnings | 47.59 | 46.79 |
| Western crowns | 73.81 | 55.74 |
| GIMEL and shared jamb | 75.33 | 56.06 |
| Opposite canopy | 34.79 | 18.08 |
| IGN tangents | 64.24 | 30.24 |
| British ship and ring | 84.20 | 60.46 |
| British spires | 71.22 | 46.80 |

The six modern vertical-envelope residuals fall from +65, +93, +97, +88, +85, +84 to +31, +40, +44, +46, +49, +45 px. The 32-point door maximum increases from 3.35 to 3.66 px. The best unconstrained camera including the roof reduces its tangent error to about 12 px but misses the glazing by over 9 px. A horizontal principal-point adjustment and radial term alone did little to resolve that conflict. Jointly freeing the eastern wing station, pitch and height can move the GIMEL residual below 25 px but puts the far awning reach more than 20 px out. A single view does not justify that change.

The GIMEL jamb observations x194, 223 and 399 now project at 265, 294 and 471, preserving the relative spacing while retaining a clear offset. The British spires now miss horizontally by 5–21 px and vertically by 62–67 px. The eastern crown centres remain about 14, 29, 54 and 78 px left of their marks. The opposite signs of the near and far height errors deserve a separate gallery survey. Local shifts of the sign, palace or individual spires would break physical registration with their supports.
