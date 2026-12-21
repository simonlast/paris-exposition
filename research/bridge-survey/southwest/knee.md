# Pégase, the bend of the raised foreleg

The foreleg on the left in [view 29](../../renommee.md) narrowed to a rod at the carpus. At row 255 of view 41 the old outline occupied x206–226 against approximately 209–252 in the photograph. The Blender shape key widens it to 210–254. The hoof, far leg, wing and mount stay fixed.

## Controls and limits

The photographs constrain the modern cast. The trumpeter and reins identify the group even in the [2007 photograph labelled Industry](https://commons.wikimedia.org/wiki/File:La_Renomm%C3%A9e_de_l%27Industrie,_Pont_Alexandre_III_April_1,_2007.jpg). Measured at 1,000 pixels on the long side, the mean absolute errors on the **fitted** edges were

| View | Scan direction | Samples | Original px | Edited px |
|---|---|---:|---:|---:|
| 36 | horizontal | 49 | 19.38 | 3.03 |
| 41 | horizontal | 63 | 9.70 | 1.97 |
| 08 | vertical | 41 | 4.96 | 1.70 |
| 03 | vertical | 46 | 4.79 | 1.31 |

Five sections shift and widen the limb about its centreline, tapering to zero displacement at local z 0.58 and 1.58 m. The fitted camera matrices in [knee.json](knee.json) map local homogeneous coordinates into image space. Each measurement gives the low or high edge (0 or 1), scan line and observed coordinate. Project the 168 affected faces in isolation to replay the check. Overlapping surfaces limit the inference, especially at the abrupt inner turn near the wing in [withheld view 48](https://commons.wikimedia.org/wiki/File:Renomm%C3%A9e_Guerre_Pont_Alexandre_III_Paris_6.jpg). Only seven of 259 survey returns have a nearest vertex here after editing. The survey cannot establish the precise bend.

## Reproduction

From the repository root with Blender 5.2.5 Python installed, run

```sh
py=.test/blender/env/bin/python
"$py" tools/blender/pegasus.py
"$py" tools/blender/knee.py
cmp .test/blender/knee.csv tools/blender/knee.csv
"$py" research/bridge-survey/southwest/knee_check.py
node tools/gilding.mjs
node --test tests/pylon.test.mjs
```

In `.test/blender/knee.blend` move the second shape key from 0 to 1. To transfer a revision, pass the edited blend path to `knee.py`. It checks the original vertex order, local turns, displacement and new intersections before writing a candidate CSV and mesh-local GLB under `.test/blender`. The compiler applies the approved CSV to an in-memory copy of the survey mesh before simplification. Only 72 positions and their normals change. This preserves the original face indices and all other shading normals.
