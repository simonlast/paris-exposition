# Rol 751 · outer courses of the southwest passage

From the repository root, point the commands at this directory. The Node check uses the existing Three.js dependency and a TypeScript-capable Node. The image comparison uses Pillow, NumPy and SciPy. Supply one or more lossless crops from the western comparison run.

```sh
dir=research/bridge-survey/portal/courses
render=.test/comparisons
npm run compare -- --west
node "$dir/camera.mjs"
.venv/bin/python "$dir/bands.py" "$render/751-stone.png"
.venv/bin/python "$dir/bed.py" "$render/751-stone.png"
.venv/bin/python "$dir/vertical.py" "$render/751-stone.png"
.venv/bin/python "$dir/joints.py" public/photos/full/751.jpg "$render/751-stone.png"
.venv/bin/python "$dir/inner/score.py" "$render/751-stone.png"
```

The reference is the repository's 8470 × 6167 Agence Rol 751 scan. The crop starts at native (6520,2960) and spans 1950 × 2040. A 975 × 1020 export is also valid. A JPEG comparison sheet, viewport screenshot or separately framed enlargement is unsuitable. The frozen homogeneous projection in P.json maps passage-local metres to native pixel edges. The camera check verifies it against the registered camera including roll and lens shift and the actual portal transform. A changed camera needs a new baseline.

## Measurement

The straight courses numbered 2 through 9 from the bottom each have a 405.6 mm pitch. Sample local x from −5.06 to −3.58 m and 80 elevations from 92% to 6% of each course measured upward. Hold the reference shape fixed, with 84 mm relief on a 224 mm step. Each of ten bins averages eight row medians. Report their medians across courses. Coordinates in the table are vertical millimetres below a course's top. Values are Pillow L on a 0–255 display scale.

| Source | 48 | 83 | 119 | 154 | 189 | 225 | 260 | 295 | 330 | 366 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Rol | 164 | 151 | 150 | 166 | 188 | 200 | 205 | 201 | 189 | 146 |
| M30 | 163 | 168 | 170 | 169 | 168 | 163 | 155 | 144 | 129 | 101 |

The lower pair at 260 and 295 mm minus the upper pair at 83 and 119 mm gives +50.1 in the photograph and −20.4 in M30. All eight courses agree in sign in each image. The centred RMS subtracts the mean signed error across the ten bands. It measures profile shape while ignoring a constant offset in display gray. Inspect absolute brightness separately. Lateral SD is the median within-row brightness deviation. It includes print grain and joint contrast.

For a phase check, find the darkest smoothed cross-section within ±40 native pixels of each projected bed. The Rol offsets span −2 to +2 px, M30 −2 to −1 px. Shifting each row by interpolated bed offsets retains the reversal. These shifts are diagnostic only and do not enter the fixed score. Repeating on a half-size Lanczos reduction of the source changed each rounded band by at most one level.

## Light and limits

The local sun vector for the estimated Rol lighting is (+.394,+.567,+.723). At x = −4.32 m the M30 portal intercepts none of 80 rays from the band centres toward the sun. Only the portal is tested. With the unperturbed interpolated mesh normals, the upper pair receives about .99 direct diffuse and the lower about .65 per unit albedo in linear luminance. The hemisphere contributes about .17 to both. A hypothetical Lambertian apron of reflectance .29 under the same light adds at most about .064 above and .116 below for an unobstructed infinite lower hemisphere. These terms omit environment reflections, surface detail, existing shader fill, other scene blockers and display transforms. They cannot be read as percentages of the scan's brightness.

The modeled slope favors direct light above. Ordinary paving bounce alone is unlikely to reverse it. The register of the darker shelf and the sharp light streaks across it make differential stone weathering worth testing. Neither its chemistry nor the exact exposure is established. Check the nearby returns, joint visibility and the walk under a second solar direction. Keep the independent edge and falloff checks.

For the surveyed joints see the [outer projection](cheek.md) and [four inner planes](inner/inner.md). All three diagnostics use different samples of the same fitting image. Check contrast and geometry from the side and under the summer sun before judging the result.

The horizontal plinth joint is nearly flush with the two chamfers. `bed.py` follows its projection for 174 half-size columns. Subtract the darkest level within two rows from the mean six rows above and below. Report the median, p95, change between adjacent columns and count over 15 levels. Isolated high values indicate aliasing that the much longer course probes miss.

At sixty points along the upright joint, `vertical.py` compares the peak in a seven-column window with the two flanks. A wide join can agree near the toe yet look too light on average. The maximum is sensitive to film blur. Use the three height ranges and inspect the shoulder in the side view before changing the profile.
