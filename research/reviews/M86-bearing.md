# Pomone · bearing and the upper painted band

Keep the M85 drum, square repeat and registered viewpoints. The left June corner is still too far right. A small rotation makes the October registration more convincing but worsens the inclination of the June face. The photographs do not support a slant in the *repeat* relative to the physical head.

## Independent anchors

All coordinates use the original 2560 × 1900 plates. [June 87](../../public/photos/full/A45587S.jpg) and [88](../../research/photographs/full/A45588S.jpg) are nearly the same viewpoint, as are [October 52](../../public/photos/full/A47152S.jpg) and [53](../../research/photographs/full/A47153S.jpg). Treat each pair as one geometric constraint with a second reading under different exposure.

* At the June left, the eave underside, window and recessed cap start at x144, 231, 187. The M85 corners project to 201, 263, 229. Their opposite ends miss by just 5, 9, 7 px. The left eave may include a projecting rib. The other visible end of the receding chamfer projects to x215, so swapping endpoints cannot explain that gap.
* Fit one rigid bearing to the [24 roof landmarks](../pomone-roof.py) with a 6 px soft L1 scale. The estimate is −1.09° around world Y, −1.14° from October alone and −1.04° from June alone. Native radial RMS improves from 13.3 to 10.6 px in October and 27.8 to 25.1 in June. But the June left eave still misses by 55 px. A provisional [September](../../public/photos/full/A47096S.jpg) transfer using ten lower landmarks and no drum points gets worse on three upper corners, 9.8 to 10.2 px. Its lower fit itself has 6.7 px uncertainty.
* Follow the strongest falling vertical gradient of the June cap at x205–637 and lintel at x245–576. The first exposure slopes are −.196 and −.175, the second −.193 and −.174 after registration. M85 raw gives −.236 and −.210. The proposed rotation predicts −.251 and −.223, **steeper again**. The October cap goes the other way, −.085/−.087 in the scans against −.080 now. June lower parallels also disagree with the M85 lens. Extrapolating to y1402.5 gives a horizontal vanishing point near x−5400 for the cap and lintel, x−5220 for the lower coping and salon, versus x−4365 in the model. These long extrapolations are diagnostics, not a camera solution.

A separate challenge holds eye height, pitch and vertical shift fixed, fitting only June camera X, Z, yaw and field of view. No geometry moves. Values are radial RMS in native pixels. The lower controls are seven salon returns and three coping corners. Gallery and garden are the built frame, stair and urn landmarks from [garden.test.mjs](../../tests/garden.test.mjs).

| Fit | Drum | Lower walls | Arcade frames | Stair and urns |
|---|---:|---:|---:|---:|
| M85 | 27.8 | 6.9 | 5.5 | 22.2 |
| Upper drum alone | 12.0 | 15.9 | 41.1 | 34.5 |
| Lower walls alone | 27.0 | 6.2 | 7.0 | 30.8 |
| All four groups | 20.9 | 8.4 | 6.4 | 23.3 |

The last fit still misses x144 by 45 px and pushes the worst stair or urn error from 34.8 to 40.7 px, above the 38.4 px limit. The next calibration study needs independent references for the plan and the edges of the camera field before moving either the drum or the lens. A rotated drum would also require rotating the real apertures and the rear daylight paths together.

## Does the drawing itself lean?

Measure the underside and the lintel directly in each scan. At each x, use the fraction of distance between those lines to predict the height of the next occurrence on a level course. The approximate homologous centres are (318,372) and (522,336) in June and (1080,425) and (1321,407) in October. Use the existing second-exposure mappings from the [garden](../pomone-holdouts.py) and [October](../pomone-drum-paint.py) checks.

Cross-correlate the matching relief-free details in a 125 × 32 px strip following the local slope, x−45…+79 from each centre, after subtracting Gaussian luma at σ4.8 from σ1.12. Permit ±5 px horizontal, ±6 px vertical and .92–1.10 scale to allow for perspective. The second motif's residual below the predicted course is +.16/+.54 px for June (r .45/.71) and −.15/+.04 px for October (r .58/.56). Varying strip limits to −47…+33 and +16…+74 gives −.58…+1.26 px over all four scans. Grain, dark specks and the manual choice of equivalent points limit precision to a few pixels.

The sloping dashes and angular returns are part of each motif. The interval from one to the next follows the physical band to within the measurement uncertainty. Compensating the June projection by shearing the drawing would introduce about 7 px of drift per repeat against the plaster and move again in other views. Preserve the existing physical placement.
