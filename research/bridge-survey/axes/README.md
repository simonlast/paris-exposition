# Pont Alexandre III, modern survey frame

The four cap axes, lamp clusters and deck sections share one frame. They constrain the permanent bridge. The 2023 surfacing, lamps and minor fittings may differ from those of 1925. Resolve the photographs against the survey before adjusting the exhibition buildings. Retain independent views for checking.

## Source and reproduction

[IGN LiDAR HD](https://www.data.gouv.fr/datasets/nuages-de-points-lidar-hd), France, Licence Ouverte 2.0. Flight strips 39, 40 and 41 on 3 March 2023 by adjusted GPS time. [COPC tile](https://open-lidar-data.s3.eu-central-1.amazonaws.com/data/FR/IGN/Lidar_2021/copc/LHD_FXX_0649_6863_PTS_O_LAMB93_IGN69.copc.laz) via [Open LiDAR Data](https://github.com/flai-ai/open-lidar-data). The directory year covers the programme. See the [IGN classification table, p. 3](https://geoservices.ign.fr/sites/default/files/2024-11/Fiche_produit_Nuages-de-points-LiDAR.pdf#page=3).

Use Python with NumPy, laspy, lazrs and requests. From this directory run

```sh
python survey.py --check --cache /tmp/alexandre-iii.npy
```

With a fresh cache this queries the original tile at full resolution from (649594, 6862743, 24) to (649686, 6862942, 70) and checks all three CSVs. Omit `--cache` to fetch anew. Omit `--check` to regenerate. The 241,200-row cache keeps easting, northing, height, class, point source ID, synthetic flag, withheld flag and return number. No cache is required for use of the tables.

Exclude synthetic and withheld flags, virtual class 66 and nonpositive return numbers. The extracted volume contained none of these. Class 65 has no standard product role in the cited table. Its highest lamp-window samples are recorded separately and excluded from fitting. Blank measurement cells mean insufficient evidence. No simulated samples are inserted. Counts give returns and distinct strips. Multiple strips share georeferencing error.

## Coordinates

All distances are metres. The origin is the mean of four cap centres in Lambert 93 (EPSG 2154) with Y zero near adjacent paving, 35.02 m IGN69. Let E = easting − 649639.580, N = northing − 6862845.079, and c, s be cosine and sine of 4.62° east of **grid north**. Use `x = cE − sN`, `y = height − 35.02`, `z = −sE − cN`. X increases toward Concorde, Z south toward Invalides. Define the oblique station `b = z + 0.106x` to follow the skew of the two pairs of cap centres. The angle of the bridge axis and the skew across it are different.

Columns beginning with `old_` give the authored targets at commit 0f2f522 in its original scene frame. They preserve a comparison for future fits. The origins and orientations differ. Subtracting these columns directly produces a mixture of placement and registration errors.

## Axis codes

[axes.csv](axes.csv) uses NW, NE, SW, SE for bank and side. NW is right bank downstream. P denotes the pylon, C the large candelabrum, and L an ordinary lamp. Number the latter 1–7 outward from the centre. Example `L-SW2` is the second lamp south of centre along the west railing. Signed post index k runs ±1.5, ±3.5, …, ±13.5. The ±15.5 search windows locate the principal groups independently.

- P uses the midpoint of trimmed 0.5% and 99.5% horizontal extents, using returns 51–53 m IGN69 around each cap. Its y is the median, approximately 17.55 above the datum. The earlier main coping is 16.04 m. The separate sculptural seat lies higher.
- C and L use class 1 upper clusters above local y 3.08. Their x and z are the coordinate medians. Their y is the highest accepted return. It can fall below a real finial or miss glass. The earlier y is the top of the highest-detail fixture mesh at its authored mounting height. A difference alone cannot establish that the whole standard needs shortening.
- Fit the ordinary rows separately to k. Require at least five samples from at least two strips for a cluster. Ten west and twelve east qualify. L-NW4, L-SW5–7 and L-SE2 are missing. L-SE3 has three returns. All `fit_x` and `fit_z` are estimates, even for well-sampled stations. The principal groups stand farther outboard and take no part in the line fit.

| Ordinary row | x at k = 0 | z at k = 0 | Δx per post | Δz per post | In-sample z RMS |
| ------------ | ---------: | ---------: | ----------: | ----------: | --------------: |
| West         |    −20.134 |      2.110 |     −0.0240 |       3.624 |           0.080 |
| East         |     20.139 |     −2.193 |     −0.0230 |       3.628 |           0.109 |

The measured pitches broadly agree with the earlier aerial interpretation. The previous model used 107 / 31 = 3.452 m between posts and no row stagger.

## Deck and iron

[deck.csv](deck.csv) gives class 17 deck medians and median absolute deviations in windows ±1 m along b and ±0.8 m across x. Every cell has at least 21 returns across all three strips. At b = 0 the road centre is +0.84 m, lanes near |x| = 8 are +0.75 m and pavements near |x| = 18 are +1.13 m. The previous ground function gives +1.42, +1.55 and +1.55 m. Keep the curb break separate when interpolating. Normals derived across it would create a false ramp.

[iron.csv](iron.csv) uses 4 m bins centred on b. The coordinates mark the intersection with the fitted lamp axis. Walk y is the class 17 median 0.90–1.65 m inboard. Other elevations are medians requiring five samples and two strips.

- Base y samples the outer ledge 0.40–0.80 m outboard within 0.35 m of the walk. Both centre bins lack enough samples around the cartouches.
- Rail y samples the upper metal band within 0.42 m of the row, 0.65–1.50 m above the walk. Median separation is 1.02 m. The prior base and rail reference are the deck at z = b and 1.27 m above it.
- Low XYZ gives possible exposed haunch surfaces within 0.87 m of the row, between y −6.5 and −2.2. Only twelve bins qualify, near the ends. These may mix masonry and iron. The earlier upper rib curve is included for comparison. No direct central soffit measurement is available from the aerial sample.
