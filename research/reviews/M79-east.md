# Pomone · the eastern salon and upper stair wall

The [two October photographs](../atlas/pomone.md#outer-wall-decoration) show a run of bars above a hollow shell, a rising step, a string of dots and a descending step beside a rayed fan. The earlier [surface treatment](../pomone-walls.md) already removed the projecting lines. Its generic repeat misplaced the strongest cuts, left several courses empty and crowded the high band with dark scallops. The revision changes only the flat drawing. The glass, joinery, bead courses and paired chevrons retain their profiles.

## Locating the marks

On [A47152S](../../public/photos/full/A47152S.jpg) the end of the salon faces the stair at Z 4.20 in the hall frame. Its upper corners at X 6.98 and 9.92, Y 5.82 project to (1989,1032) and (2310,1023). The wall before it reaches Z 7 and projects across the leftmost 15 pixels. Invert each plane separately. A 330 px interval between the rising marks at (2088,1106) and (2089,1436) gives about 3.16 m on the salon. The lower row helps identify the broken contour, the bars and the dark centre above it. The drawing continues around the corner only where the two photographs agree. The tree hides much of the farther half. Its continuation uses the earlier broad repeat.

The tall wall shows a shell at (1940–1984,1090–1139) and dots below a broken lip around y1380. At the top of the entrance both scans show a conspicuously **pale** descending cut around (1020,636). Smaller marks occupy a quieter band under the paired zigzag. The pale registration is clear locally. The repetition, exact brightness and outlines of the finer seams are estimates. No metal strips were added.

## Measurement

Coordinates are native pixels on A47152S. To sample [A47153S](../../research/photographs/full/A47153S.jpg) add (−6,4) on the salon, (−7,4) on the nearer wall and (−9,4) on the high field. Subtract Gaussian smooths at 0.86 and 6 px on the padded luminance patches and clip the difference to ±18 levels. The two correlation columns compare each rendering with both scans. Both informed the drawing. They give little independent depth information.

| Region and half-open bounds | Before | Revised | SD on film | Revised SD |
|---|---:|---:|---:|---:|
| Salon upper, 2005–2126 × 1046–1145 | .079 / .046 | .380 / .432 | 4.44 / 5.83 | 5.01 |
| Middle, 2005–2092 × 1171–1248 | .041 / .023 | .176 / .154 | 4.23 / 5.72 | 4.62 |
| Rayed fan, 2005–2092 × 1280–1338 | .285 / .297 | .320 / .312 | 5.86 / 8.08 | 6.33 |
| Lower repeat, 2005–2139 × 1376–1449 | .152 / .143 | .403 / .400 | 5.10 / 6.67 | 6.06 |
| Tall wall shell, 1936–1990 × 1080–1148 | .028 / .054 | .264 / .224 | 5.34 / 7.01 | 5.35 |
| Foot, 1938–1999 × 1350–1408 | −.023 / .060 | .075 / .119 | 4.64 / 6.64 | 4.36 |
| High cut, 1006–1053 × 633–676 | .128 / .204 | .525 / .563 | 5.99 / 6.57 | 6.63 |
| Quiet control, 1150–1410 × 659–684 | .012 / −.023 | −.013 / −.035 | 3.41 / 3.77 | 1.77 |

The entire narrow wall at 1927–1990 × 840–1440 scores only .068 / .086. Its disconnected folds and lower dots still drift. The high control is too smooth. Photograph grain and the small registration error in the structural edges make matching every fluctuation unreliable. The corner and the interruption at the wing need further study before moving the marks.

## Checking the result

The first upright used 94 × 182 texels over the full face. It looked blurred on approach. The blue channel now gives the exposed 1.15 m strip 66 × 744 texels. The salon occupies 236 × 146 in inverted half-strength alpha. The high signed drawing occupies 27 rows of green. Each chart is differentiated before switching at 8.18 m. The same texture read serves all three. Damping the upright to .74 moved the shell SD from 7.39 to 5.35. Damping the high cut to .84 brought it from 7.14 to 6.63. The fine contours remain visible from the stair. Check both directions of approach and the change in resolution at the corner.

```sh
node --test tests/pomoneGlazing.test.mjs
COMPARE_IDS=A47152S COMPARE_DIR=.test/east node tools/compare.mjs --raw
.venv/bin/python research/pomone-east.py .test/east/A47152S-walls.png
```

The CPU checks project actual first hits, including the repeated step, lower bars, foot dots, pale tooth and a quiet gap. The rendered comparison also exercises the shader, filtering and overlap with the stair enclosure.
