# Pomone · painting on the garden clerestory

The [construction account and credits](M79-plaster.md) identify decorated fibrous plaster on the exterior. A later transcription of Hiriart describes gold accents on the panel fields. The Musée départemental Albert-Kahn plates support extensive **surface decoration** with both light and dark marks. The fan outlines have no consistent displaced shadows comparable to those at the projecting caps. Neither gold leaf on particular strokes nor ordinary ochre paint can be determined from these views. Keep the finish diffuse. The separate upper window framing and corner ribs clearly have depth.

* In Auguste Léon’s October pair [52](../../public/photos/full/A47152S.jpg) and [53](../../research/photographs/full/A47153S.jpg), compare the [interrupted motif above the high lights](M84-drum.md) with the pale-on-dark strokes under the lower stair windows and the darker fans extending onto the returns. At the western sill the three strongest tips exceed their surroundings by 11–18 levels in both scans but only 7–8 in M85. By contrast the western bevel near the foot, x770–800 y1369–1400, already has stronger local detail than either photograph. A general increase in contrast would worsen some of the lower fields.
* In Roger Dumas’s June [87](../../public/photos/full/A45587S.jpg) and [88](../../research/photographs/full/A45588S.jpg), the lower walls show repeated pale shells and dots on the broad front and dark ones around the corner. Mean dot-minus-surround readings at fixed centres are +9.74 and +16.88 versus +18.10 in M85. On the turn they are −5.98 and −12.31 versus −8.73. On the high return at x971–996 y672–706, dots have almost disappeared in both photographs and in the reconstruction. In these areas the uncertainty concerns specific strokes, boundaries and exposure. The broadest remaining omission is **which pattern sits above each high light**.

## The two heads

Rectify each outward-facing plane of the existing [roof fit](../pomone-roof.py) from 12.20 down to 11.53 m. Measure horizontal u in metres from its centre, positive towards image right. These dimensions describe the model. The two exposures at each station are not independent perspective checks.

* On the short diagonal, facet 5, a fluted curl by (779,322) is followed by a stepped descent through (831,320) and (842,332), then interrupted pale marks near (862,324) and (885,331). All read light in both views. The shape recurs on the October lintel. Use its 2.425 m chart starting at u = −.965 m, displaced up by one texel, about 1 cm. Fitting only the curl and descent leaves the dashes for a separate check. Their last turn is uncertain. The hedge obscures part of the lower right.
* On the broad face, facet 6, retain the prior 2.661 m pitch and +.172 m origin. The first fluting, bright centre, rising step and downward return peak at u = −1.855, −1.44, −1.005 and −.59 m with counterparts at +.80, +1.21, +1.655 and +2.035 m. The observed intervals are 2.655, 2.650, 2.660 and 2.625 m. Projected centres in 87 include (288,383), (318,374), (350,374), (488,346), (520,337) and (556,335). The first three and their counterparts exceed the local field by about 9–15 and 18–26 levels in 87 and 88. The shallow rising return and small hooked strokes are less certain. A single drawing estimates both repeats. Suppress weak continuations rather than copying emulsion marks. The lower field, uprights, opening and ordinary pattern on unmeasured faces remain separate.

## Why keep the repeats level

An apparent 69 mm descent between the two copies in the rectified M85 frame suggests a .026 fall per metre. Independent horizontal edges show essentially the same discrepancy. At 134 equally spaced positions from u = −2.01 to +1.98 m, locate the strongest vertical luma gradient after smoothing over 1 cm vertically and 3 cm horizontally. Use negative gradients from −25 to −9 cm below the eave for the top dark edge, positive from −11 to +8 cm for the bright return and negative from 50–70 cm for the glass head. Theil–Sen slopes in 87 and 88 are .0309/.0306, .0280/.0284 and .0281/.0291 respectively. All three are effectively zero in the aligned M85 model. A chart tilted to the camera would improve raw correlation while sloping against the actual lintel. Keep the artwork level and measure both fixed-camera and relative alignment.

## Reproduce

Run from the checkout root with native images from the ordinary raw comparison. The paired checks measure registration at the source viewpoints. Grain, lighting and uncertainty in the projected footprint remain.

```sh
.venv/bin/python research/pomone-garden-paint.py "$BEFORE/A45587S-drum.png" "$AFTER/A45587S-drum.png"
.venv/bin/python research/pomone-drum-paint.py "$AFTER/A47152S-drum.png"
.venv/bin/python research/pomone-salons.py "$AFTER/A45587S-salons.png"
.venv/bin/python research/pomone-fans.py "$AFTER/A47152S-walls.png"
node --test tests/pomoneGlazing.test.mjs
```

The June check subtracts luminance blurred by 6 px from luminance blurred by 1.25 px and samples the two panels at .5 cm pitch. The fixed result uses the same wall coordinates in the photographs and the render. The secondary result follows the measured rise of the horizontal edges at .029 with the centre unchanged in both photographs. No per-mark offsets or changes to the model follow from this auxiliary check.

The narrow fields extend from −107 to +18 cm, then +25 to +95 cm. The two exposed areas run from 13 cm below the eave down to 48 and 32 cm respectively to avoid the edge of the hedge in the render. For the repeated heads, use u from −217 to −10 and +23 to +219 cm, down to 48 cm. The [independent camera and bearing study](M86-bearing.md) also checks the slope within each photograph.

For the tip test use the same two origins −248.9 and +17.2 cm. Measure the signed difference between the two Gaussian scales at each stroke centre in the relative chart, including its four neighbours 1 cm either side. The rising tip and steep fall appear separated by a dimmer notch on both repeats. The notch samples (177,12), (179,14) and (181,16) cm give +0.20/+1.89 and +3.17/+1.41 in the two exposures. This does not support a solid line joining the two bright strokes. Compare the bend below with the same heights about 13 cm to its left, and a second bare check beyond its outside edge. The lip itself is much clearer on the left and should not be strengthened on both sides solely to match the left. The second trial broadens the steep return from 2.7 cm to about 4 cm, keeps the break, and preserves the pitch.

| Interior, r with 87/88 | M85 | First | Second |
|---|---|---|---|
| Short curl | .084/.089 | .580/.633 | .580/.633 |
| Short dashes | −.062/−.108 | .349/.405 | .349/.405 |
| Broad left | −.038/−.002 | .374/.367 | .386/.371 |
| Broad right | .029/.016 | .147/.069 | .131/.064 |
| Broad left relative to course | .057/.045 | .564/.541 | .563/.543 |
| Broad right relative to course | .033/.067 | .522/.604 | .538/.629 |

The stronger bend is preferable. The left and right bends read +7.12 and +6.74 in the second trial against +6.86/+11.51 and +3.93/+9.80 in the plates. The first trial gave +4.19 and +3.83. Both new notches remain near zero, and the darkening beside each bend stays under two levels. The second tip looks rather too similar to the first. Its fixed-position correlation worsens slightly, while its placement relative to the course improves. In the June drum crop the change between trials affects 1,417 pixels with a largest channel change of 12 levels. The other ten Pomone crops, including the October upper and both lower walls, are identical between trials. The two June readings alone cannot prove whether the differences in the repeats are real changes to the paint, light or photographic condition. Leave the openings, cap and camera unchanged for this comparison.
