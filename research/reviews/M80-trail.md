# Pomone · fourteen marks on the eastern stair

On [A47152S](../../public/photos/full/A47152S.jpg) the wall turns at x1936. Four descending dots cross a pale interval above a long chain of fourteen short dashes. Two partial fans sit at the outside edge. The complete rosette previously drawn around (1860,1100) falls in the pale interval. The descending step below the chain starts near (1846,1279) and ends near (1877,1327). It has its own slant and width. [A47153S](../../research/photographs/full/A47153S.jpg) corroborates this sequence after a local offset of (−7,+4). Both exposures informed the drawing. They leave the seam terminations, exact paint colour and profile of each small dash uncertain.

## Surface and scale

Use the [refitted corner](M80-fit.md). The painted face measures 1.064 × 4.48 m, from the dark base to the cap. Its projected corners at full resolution are (1829.34,883.55), (1935.88,896.30), (1935.59,1462.95) and (1829.10,1462.88). The [generator](../../tools/pomoneGold.py) inverts that plane to place strokes in centimetres. There are no photographic pixels or camera inputs in the runtime material.

The earlier pitch control compared (1886,1020) and (1887,1406). Those points remain 3.02 m apart vertically. The lower point is pale, about 4 and 6 luminance levels above its local background. At x1887 the dark peaks are y1019 and 1419 on the first exposure and y1018 and 1420 on the second after registration. Their height difference is about 3.13 m. The [assembly test](../../tests/pomoneGlazing.test.mjs) retains both original height readings, checks that the former lower point stays bare and checks the revised dark pair independently.

The west cut now reads its return from A, leaving space for the eastern drawing at (318,240) in G. It occupies 258 × 178 texels, with the long axis down the wall. The return keeps its existing tile pitch. Only one lower fitted face points both east and forward. The regression checks that assignment, all fourteen centres, all thirteen gaps and the blank field under the four dots. The texture grows by 18,258 compressed bytes versus the combined corner and cut. Decoded size, geometry, sample count and submissions stay fixed.

## Reproduction and limits

In the native wall capture sample the straight segment from (1882,1108) to (1914,1225) at 27 equally spaced points. Subtract a 6 px Gaussian smooth from a 0.86 px smooth. A gap counts when it is lighter than both neighbouring centres. Both scans give 13/13. The initial repeated drawing gave 5/13. The revised rounded drawing gives 13/13 and a mean centre-to-gap drop of 27.7 levels, between the scans' 24.7 and 39.6.

Clip the filtered images to ±18 for the area correlations. Values compare to the two exposures in order. All captures use the same exterior geometry. The first trace includes the revised wall lighting and the rounded version includes a cornice trial. The table is a comparison of the observed results, with no claim that pigment alone explains every difference.

| Native region | Earlier repeat | First trace | Rounded dashes |
|---|---:|---:|---:|
| Interior, x1844–1914 y965–1440 | .061 / .097 | .595 / .599 | .605 / .610 |
| Upper clipped fan | .045 / .045 | .386 / .411 | .414 / .429 |
| Middle chain | .070 / .098 | .545 / .552 | .559 / .573 |
| Falling step | .053 / .081 | .672 / .679 | .662 / .667 |
| Lower rise | .129 / .188 | .646 / .599 | .648 / .603 |

The rounded version slightly loses agreement over the falling step. At eye height the dashes separate more naturally and the broad spurious rosette is gone. The strokes are still too even at close range, especially beside the uncertain outer ends of the fans. The lower seam of the upper fan is the least secure outline. The lettering, glazing, case geometry and upper courses were held fixed during the drawing changes.

```sh
.venv/bin/python tools/pomoneGold.py
node --test --test-concurrency=1 tests/pomone*.test.mjs
COMPARE_IDS=A47152S COMPARE_DIR=.test/east node tools/compare.mjs --raw
.venv/bin/python research/pomone-trail.py .test/east/A47152S-walls.png
```
