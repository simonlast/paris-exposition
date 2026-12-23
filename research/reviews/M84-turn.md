# Pomone · marks around the June turn

Roger Dumas’s [A45587S](../../public/photos/full/A45587S.jpg) and [A45588S](../../research/photographs/full/A45588S.jpg) from 22 June 1925 record the same pattern around two corners. The [plaster study](M79-plaster.md) discusses the material evidence. These two exposures share a station. They help separate real detail from plate damage but cannot show relief, colour or sheen reliably.

## What repeats

On the projecting salon the descending string appears at x576–601, y1081–1192 and again at x480–498, y1263–1343. The first shows fourteen dark marks. The latter shows ten before the foot of the wall interrupts it. The tall turn x991–1010 and bright central wall x792–824 give two independent repetitions in opposite contrast. Their centres fall about 7.5 cm apart on the wall. The earlier drawing used eleven marks at 8.18 cm and made an intervening gap darker than its neighbours in several places.

The strongest short chain runs along x445–486, y1121–1122. It has five dark centres above a continuous joint. Central and far lit copies show pale accents in the same position, especially x775–787 near y950. The corresponding high ledge near x967–996, y957–961 is inconclusive. Keep the joint itself continuous. No consistent count emerged from the lower joint or the clipped edge by the salon opening.

In the existing repeat frame, right and down in centimetres, the long chain starts at (157,205) and steps (+2.55,+7.05). The short one starts at (115,94.5) and steps (+12.5,−0.85). The long marks look wider than tall. The axes and gaps are clearer than the boundaries, so the flattened round ends represent an approximation. Both positive and negative marks remain signed pigment on the original wall. The M79 attenuation above the return, June and October illumination, plaster, metalwork and window occlusion remain unchanged. In isolation, only B changes in the existing atlas, 8,338 texels and none in the October region at x192–607.

## Reproduction

Run the updated [salons comparison](../pomone-salons.py) on native, unscaled comparison crops. The checks use the projected limits and pitches, with an intermediate screen approximation accurate to 0.35 px. Register the second scan using the same 14 scene patches as in the earlier study. After subtracting luminances blurred at 1.25 and 8.5 px, take the difference of the mean at mark centres and the mean of the midway gaps, reversing the sign on the dark faces. Positive values mean the expected polarity. The marks informed the drawing so these are consistency checks. The gaps provide negative controls. The uncertain high ledge is included to show where the inferred repeat could be too strong. The geometry test follows first hits on the real wall.

```sh
.venv/bin/python research/pomone-salons.py "$BEFORE/A45587S-salons.png" "$AFTER/A45587S-salons.png"
node --test tests/pomoneGlazing.test.mjs
```

| Region | 87 | 88 | M83 | First | Final |
|---|---:|---:|---:|---:|---:|
| Turn long | 0.57 | 5.53 | −0.02 | 10.93 | 9.17 |
| Turn low | 10.36 | 15.39 | −1.55 | 10.26 | 8.73 |
| Tall | 4.66 | 11.63 | −0.11 | 6.77 | 5.74 |
| Central | 4.60 | 9.14 | −0.09 | 9.81 | 8.78 |
| Turn ledge | 4.54 | 7.77 | −0.11 | 11.09 | 4.38 |
| Tall ledge | −0.14 | 0.11 | −0.68 | 5.70 | 1.64 |
| Main ledge | 4.83 | 6.75 | −0.77 | 11.92 | 4.83 |
| Far ledge | 4.10 | 3.85 | 0.44 | 15.56 | 6.83 |

The first trial got the pitch right and overplayed the five ledge accents, especially in the distance. The final trial reduces the ledge marks to approximately 36 by 30 mm and softens the long chain slightly. The main ledge and near turn now approach the weaker scan. The far ledge and the upper end of the diagonal remain too strong, while the repetition nearer the base is weak. The count and spacing are better established than the contrast. On x429–616 y996–1336 the field correlation with 87 and 88 changes from .315/.357 to .338/.377. This is a local improvement. It does not resolve the uneven shading of the troughs or the grille below.
