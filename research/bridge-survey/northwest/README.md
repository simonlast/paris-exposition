# NW installed group · initial metric sculpt

The northwestern pylon stands downstream on the right bank. The [French Ministry of Culture](https://pop.culture.gouv.fr/notice/memoire/AP22R000729) and [Petit Palais PPS3254](https://www.parismuseescollections.paris.fr/fr/petit-palais/oeuvres/la-renommee-des-sciences) identify Emmanuel Frémiet’s *La Renommée des Sciences*. Six CC0 photographs of the wax-and-metal maquette (Paris Musées, before 1900) give useful anatomical context. Its short torch, disposition of the wings and lower mass differ from the installed work. This study follows the installed horse, upturned hand with spray, second arm holding the rein, tilted wings, equine head and flexed legs.

## Sources and geometry

* Rol 751, 21 April 1925. Native 8470 × 6167 control window starts at (1410,1540), width 405, height 395. Retain the photograph's actual sky, native blur and partial base occlusion. Compare the full silhouette at several thresholds. The image is in public/photos/full/751.jpg.
* Installed detail by Thesupermat, [010](https://commons.wikimedia.org/wiki/File:Paris_-_Pont_Alexandre_III_-_PA00088798_-_2015_-_010.jpg) and [011](https://commons.wikimedia.org/wiki/File:Paris_-_Pont_Alexandre_III_-_PA00088798_-_2015_-_011.jpg), CC BY-SA 4.0. For the diagnostic they are 11 and 12, 4752 × 3168, EXIF 19 October 2014. The two cameras see the same flank of the horse with little angular separation. Use the reverse [7](https://commons.wikimedia.org/wiki/File:La_Renomm%C3%A9e_des_sciences_1.jpg) to disambiguate the open jaw, underside of the raised hoof, rein and sleeve. Photographs are comparison inputs only. No photographic texture or colour sample is applied to the geometry.
* [IGN LiDAR HD](https://www.data.gouv.fr/datasets/nuages-de-points-lidar-hd), Licence Ouverte 2.0. [0649 6863 tile](https://open-lidar-data.s3.eu-central-1.amazonaws.com/data/FR/IGN/Lidar_2021/copc/LHD_FXX_0649_6863_PTS_O_LAMB93_IGN69.copc.laz). Three aerial strips, March 2023. Select returns above 54.85 m IGN69 within 6.8 m horizontally of E 649620.75, N 6862912.38. 184 returns. The highest sample at 58.99 m is 4.98 m above the seat, with no guarantee of a direct hit on the highest feather or leaf. Full-scale metres, bridge axes at 4.62°, common base centre (−24.194,18.99,−65.562). Survey points and camera placements stay fixed across all variants.

## Building and checking

The horse and the figure use signed-distance volumes sampled at 17 and 13.6 mm, with smaller cast parts modelled as swept closed sections. The procedural source lives in form.py and anatomy.py. Positive X points east across the structure and positive Z toward the Left Bank. The same metric form serves every lens. The main and river meshes share quantized signed 16-bit positions with a 5.25 m scale and normalized signed byte shading normals. The reflected wing reuses the near edges, sweep and rib axis with a compact turned section. Direct simplification of separate feathers created open gaps, so keep the reduced section for the reflection. Geometry from the near shell is never displayed alongside the far one.

The contact check starts at all parts with a sample on the raised table. It walks real 3D triangle intersections and removes detached fragments from the decimated mesh. Reverse-wound coincident triangles from edge collapses are removed in pairs. Many parts are deliberately overlapping. The result is for a viewer and is unsuitable for a watertight bronze cast. The two meshes have separately measured contact, silhouette and bounds. The crown has the same material and lights as the SW sculpture, no additional light or outline.

1. Run `npm ci`. Use a local Python 3 environment with NumPy, SciPy and scikit-image. The packed study used Python 3.14, NumPy 2.5.5, SciPy 1.18.1 and scikit-image 0.26.0. These belong only to the offline build. The profile script also uses Pillow.
2. Run the offline packer from the project root. It builds both groups into a single src/kit/gilding.bin. The main and reflected NW meshes are emitted in a private temporary directory and discarded after packing.
3. Run `node --experimental-strip-types --test tests/pylon.test.mjs` for the lightweight runtime packing and physical placement tests, including the southwest survey. This does not need a Python environment.
4. Run the assembly check with `node tools/geometry.mjs`, then refresh the district lighting and reflection data on a release candidate. Compare the official pairs and keep the existing performance gates.

The full offline check from the repository root is

```sh
.venv/bin/python -m pip install numpy==2.5.5 scipy==1.18.1 scikit-image==0.26.0 pillow
PYTHON="$PWD/.venv/bin/python" node tools/gilding.mjs --check
.venv/bin/python research/bridge-survey/northwest/profile.py
```

Remove `--check` to rebuild. The loader checks the packed lengths, so review header changes explicitly after resculpting. The Python script accepts an existing output directory as its only optional argument. This saves two 405 × 395 native masks. The score is their intersection over union with the largest component under four cutoffs of 751 luminance after 0.75 px Gaussian filtering. It uses four subpixels per pixel and keeps half coverage. Coordinates cover x 22–363 and y 41–340 within the window to exclude most of the masonry. There is no screen fit. Bright gold and the low-contrast spray are ambiguous across thresholds.

| Geometry | 191 | 197 | 203 | 209 | IGN median / RMS, m |
| --- | ---: | ---: | ---: | ---: | ---: |
| Main, 47,924 triangles | .655 | .725 | .779 | .829 | .079 / .131 |
| Reflection, 9,766 triangles | .647 | .718 | .771 | .820 | .083 / .138 |

The previous 4,612-triangle generic silhouette scored about .42 at cutoff 203. The new surface errors are from 184 individual returns in nw.csv to the closest triangle, including across the underside of the overhanging wings. They test the recovered positions and scale where measured. They cannot constrain unseen anatomy, and there is no claim of an independent holdout. The routine unit tests use the closest *referenced vertex* in each level, a different and slightly stricter sampling of the model.

The common NW buffer contains 26,596 vertices. The NW addition is 585,520 bytes, including its header. Pairing both NW meshes with the existing southwest binary gives a single 1,009,076-byte download. Each mesh has four lower corners and one lower centre sample exactly at y=0. Both sit on the corresponding pylon surface. The 430 main components all touch the seat or another attached body. Six detached pieces of the reflection are culled by the packer, leaving 149. A closed cast part may touch itself along collapsed interior edges. No boundary edges, zero-area triangles or coincident face pairs remained in the packed trial.

## Why the eye uses one mesh

At the end of a long walk the pair of wings spans roughly a hundred pixels. Replacing the overlapping primaries with the low-detail folded profile makes highlights jump on most of the casting. The eye and sunlight now use the detailed mesh throughout. The river layer alone gets the reduced shape. The two meshes use separate indices on shared attributes.

Run `node tests/gildingMotion.mjs` for an actual WebGL crossing at a walkable 1.62 m eye. It approaches both former switch distances from outside the hysteresis band. At 86 m and 79.12 m the distance-switched version changed 819/4119 and 964/4712 gold pixels by an average of more than 22 intensity levels during a 2 mm movement. Keeping the full shape in the eye reduced this to 15/4092 and 16/4682 on the same paths. The test allows 3% on each step, including the longer adjacent 29 mm steps. This is a check on visible continuity. It does not measure frame pacing.

## Interpretation and open questions

A straight line through one blurred silhouette in 751 does not determine depth. An earlier pose matched three contour landmarks but placed the muzzle inside the wing. The aerial returns around (0.27,3.68,0.06), (0.19,3.67,0.17) and (0.22,3.80,−0.53) resolve the separation. The underside visible in 7 requires the lifted arm reaching the rein, an open mouth and a recessed sole with distinct heels. A shallow set of sloping recesses is supported beneath the back wing of the installed figure. The leading edge and hand are independent, with small spaces visible between the longest primary feathers. The lower wing folds rather than ending in horizontal scallops. The approximate near and reverse camera solutions are diagnostic tools. Neither replaces the archive calibration.

The sculpture is a new manual study. Individual hair locks, exact number of quills, garment folds, palm direction, shoe edge, hardware, facial expression, small ornament and arrangement of the rocks and brace remain less certain than the placement of the major masses. The curled tail crosses in front of a portion of the far raised arm in one oblique. A transfer of half a metre to clear the arm conflicts with returns at (0.84,2.12,2.01) and (0.60,1.91,2.39). Keep the cap footprints and surveyed tail until a more directly registered profile resolves it.

## Priorities for a further revision

* Establish a reverse view resection independently of the horse. Measure all visible plinth courses and the two long vanishing lines in a wider photograph if one becomes available. In the 7 estimate, the modelled cornice occludes more of the person than in the photo. Moving the statue upward or narrowing the cornice to clear the skirt would invalidate its known contact or height.
* Refine the forearm in 11 and 12 before adjusting the far hoof. In 11 the gap horizontal to the elbow near crop row 219 effectively closes. In 12 the same near carpus leaves a few pixels at row 195. Check the heel and tendon from the reverse where a well-defined triangular break is visible. Keep a clear open mouth above the rein.
* Sculpt the channels and feather roots into a continuous wing surface to reduce unnatural capsule ends where the shorter row meets the long blade. Retain the narrow open channels between leading primaries from 7. Preserve the low wing's bend in depth using both upper flank returns and the installed 11 silhouette.
* Resolve the scarf crossing, the near profile of the figure and lower standing support with an additional reverse oblique before adding small decoration. Do not copy the maquette’s torch onto the installed branch.

## Finding local errors

Pass a directory to `profile.py` for the two native masks and overlays on 751. Green traces the external casting contour. Red marks points more than three pixels inside or outside the range of silhouettes at the four thresholds. Blue marks points on the threshold-203 contour over five pixels from the casting. Enclosed holes are filled for this diagnostic only. Open sky between parts is preserved, and the bottom cut is omitted. The first two columns give median and 95th percentile distances in native pixels from the reference edge to the nearest model edge. The next two measure model departures beyond the threshold band. The last columns give missing and excess areas in pixels more than three pixels beyond that band. The local windows can overlap. Never sum them or use this as a measurement of hidden anatomy.

Use `npm run test:gilding` after building to cross the former detail switches in both directions. Use `node tests/snapshots.mjs sciencesPlate sciencesQuay sciencesStreet sciencesBack sciencesBridge` to compare the registered camera with four walking views.
