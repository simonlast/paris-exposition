# Rol 751 camera study

Run `python ../rol.py` with NumPy and SciPy. The script reads three small CSV files in this directory, works offline and uses no renderer. Rows are measurements and estimates for an experimental survey frame. Applying the camera to the current scene without moving the bridge, landings and portal would invalidate the comparison.

## Reference frame

- [Agence Rol 100132, 21 April 1925](https://gallica.bnf.fr/ark:/12148/btv1b53145086f), full 8470 × 6167 scan, SHA-256 `e6857a2e5bd57b6328fe8d31ac70de9aa94a8019ca2b531e094a4eee558cdde2`. Pixel (u,v) is measured from upper left, rightward and downward.
- [IGN LiDAR HD](https://www.data.gouv.fr/datasets/nuages-de-points-lidar-hd), [Licence Ouverte 2.0](https://www.etalab.gouv.fr/licence-ouverte-open-licence/), 3 March 2023 from GPS timestamps. [Paris COPC tile](https://open-lidar-data.s3.eu-central-1.amazonaws.com/data/FR/IGN/Lidar_2021/copc/LHD_FXX_0649_6863_PTS_O_LAMB93_IGN69.copc.laz) via [Open LiDAR Data](https://github.com/flai-ai/open-lidar-data).
- Metres, right-handed. Subtract the four-cornice centroid E 649639.580, N 6862845.079 in Lambert 93. With a = 4.62° east of grid north, x = ΔE cos a − ΔN sin a and z = −ΔE sin a − ΔN cos a. Set y to IGN69 elevation minus 35.02 m. The calibrated eye y is absolute within this frame.
- Camera angles in degrees. In Three.js apply Euler (pitch, −yaw, roll) in YXZ order. Set projection matrix element 9 to twice the shift, a fraction of image height. Horizontal principal point is centred. Vertical field of view applies to the entire scan. No lens distortion model.

## Controls

`controls.csv` contains ten fit points and five held out. The weight column divides each residual in pixels before robust least squares. Larger values allow greater uncertainty. Weights and weak priors on eye height, pitch and roll are modelling choices. Upper cornice centres use the midpoint of trimmed plan extrema of returns at elevations 51–53 m. Other landmarks combine cloud clusters and visual axes. Aerial coverage misses finials and undersides. The NE wing is an envelope, the gate ground point is approximate, and a lamp's apparent bedding centre can shift in perspective. The 2023 features may differ from their 1925 forms.

`lamps.csv` runs along the west side from north to south. The [1900 deck plan](https://www.archives-nationales.culture.gouv.fr/archives-la-loupe/le-pont-alexandre-iii-raconte-par-les-archives) supplies the interval pattern. A regularized survey estimate places ordinary lamps at x −20.15 and z 2.145 + 3.627 × index. The sparse returns suggest some lateral drift, so these positions are conditional. Local paving heights use median returns at |x + 19| < 0.58 m, within 1.25 m of each station in z and 0.25 < y < 1.30 m.

Each globe mark is midway between the outer edges of the highest glass bulb at its widest row. The shoe mark is the centre of the dark metal foot where it meets the bedding plate above the railing. The lower gilded ornament, finial tip and smaller lateral bulbs are different landmarks. A foreground sculpture obscures the shoe at −1.5. The assumed offsets above paving, 4.05 m and 1.17 m respectively, are estimates from a preliminary resection checked against modern return heights. These shared estimates limit independence of the validation. Fit the camera to the globes and ten fixed controls. Keep the shoes, five north-bank landmarks and additional vertical lines out of that fit. The alternating checks refit while dropping every other globe, retaining the fixed controls.

## Findings

| Fit                                        | Globe RMS u,v px | Shoe RMS u,v px | North-bank RMS u,v px |
| ------------------------------------------ | ---------------: | --------------: | --------------------: |
| All 14 globe centres                       |       8.72, 3.91 |      8.86, 3.25 |           19.30, 9.75 |
| Roll fixed at zero                         |     14.36, 10.37 |    15.07, 12.60 |          12.89, 39.23 |
| 13 paired globes                           |       8.76, 4.01 |      8.75, 3.33 |           19.31, 9.89 |
| 13 paired shoes                            |       9.39, 4.15 |      7.98, 3.33 |           19.81, 8.76 |
| Deliberate error using shoe u with globe v |      15.80, 3.84 |     17.47, 3.80 |          17.61, 11.37 |

The primary fit gives (x, y, z) = (−44.878751, 1.345301, 82.690398), yaw 24.658589°, pitch −0.444438°, roll −2.441387°, vertical field 39.746516° and shift −0.030237. With roll fixed at zero the eye drops to 0.38 m. The alternating held globe errors are 15.14, 4.14 px and 8.61, 4.68 px. The held ball and stair break are each within seven pixels in two dimensions. The less certain landing point misses horizontally by 37 px. These are residuals on one scan, not uncertainty bounds.

The projected world vertical predicts a 25.46 px rightward drift from the nearest ordinary globe to its shoe, against 26 px measured. The 13 paired drifts have RMS error 3.68 px. Drift is generally overpredicted at the distant end. In `verticals.csv` the southwest ornate standard shifts 52 px against 46.63 predicted, the projecting masonry corner 55 against 52.86 and the temporary white post just 35 against 49.19. The last post may lean and its lower edge is blurred. Several lines support a negative roll of roughly two degrees. The differences provide reason to avoid forcing centimetre alignment by adjusting individual objects.

## Passage profile

Run `python ../passage.py` and `python ../overlay.py`. Open `.test/rol-passage.svg` from the repository root. The SVG includes the original 751 photograph. Dashed orange traces project the M16 neutral joint geometry with the M16 camera. Green traces use the measured cross section and revised Rol pose. Both are geometric constructions. Neither trace includes the rounded face relief or hidden-surface removal. Cream dots show the measurements. The six yellow dots span the crown to approximately 116°, the farthest readable section before occlusion. These were withheld from estimating the curve.

At X −24.1 m, eleven visible seams give 0.401 m vertical pitch at both a fixed image column and the projecting corner. A 20 cm shift of the assumed face changes the result by about 4 mm. The bottom joint is around Y −4.74 m and the modern landing is near −6.0 m, leaving about 1.26 m for the plinth. Changing only the lamp X assumption to −20.15 − 0.024 times its station index changes pitch by less than 1 mm. This is a sensitivity test within the selected camera model.

The visible front step measures about 50–56 native pixels. At this corner a quarter metre produces that span. Assuming a face at X −23.85 m gives the following radial errors in the inferred plane.

| Cross section | Fit RMS, first 15 points | Withheld RMS, last 6 |
| ------------- | -----------------------: | -------------------: |
| Circle        |                  1.39 cm |              3.38 cm |
| Ellipse       |                  1.26 cm |              9.32 cm |

All six withheld measurements lie inside the circle. Allow for systematic bias. The inferred spring is about 10 cm below a horizontal joint. The narrow central strip breaks the pattern of regular angles. The previous count of 21 divisions is unsupported and the exact number remains open.

The [Léon picks](../leon/passage.csv) offer a second check. Fit the effective opening depth by comparing the Rol circle with alternating Léon rays. This estimates X −23.65 m, Z 63.60 m, spring Y −4.50 m and radius 2.87 m. On the other eleven samples, radial RMS falls from 11.7 to 5.8 cm. The samples are interleaved along a blurred boundary and share camera errors. The shadow falls inside the stone roll. Applying the entire apparent 45 cm offset to a square return would project a 101 px step, nearly twice what is visible. Resolve the remaining depth from the roll, edge shadow and camera uncertainty before rebuilding the wall.
