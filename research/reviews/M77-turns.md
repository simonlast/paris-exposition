# Pomone · the two returning garden walls

[Garden pattern](M76-salons.md) · [Archive and attribution](../atlas/pomone.md#outer-wall-decoration) · [A45587S](../../public/photos/full/A45587S.jpg) · [A45588S](../../research/photographs/full/A45588S.jpg)

The two exposures from 22 June 1925 show a staggered run of shells and dots on the projecting salon end and on the tall perpendicular wall beyond the corner. On the forward planes the centres are pale. On the two returns most of them are dark. The outlines stay dark on both. A colour negative of the complete drawing would reverse the joints as well.

## Registration

Use the existing A45587S camera and the affine registration of A45588S from the [salon study](M76-salons.md). These are two exposures at effectively the same station. Neither supplies independent depth.

In the pavilion frame, take station **u** along minus X and elevation **h** upward. Project the two faces of constant Z into centimetre grids. For each scan subtract Gaussian smooths at 1.25 and 8.5 native pixels, clip magnitudes at 12 and mask edges. Register the common drawing by translation and independent lateral and vertical scales, scoring joints and interior marks as dark. One usable fit splits the signed drawing into its positive and negative magnitudes, then weights the interiors by 1.25 relative to the joints. On the projecting end the two scans give lateral scales 1.075 and 1.076. On the tall wall they give 1.071 and 1.072. Vertical scales are 1.000–1.006. The difference from the outward faces could include projection error in the inferred plan.

Use one 1.073 horizontal factor for both, giving a repeat of about 2.32 × 3.17 m. The coordinates below are metres in the existing drawing, measured right and down before wrapping.

| Surface | Right | Down |
| --- | --- | --- |
| Projecting end at Z −4.20 | 1.073(u + 9.92) + 0.62 | 5.82 − h + 2.06 |
| Tall wall at Z −7.00 | 1.073(u + 7.00) + 0.29 | 9.46 − h − 0.015 |

The projected salon's jamb and upper joint have the same normal and nominal pitch as the outer end. The end alone reaches Z −4.20. The −4 m guard leaves both inner faces at ±1.57 m clear. The upper zigzag and adjacent pale faces keep their previous coordinates. The same filtered blue channel supplies all three treatments. No geometry, image, texture fetch or batch is added.

## Check

Run from the repository root.

```sh
node --test tests/pomoneGlazing.test.mjs
COMPARE_IDS=A45587S COMPARE_DIR=.test/garden node tools/compare.mjs --raw
.venv/bin/python research/pomone-salons.py .test/garden/A45587S-salons.png
```

The unit test checks the first hit, chart samples and face selection. Use the render for final tone. The two scans informed the fit, so these are registration diagnostics. At the native scale, the previous and revised correlations with A45587S / 88S are:

| Field | Earlier | Revised |
| --- | --- | --- |
| Projecting end, x429–615 y996–1335 | .014 / .007 | .231 / .253 |
| Tall wall, x936–1061 y856–1339 | −.032 / −.041 | .271 / .265 |
| Tall wall, x936–1061 y562–855 | −.024 / −.042 | .084 / .185 |

Eight dots on the projecting end give mean signed detail −5.98 / −12.31 on film and −9.19 in the revision. Eight on the lower tall wall give −4.05 / −7.71 and −6.48. Seven intervening gaps give +1.50 / +2.19 and +0.07. The remote upper row remains uncertain. The four high dots give −0.04 / +1.44 on film and −6.68 here. Hidden portions continue the measured layout.

A reflection check gives a possible explanation. From the June camera, ideal rays reflected at (961,626) and (959,738) clear the hall, while those at (961,1000) and (959,1113) meet the projecting wing about 2.5 m away. On the shorter return two more at (538,986) and (535,1102) strike the other wall at 1.8–1.9 m. These directions lie at least 67 degrees from the simulated sun. Attenuating only the estimated blocked indirect reflection on a dielectric surface changed the upper dot average by less than one level. Retain the simpler dielectric finish and the visible upper discrepancy. The pigment, polish and cause of the reversal are uncertain.
