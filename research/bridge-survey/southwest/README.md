# Southwest gilded group, Pont Alexandre III

The [Ministry of Culture](https://pop.culture.gouv.fr/notice/memoire/AP22R000746) identifies this downstream, left-bank sculpture as _Pégase tenu par la Renommée de la Guerre_. The point survey checks the size, orientation and placement of the offline reconstruction. It samples mainly the wings, back and upper surfaces. The lower anatomy, contact with the plinth, unseen faces and finish in 1925 require separate checks.

## Reproduce

Run `python fit.py /path/to/pegasus36000.glb` from this directory with NumPy and SciPy installed. The script uses the single packed float32 POSITION accessor, ignoring node transforms. It also accepts the same flat little-endian XYZ buffer as a non-GLB file. No GPU or network is needed. The reference run used NumPy 2.5.5 and SciPy 1.18.1.

The study contains 19,212 vertices and 36,000 triangles. Its GLB SHA-256 is `70d3b54e2ae46675439e1143f26bc90cb1496506420f71677cf6eb6bdeb1099c`. The POSITION buffer SHA-256 is `f8c097ee810184fad3f41c551d878ba84dedefa4f541a153a4e3cf51b58eaf33`.

## Survey

[IGN LiDAR HD](https://www.data.gouv.fr/datasets/nuages-de-points-lidar-hd), France, [Licence Ouverte 2.0](https://www.etalab.gouv.fr/licence-ouverte-open-licence/), 3 March 2023 by GPS timestamps. Source [COPC tile](https://open-lidar-data.s3.eu-central-1.amazonaws.com/data/FR/IGN/Lidar_2021/copc/LHD_FXX_0649_6863_PTS_O_LAMB93_IGN69.copc.laz) via [Open LiDAR Data](https://github.com/flai-ai/open-lidar-data). The mirror's directory year refers to the wider collection.

`sw.csv` retains all 259 returns within 6.8 m horizontally of (649609.70, 6862776.40) and above 54.85 m IGN69. Easting and northing are Lambert 93 (EPSG 2154). Coordinates in metres retain centimetre increments. Strip is the LAS point source ID. Rows are ordered by strip, easting, northing and height.

The origin uses the southwest cornice centre at (649609.7644, 6862776.5150), derived from the midpoint of each axis's 0.5th and 99.5th percentiles between 51 and 53 m. Nearby paving is 35.03 m IGN69, the median within 14 cm of the modal height in a 4.1–6.8 m annulus. Local Y is up. Local −Z points 4° east of true north, 4.4981° east of grid north. The fit keeps the group upright. Multiply each vertex by scale, rotate about +Y by yaw using the Three.js convention, then add (dx, base, dz) in this local frame.

## Results

Each fit searches headings at 10° intervals then uses bounded Powell optimization. The one-way objective uses each return's distance to the nearest mesh vertex, clipping at 48 cm and smoothing with an 8 cm scale. The table reports unclipped distances in metres. The first row uses all points for fitting and evaluation. The remaining rows exclude the indicated flight strip throughout the angle search and fit, then evaluate only its returns. They share the survey frame and the underlying flight calibration.

| Held out |   n | Yaw ° |   dx m | Base m |  dz m |  Scale | Median m | P90 m |
| -------- | --: | ----: | -----: | -----: | ----: | -----: | -------: | ----: |
| None     | 259 | 5.081 | −0.076 | 18.979 | 0.035 | 1.1012 |    0.079 | 0.198 |
| 39       |  91 | 5.782 |  0.021 | 18.975 | 0.039 | 1.1035 |    0.089 | 0.191 |
| 40       |  83 | 5.164 | −0.047 | 18.966 | 0.032 | 1.1008 |    0.082 | 0.203 |
| 41       |  85 | 4.566 | −0.106 | 18.964 | 0.051 | 1.1037 |    0.086 | 0.242 |

For the separate bridge study centred on the four cap axes (649639.580, 6862845.079) and rotated 4.62° east of grid north, the same first-row transform gives a heading of +5.203° and position (−24.272, 18.979, 70.778) m. Avoid mixing these coordinates with the older map origin. The printed precision supports replication. The point residuals and strip-to-strip variation give a more useful guide to uncertainty.

## Inspect the study in 3D

The reconstruction of this particular casting uses the [photographic inventory](../../renommee.md). The five views used to adjust the contours give intersection-over-union of 91.6%, 91.0%, 90.2%, 87.6% and 92.7%. Additional view 48, excluded from volume reconstruction and contour optimization, gives 89.9%. Points in the overlay always show through the mesh to expose survey coverage. A nearest-vertex distance is one-way. It leaves the lower half almost untested. The mouth, gripping fingers, leg silhouettes, opening beneath the belly and contacts with the base still need work. The asset is excluded from the walking scene.

From the repository root after installing the project dependencies, NumPy, SciPy and Chrome, run

```sh
p=research/bridge-survey/southwest
python "$p/fit.py" "$p/pegasus36000.glb" --export .test/survey-sw.json
node "$p/bundle.mjs"
node "$p/test.mjs"
```

The output is `.test/Paris-1925-Laser-Study.html`. The viewer draws on changes to the view. The browser test opens it without a server, exercises all three modes, drags the sculpture and checks that reset restores the same pixels across four viewport sizes. Each held-out run starts with a new heading search. Pooling its 259 out-of-sample distances gives a median of 8.8 cm. A narrower heading initialization gave 8.7 cm.
