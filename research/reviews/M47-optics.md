# Why the glass still looks drawn

Measured on the M46 geometry with the calibrated A47152S view. All trials use the same triangles and pose. The visual question is whether light reveals the cuts from several directions. Correlation at a single pose rewards a painted highlight in the right place too.

## Reproduction

Run from the repository root with Chrome, Node 24 and the existing Python measurement environment. The test starts isolated Vite servers, asserts that each change still finds its intended shader, then renders the five views from every variant. The variants are confined to the test.

```sh
node tests/lightStudy.mjs
.venv/bin/python research/pomone-score.py --layers .test/light/{stock,flat,noGain,plain,untoned}/detail.png
.test/blender/env/bin/python tools/blender/pomone.py
.venv/bin/python research/pomone-score.py --layers .test/blender/pomone-{faces,authored}.png
```

See the [Blender setup](../../tools/blender/README.md). The measurement script reports three spatial scales in centimetres. Compare the entire transom and the small group above the first O separately. Both exposures helped trace the model, so these are fit checks.

| Material or camera change | Whole at 1.4 / 3.2 / 7 cm | Small group at 1.4 / 3.2 / 7 cm |
| --- | --- | --- |
| M46 | .218 / .347 / .451 | .644 / .798 / .771 |
| Constant base colour | .135 / .248 / .387 | .168 / .375 / .203 |
| Remove custom specular and scatter adjustments | .249 / .384 / .460 | .670 / .817 / .761 |
| Both changes | .163 / .270 / .372 | −.231 / −.055 / −.276 |
| Remove the print curve only | .217 / .347 / .450 | .645 / .799 / .770 |

The small group's pattern almost disappears when both material effects are removed. The ridge colour here can be four times the linear base value of the trough. A custom function of reflected elevation multiplies sky reflection by up to 7.23, in addition to another 1.13 factor on the mosaic, and adds a pale scatter term. Removing that function improves much of the fixed view but leaves it looking flatter. The change in base colour affects the scores far more than changing the display curve. This does not tell us what fraction of the real pattern was tinted glass.

## Camera response

At the diagonal walk the 1st, 50th and 99th percentiles of display RGB luma were 15/111/217 in the shipped view, 20/110/214 with the custom curve disabled, 11/121/186 with Three's AgX and 2/96/208 with Three's Neutral. Exposure was fixed throughout. On DELZA, AgX moved the median from 83 to 97 and gave a paler sign. The lettering still had the same silhouette and reflection. These checks measure the response at a fixed gain. A choice of display transform also needs exposure matching and movement tests.

## Independent light transport

The Cycles scene uses the assembled transom mesh and lettering. A bright upper hemisphere transitions to a dark lower field, with a common neutral opaque base, roughness .073 and an interface of IOR 1.5. Compare the two renders with the geometry normals and with our authored normals. The test omits the building, backing, nearby blockers, colour data and light transmission. It isolates how these surfaces catch light in one diagnostic environment. It cannot establish the historical glass construction or the final appearance.

The ridges go dark under this light. In the small group the scores are −.064/−.015/−.228 with geometric normals and .055/.172/−.013 with authored normals. The engraved effect is still visible. A different renderer alone will not give us the bright crescent. Check the cross sections, backing and the incident environment before adding more strokes.

## Next experiment

A local reflection trial reusing the entrance cube and the two-interface dielectric approximation scored .240/.377/.473 across the field. It gave .677/.813/.776 at the small group. The moving shadow and the end of MARCHÉ were clearer from the side. Another reader found the small ridges flat and POMONE hard to read on approach. Withhold it until the reflection works through the full approach, including the limits of the cube capture, detours to other plates and a return at the same eye position.

## Walking focus

`node tests/focusStudy.mjs` renders three fixed viewpoints through a pinhole and through 3 mm and 12 mm openings. Each finite aperture averages 32 shifted views converging at a common plane. The offline test samples the resolved image, linearizes the sRGB display values and averages them after the display curve. This is an approximation for judging relative blur and silhouette changes, with no effect on live performance.

At 1925 × 1246 and vertical field of view 55°, the focal length in pixels is about 1197. For opening diameter D in metres, focus distance s and object distance z along the camera axis, the diameter in pixels is approximately 1197 D |1/z − 1/s|. With D = .003, a distant object spans a blur diameter of 2.48 pixels with the near-window setting of 1.45 m, .60 pixels down the avenue focused at 6 m and .14 pixels looking over the railing focused at 25 m. The 12 mm trial made the distant lamp visibly soft. The user chose to keep the walk sharp. The distant river edge and the thin skyline remain conspicuous even with the wider aperture.
