# Pomone · eastern shoulder of the transom

## Decision

Keep the four short folds in the bright pane above the E. In both October photographs, A47152S and A47153S, several darker runs cross this pane at unequal intervals. A dark strip of metal produces far too strong a shadow. Four shallow returns using the adjacent glass finish retain the pale chips and the empty spaces between them. The last run leans back to the left. The scans support the direction and spacing much better than they resolve the material or profile of each stroke. The interpretation as pressed glass is provisional.

The first trial (C10) gave 86, 85, 90 and 96 on a 0–255 luma scale, compared with shoulders near 170. The pressed variant (C11, retained in C12) gave minima around 135, 127, 133 and 123. These are still too distinct, particularly at the fourth return. The plate depressions are typically only 12–25 levels. Scattering, exposure and negative sharpness differ between plates and captures. Matching those absolute numbers by darkening the main pane would distort other features.

## Repeatable comparisons

Use the two 2,560-pixel originals. Map the 534 × 435 cm panel rectangle clockwise from the upper left through these quadrilaterals in image pixels.

* A47152S uses (940,741), (1503,709), (1498,1190), (940,1197).
* A47153S uses (930.87,745.29), (1494.81,712.33), (1490.40,1194.23), (931.46,1202.05).
* The double-density A47152S-transom.png capture uses (76.19,70.40), (1215.51,10.03), (1215.34,980.38), (76.44,1002.75).

Use cubic interpolation of luma on a 4 sample/cm grid with pixel centres at half integers. In each crop subtract a Gaussian of standard deviation 3 cm from one of 1 cm, using reflected boundaries. Take the Pearson correlation of the resulting signed residuals directly against each plate, without a local offset. Repeat at 3 and 9 cm for the larger features. These are fixed-region diagnostic measurements. Each plate is informed by the same view, and adjacent samples on the grid are correlated.

| Region in cm from top left | Band | Earlier C9 against 52 / 53 | C12 against 52 / 53 |
|---|---|---|---|
| Interior x315–390, y70–84 | 1–3 | −.095 / −.064 | .365 / .401 |
| Same | 3–9 | .361 / .397 | .460 / .562 |
| V and upper edge x318–397, y63–85 | 1–3 | .482 / .529 | .577 / .598 |
| Same | 3–9 | .711 / .739 | .644 / .682 |

The local gain comes with a modest loss of broader agreement when the full V is included. The two plate interiors give .714 against one another in the finer band. The model is still materially short of this. C9 and C12 also differ in distant areas of the transom. These small crops exclude those edits.

## Acceptance and unfinished work

The four folds are part of the existing relief mesh. They use 64 triangles across four five-station sections. No added pane, draw or texture is required. The first-hit checks in tests/pomoneGlazing.test.mjs sample each fold at three positions from the registered October viewpoint and require three open spaces between them. Run node --test tests/pomoneGlazing.test.mjs after assembly.

A separate trial (C13) recut the shoulder and added six crests in a small light above the arch. The upper row at x366–396, y34–47 improved from −.086 / −.025 to .303 / .289 in the fine band and became legible in close views. However the lower eye remains pale, its darker centre is weak and its light distribution regresses in both exposures. The right edge also showed an unintended black triangular sliver at x398–404, y51–59. A small enclosed polygon there measured 11.89 cm² before rounding, below the 25 cm² pane threshold. The pane generator was working as designed. One alternative terminates both fine strokes at their first wide crossings and makes the sliver part of a larger light. Its 48 glazing tests pass, but it has no rendered evidence of better tone. Defer the upper change until the eye itself is better resolved. A smaller sliver threshold alone cannot address the discrepancy in light.
