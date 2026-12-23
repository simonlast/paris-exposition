# Pomone · upper garden return

[Original turn survey](M77-turns.md) · [Roger Dumas, 22 June 1925, A45587S](../../public/photos/full/A45587S.jpg) · [A45588S](../../research/photographs/full/A45588S.jpg)

## What the two exposures support

The long joints persist above the garden roof. The small dark centres that stand out in the lower rows are much harder to see among the high joints. At the native A45587S scale, compare (971,672), (980,683), (988,695), (996,706) with the same repeat at (971,1043), (980,1053), (988,1063), (996,1072). Rays through the first group hit the rear wall at local Z −7.00 and heights 7.57–7.77 m. The second group hits the same wall at 4.40–4.61 m. A second lower group begins at (1042,881) at 6.19 m. The shorter salon end does not reach that height.

Looking up to six pixels around the upper group finds a darker signal about two pixels left and four down in the second scan. A nearby joint runs in the same direction. Rescaling the vertical repeat to absorb that offset degraded correspondence across the wall. Keep the registration, surface and continuous tile pattern. Reduce only the contrast of the dark centres on the tall return by a smooth transition from full coverage at 6.30 m to 15% at 7.20 m. The signs of the other fields, joint lines and upper chevron are retained. This is an estimate of visible finish. It cannot separate actual decoration from differences in illumination, reflection and photographic exposure. The first scan is especially bright here. Both images informed these settings and have effectively the same viewpoint.

## Checks

From the repository root, run the existing projections and inspect the signed luminance differences in the native crop.

```sh
node --test tests/pomoneGlazing.test.mjs
COMPARE_IDS=A45587S COMPARE_DIR=.test/salons node tools/compare.mjs --raw
.venv/bin/python research/pomone-salons.py .test/salons/A45587S-salons.png
```

The June statistics use the fixed scan transform from the [garden study](M76-salons.md) and the difference between Gaussian smooths at 1.25 and 8.5 pixels. Measurements below compare M78 and the combined M79 finish trial. The latter also changes the surrounding finish, so small changes on other fields cannot be assigned to the high accents.

| Fixed measure | A45587S | A45588S | M78 | Combined trial |
|---|---:|---:|---:|---:|
| Four high centres, mean signed levels | −0.04 | +1.44 | −6.68 | +1.26 |
| Eight lower centres | −4.05 | −7.71 | −6.48 | −6.09 |
| Short return centres | −5.98 | −12.31 | −9.19 | −8.48 |
| Seven return gaps | +1.50 | +2.19 | +0.07 | +0.08 |
| High field standard deviation | 2.18 | 2.16 | 1.98 | 1.83 |

Correlation with the two scans in the upper area x936–1061, y562–855 improved from .084/.185 to .122/.243. Below, y856–1339, it slipped from .271/.265 to .266/.260. The lighter upper accents no longer stand out as a row of dark dots against nearly white plaster. No horizontal boundary is apparent. The remaining high detail is too quiet by the standard-deviation measure, while the pale marks on the shaded walls at left still repeat more distinctly than in the more exposed photograph. The measured gain is local and modest.
