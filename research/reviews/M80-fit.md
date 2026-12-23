# Pomone · fitting the outside corners of the stair towers

The [jamb survey](M69.md) puts the openings in the right place. Both October photographs show a second edge farther out, where the face turns towards the salon. On the west, a sliver of sky and then the light wall seen against the garden locate that edge near x449. On the east the shaded face behind the stair begins near x1936. Moving a painted motif on the wall behind the tower cannot fix this discrepancy. The tower determines which face is visible.

## Fit

Use the existing 2560 × 1900 [A47152S](../../public/photos/full/A47152S.jpg) camera. Check the same corners in [A47153S](../../research/photographs/full/A47153S.jpg) at approximately (−9,+6) on the west and (−7,+4) on the east. Both informed the fit. They have very little separation in depth. The strongest evidence is the clear low western sky break near y996. The upper west line at x532 and the low edge where foliage crosses it are less certain. Reading [figure 26](../pomone.md) at about 196 pixels per 5 m gives roughly 12.8 m across the two outer contours. Ink thickness and the distinction between facing and masonry leave a few decimetres of uncertainty.

Hold the glazing, inner turns, jambs and tier depths fixed. Extend each outer return by 140 mm and rotate the bevel about its junction with the post. The horizontal run across the new face is 819 mm for 679 mm in depth. The folded face meets the long side at the same 19 mm projection as before. Overall width across the corners increases from 12.45 to 12.73 m. A 45° extension that steps 140 mm back as well leaves the western edge at x457. The chosen angle is an estimate. The plan alone cannot establish a five-degree difference.

Locate the outer edge by tracing horizontal rows and finding where the first surface changes from the sloping face to the wall or sky. The table gives native x coordinates. Use separate rows at the top to avoid the projecting east cap.

| y west / east | Read west / east | M79 | Revised |
|---|---:|---:|---:|
| 782 / 720 | 532 / 1930 | 544.3 / 1914.7 | 530.3 / 1931.7 |
| 866 | 492 / 1931 | 506.3 / 1916.1 | 491.9 / 1933.6 |
| 996 | 450 / 1935 | 464.5 / 1917.4 | 449.7 / 1935.8 |
| 1155 | 449 / 1936 | 464.5 / 1917.5 | 449.8 / 1935.7 |
| 1210 | 448 / 1936 | 464.6 / 1917.5 | 449.9 / 1935.7 |

Horizontal RMS over the ten readings falls from 15.88 to 1.32 px. The three low rows measure one continuous edge each. This is a registration check, with neither ten independent observations nor millimetre precision.

## Where the marks belong

[M74](M74.md) assigned the last dots to the salon because the old corner hid that surface only at x465. At the measured width the points (462,1195) and (464,1211), and the plain patch at (459,1224), land on the outer stair bevel. The new drawing follows the rising steps above and below the staggered trail on that face. The hidden ends and fine links between the dots remain uncertain. A free 94 × 186 rectangle in the green channel holds the drawing. The compressed texture grows by 2,948 bytes. Mesh and texture counts stay fixed.

Using the [same filtered luminance comparison](M79-east.md), the paired values give correlation to each scan at fixed native coordinates. These are R1 trial results. Edge placement contributes to the upper eastern gains. The interior western crop excludes the outer vertical edge.

| Patch | M79 | Revised | Film SD | Revised SD |
|---|---:|---:|---:|---:|
| Western bevel interior | −.014 / .002 | .473 / .480 | 5.81 / 7.30 | 6.23 |
| Western dotted run | .193 / .206 | .478 / .487 | 5.29 / 6.82 | 5.66 |
| Western foot | .219 / .246 | .623 / .633 | 7.68 / 9.45 | 8.50 |
| Western salon beyond the corner | .571 / .567 | .570 / .567 | 4.91 / 6.33 | 5.26 |
| Upper eastern corner | −.064 / −.036 | .250 / .253 | 5.57 / 6.86 | 6.02 |
| Eastern bevel interior | .076 / .078 | .061 / .097 | 5.66 / 7.02 | 5.13 |
| Wall behind east stair | .068 / .086 | .327 / .288 | 5.16 / 6.97 | 6.97 |

The weakest patch remains the broad eastern bevel. The repeated open fans under its risers and lower dotted line differ in pitch and detail from both photographs. It merits a separate tracing. The salon roof farther right is also low by about 25–30 px, and the dark apron ends on the upper tiers are conspicuously square. This fit leaves their construction unchanged.

## Verification

The [first-hit tests](../../tests/pomoneGlazing.test.mjs) bracket all six edges within four pixels, keep all three existing readings on the corrected face, and check the two stepped rises and neighbouring quiet areas. Repeat the registered comparison after regenerating the illumination maps. Check oblique views for the contrast at the cut and sharpness of the narrow dot trail.

```sh
.venv/bin/python tools/pomoneGold.py
node --test --test-concurrency=1 tests/pomone*.test.mjs
COMPARE_IDS=A47152S COMPARE_DIR=.test/corners node tools/compare.mjs --raw
.venv/bin/python research/pomone-east.py .test/corners/A47152S-walls.png
```
