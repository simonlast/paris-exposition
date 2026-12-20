# Pont des Invalides · Léon's camera and the west gallery

Run `python ../leon.py` from this directory with Python, NumPy and SciPy. Tested with Python 3.14, NumPy 2.5.5 and SciPy 1.18.1. The four CSVs use the shared projection in `../optics.py`. It prints the fits, withheld errors, gallery intersections, passage check and sensitivity tests. No downloads or renderer required.

## Evidence and conventions

- [Auguste Léon, A73764X, 12 May 1925](https://collections.albert-kahn.hauts-de-seine.fr/document/l-exposition-des-arts-decoratifs-rue-des-boutiques-sur-le-pont-alexandre-iii-boutiques-sur-le-pont/617a7a42cf8b8968b337dafa), Musée départemental Albert-Kahn. 2560 × 1899, SHA-256 `3c24f480cd911d965cc587ee3953339ba94476318ef799a40a0245c6a2776a38`.
- [Agence Rol 100132, 21 April 1925](https://gallica.bnf.fr/ark:/12148/btv1b53145086f), BnF, 8470 × 6167, SHA-256 `e6857a2e5bd57b6328fe8d31ac70de9aa94a8019ca2b531e094a4eee558cdde2`. Both scans use rightward u and downward v from the native top left.
- [IGN LiDAR HD](https://www.data.gouv.fr/datasets/nuages-de-points-lidar-hd), [Licence Ouverte 2.0](https://www.etalab.gouv.fr/licence-ouverte-open-licence/), [Paris tile](https://open-lidar-data.s3.eu-central-1.amazonaws.com/data/FR/IGN/Lidar_2021/copc/LHD_FXX_0649_6863_PTS_O_LAMB93_IGN69.copc.laz), March 2023. Use the common four-cap frame in metres. Subtract Lambert 93 E 649639.580 and N 6862845.079, set a = 4.62°, X = ΔE cos a − ΔN sin a, Z = −ΔE sin a − ΔN cos a and Y = IGN69 − 35.02. The NW, NE, SW and SE cap centres in X,Z are (−24.19,−65.56), (24.21,−70.76), (−24.20,70.74), (24.18,65.58). Only SW and SE appear in this scan.
- Camera angles are degrees, using Three.js Euler (pitch, −yaw, roll) in YXZ order. The vertical principal point offset is a fraction of full height, twice that value in projection element 9. No horizontal shift or distortion is fitted.

## Fitting the western view

The two cap centres in `controls.csv` approximate the middle of the upper projecting lips. The nominal cap level +17.55 m is the modern surface. Fit these two points and the seven highest globe **centres** south of the centre shield in `lamps.csv`. Estimate the bulb centre midway across the widest part of its glass. The metal tip and shaft below it pick up different rows. Use robust least squares with residuals divided by 4,6 horizontal and vertical pixels at caps, 3,4 at lamps. Use weak priors on pitch and roll with 2° scale and on free eye height with centre 1.57 m and scale 0.32 m.

The [1900 plan](https://www.archives-nationales.culture.gouv.fr/archives-la-loupe/le-pont-alexandre-iii-raconte-par-les-archives) and the companion Rol survey supply the lamp interval pattern. Use X −20.15, Z 2.145 + 3.627 × index and globe height 4.05 m above paving. Station levels are approximate median cloud heights within 0.58 m of X −19, 1.25 m of Z, and 0.25 < Y < 1.30. The top glass centres are hard to place to better than a few pixels. For a repeatable secondary check, take the bright shell **below** the dark lamp foot. In 19 × 13 pixel patches centred on the rounded shell coordinates, blur luminance by Gaussian σ 1.3 px, subtract 80% of local peak, clamp negatives to zero and take the weighted centroid. Assume +0.85 m above paving. The height is estimated from the roughly 0.3 m separation from the iron seating and checked on this same image. The shell heights are diagnostic, with limited independence.

The eastern walkway trial fixes X −225 and Y 1.72 near the eastern edge of the simulated Pont des Invalides. It gives **Z 38.436, yaw 90.278°, pitch −0.041°, roll +0.302°, vertical FOV 22.280°, shift −0.00684**. The freely fitted camera moves to X −221.06, Y 1.58, Z 38.86, outside the current bridge. Site, focal length and eye height are correlated. Treat the walkway as a staging constraint. The modern survey and existing simulation use different axes and elevations. Switching just the camera would invalidate old tests and misalign the bridge.

| Native RMS in u, v pixels | Fitted caps | Fitted globes | Two held globes | Nine shell centres |
| ------------------------- | ----------- | ------------- | --------------- | ------------------ |
| Eastern walkway           | 0.23, 0.88  | 1.11, 0.64    | 1.34, 0.62      | 0.52, 0.74         |
| Walkway at zero roll      | 1.00, 3.87  | 1.12, 2.12    | 1.36, 4.46      | 0.56, 2.21         |
| Free                      | 0.15, 0.69  | 1.08, 0.68    | 1.00, 0.44      | 0.44, 0.67         |

Alternating lamp omissions yield held errors of 0.52, 0.84 and 1.49, 0.54 px. Omitting SE makes it miss by **20.7 px** horizontally. This far cap is the only strong control across the bridge. The eastern lamp row is hidden. The held SW ornate lamp misses by −1.5,+4.2 px at the finial and −2.3,−1.2 px at its bedding. The SW base of the gilding misses by 1.8 px vertically. These checks depend on approximated site landmarks.

## Intersecting the gallery rays

`gallery.csv` records separate observations outside both camera fits. Use the upper edge of the pier crests, the dark line across the centre arch, both outer tips of the south cornice, the ends of its horizontal soffit and the two turns into the sloped soffit. The right turn and soffit in Rol are partially obscured. Intersect each pair of rays in plan and independently read Y on both rays. Positions along the gallery are approximate.

| West gallery feature       |          Z m |  Y, Léon m |   Y, Rol m |
| -------------------------- | -----------: | ---------: | ---------: |
| Central lamp band midpoint |         2.27 |      10.60 |      10.57 |
| South pier 1               |        11.99 |      10.19 |      10.28 |
| South pier 2               |        22.41 |       9.15 |       9.18 |
| South pier 3               |        32.65 |       8.25 |       8.33 |
| South pier 4               |        43.06 |       7.34 |       7.39 |
| South cornice tips         | 47.15, 52.42 | 7.83, 7.90 | 7.73, 7.65 |

The four southern cap points cluster at X −14.0. The south opening centre lies between Z 49.79 and 49.93 by three independent spans. Tip, soffit and spring widths are 5.27, 4.05 and 8.41 m. Keep its existing approximate Z 49.875. Reconsider the **central arch position, smaller equal pier spacings and descending upper decoration together**. The fall of roughly 2.9 m in 31 m greatly exceeds the paving fall. Do not tilt the whole deck to force a match. The inferred forward lip X −14.5 to −14.8 and the south spring Y discrepancies up to 0.32 m still need scrutiny. The temporary shop roof may hide a different reference surface in one view.

The script embeds the companion 751 globe and shoe solutions, plus an earlier estimate, and shares projection code with the Rol fit. From −2.36° to −2.44° fitted Rol roll the maximum paired lamp Y discrepancy stays close to 0.10 m at X around −20.15. Those lamps share fitting controls. Even a ±0.25° perturbation of just Rol roll leaves a 2.83–2.95 m south pier drop. Perturbing Léon lamp heights by ±0.20 m moves its fitted roll to 0.18–0.42°. In 200 deterministic trials, adding independent uniform noise up to each fitting weight, and up to 4 px Léon and 16 px Rol at the gallery marks, yields 5th–95th percentiles of 2.06–2.47 m for central Z and 49.68–49.90 m for south lip Z. These ranges exclude systematic error, including a wrong station pitch or incorrect identification of a crest.

## Independent southwest passage check

`passage.csv` samples the dark inner opening every five columns from u 1795 to 1915, excluding 1855 and 1860 at the pole. Take the first row below luminance 62 in rows 990–1094 after Gaussian σ 1.6 px on the 8-bit greyscale scan. At assumed face X −24.1 the fitted circle has centre Z 63.55, spring Y −4.42, radius 2.77 and crown Y −1.66. At X −23.85 centre Z becomes 63.58. The trial section X −23.65 gives centre Z 63.60, spring Y −4.44, radius 2.77 and crown Y −1.67. The plane is imposed here. The observations alone cannot fix the face depth. The samples follow the visible shadow, which may sit inside the physical reveal. Changing threshold between 52 and 72 gives radii 2.63–2.81 and crowns −1.68 to −1.62. Blur, obliquity and recognition of the exact stone edge matter. Hold the radius and centre provisional.
