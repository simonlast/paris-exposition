# Southwest passage · isolated model

The [whole-bridge camera solution](../README.md) changes the inferred sizes of both landings, their lights, the deck and the masonry. This study tests the new section in that frame before changing the walking scene. It loads the existing limestone scans, sun model, renderer contact pass and masonry generator. Four views use one 3D mesh. No photograph is loaded into the material.

## Repeat the tests

Run these from the repository root after installing the project dependencies and Chrome. The image tests require Python 3.11+, Pillow, SciPy and NumPy. The capture creates its own local development server and closes it after rendering. All outputs are under `.test/passage/`.

```sh
p=research/bridge-survey/portal
node "$p/geometry.mjs"
python "$p/check.py"
node "$p/capture.mjs"
python "$p/judge.py" .test/passage/rol.png
node "$p/review.mjs"
```

Open `.test/passage/Pont-Alexandre-III-Section.html` locally. The final command embeds the two source plates and four captures and tests switching, dragging, arrow keys, image size and layout at 1440, 390 and 320 CSS pixels. To inspect lighting separately run `node "$p/capture.mjs" .test/hours sun-14 sun-14.8 sun-15.15 sun-16`. Times are estimates in UTC for day 111. The reverse test reflects the sun direction across the transverse plane. It is a diagnostic lighting direction.

## Geometry and evidence

[Stations](stations.csv) progress from the lower left seam to the last readable right-hand cut. Image coordinates refer to the half-size crop at native (6520,2960) on [Rol 751](../rol/README.md). Add twice the recorded u and v to that origin. The local returns are measured at the effective opening plane X −23.647, with the outer grooves near −23.87. Projected step estimates across twelve levels span 20.7–25.1 cm. The selected 22.4 cm leaves approximately 46 cm between the shoulder and jamb at the foot.

Three lower seams finish nearly horizontally. Eight course joints then turn toward the arch. The [thin fillet](strip.csv) varies from about 9 to 14 cm wide. The right-hand arc disappears behind the plate edge. Its hidden continuation and the count beyond the last visible joint are estimates. The turned balusters use nine centres about 25 cm apart over the first bay. The square inner support is visible only in part. Neither its buried base nor its upper bearing is resolved.

The mesh uses one draw for the stone, with additional passes for the shadow and contact shading. The drawing stops at 16 m depth. The empty far opening in the [Léon view](../leon/README.md) and the blue area outside the left pier expose the omitted adjoining structure. No claim about final lighting or frame rate follows from this small isolated render.

## Review

[The image checks](judge.md) were fixed before assessing the first render. They measure agreement on 148 samples and eight light patches in Rol. Many belong to the same shape used during construction, so this is a registration diagnostic. Use the second photograph, physical probes, other angles and independent judges as separate evidence.

| Trial | Course RMS | Corner RMS | Light ratio RMS | Principal finding                                                                     |
| ----- | ---------: | ---------: | --------------: | ------------------------------------------------------------------------------------- |
| A     |     5.3 px |     8.3 px |           0.224 | Regularized inner angles and the first rebate missed the photographed turn.           |
| C     |     1.3 px |    12.4 px |           0.247 | The outward roll moved the corner in the wrong direction.                             |
| D     |     1.3 px |     1.5 px |           0.114 | Returning the moulding inward fixed the corner. A crack remained beneath the cornice. |
| F     |     1.3 px |     1.5 px |           0.071 | Light improved. Additional rays found openings under the rail and in the inner foot.  |
| I     |     1.3 px |     1.5 px |           0.071 | All 593 local probes passed at 31,376 triangles. No winding or normal failures.       |

Independent technical and aesthetic ratings were 2.7–2.8 and 2.2–2.4 for C, 3.0–3.1 and 2.3–2.7 for D, then 3.1–3.2 and 2.8–3.0 for F. The two final reviews of I gave 3.1/2.9 and 3.2/3.0. The base scores 1/4. The fan grooves, exterior boundaries and registration proxy score 2/4. The support, crown cuts, floor and contact at the foot need review once the abutment is continuous. The section has not passed visual acceptance.
