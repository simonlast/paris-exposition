# How the southwest passage receives light

The photograph fixes the form of the opening, sunlight on the reveal and relative brightness. It does not measure stone reflectance or establish how the vault was built behind the projecting courses. The straight, smooth section used to compute diffuse transfer is an approximation to the detailed model.

## From a curved wall to one texture

The [offline calculation](../../../tools/vault.mjs) divides a straight 16 m section into 40 slices. In each slice four patches climb the left foot, 24 follow the semicircle, four go down the right foot and 16 return along the floor. The associated matrix has 1,920 × 1,920 entries. Do not send it to the browser.

Each receiver integrates the solid angle of the sky visible through the arch. Separately, intersect three parallel solar beams with the opening, using the walking, Rol and Léon directions. Sum seven orders of diffuse reflection. Keep the direct solar component out of the stored response. The live shadow maps own sunlight and the detailed model supplies normals, surface colour and specular response.

The lower hemisphere sees the finite quay. For a point at depth *d* and height *y*, an opening height *ty* on the ray corresponds to an exterior run of *dt/(1−t)*. Clip each opening strip to the two slanted edges, the last riser and the vault. Integrate projected solid angle along the strip, sampling the local sky fraction in 32 subdivisions and taking the full solar cosine on the open paving. Use a diffuse reflectance of 0.39, as for the interior floor. Feed this light into the same exchange matrix as the direct sources. A horizontal floor receives it only through other patches.

The [shared plan](../../../src/archive/surveys/bridgeSurvey.ts) supplies the projected perimeter. Flattening the shallow dip and omitting local cast shadows from the exterior source are approximations. The ideal cavity must be symmetric before adding the skewed apron. The actual floor must still dim with distance. Refining both strip directions must change each transfer coefficient by less than 0.0002.

In the straight convex section, pairs see one another. The midpoint approximation overestimated exchange across the common floor and wall edge. It allocated more than 100% of the available energy in 112 rows. The integrated perpendicular-rectangle expression restores reciprocity at that corner. The offline checks include the total flux through the opening, a second integration at finer resolution, convergence, energy conservation, symmetry and byte comparison with the stored field.

The runtime cost is one bilinear sample for the affected material inside the opening. The field is 7,680 bytes before encoding. Squaring each sampled channel recovers darker values with greater precision. Sample the sky channel and interpolate the three reflected solar contributions by sun elevation. In the transition regions blend back to the existing local daylight estimate. Model contact separately at the foot and around the post. The straight section neglects occlusion by the small ribs, light from the far mouth and reflection from neighbouring buildings. Floor and lining reflectances and the relative tint of the sky are estimates. Only the southwest doorway uses this table.

## Independent tests

Run from the repository root using the same installed Python environment as the stone scorer.

```sh
node tools/vault.mjs --check
npm run compare -- --west
.venv/bin/python research/bridge-survey/portal/judge.py .test/comparisons/751-stone.png
.venv/bin/python research/bridge-survey/portal/stripes.py .test/comparisons/mouth.jpg
.venv/bin/python research/bridge-survey/portal/shadow.py .test/comparisons
```

Run `node tools/vault.mjs` after intentionally changing the light directions, section or integration. The test with the check flag never rewrites the reference.

The [inner-wall test](stripes.md) looks for a pattern at the spacing predicted by the local shadow map. A different alias occurs near the sampling limit on the flat face of the plinth. The plinth test searches the high-frequency part of its spectrum for a concentrated peak. The floor test measures a different phenomenon, the transition from sun to shade. At the summer walking pose it spans roughly 1.7 pixels. A projected solar disc accounts for around one pixel even before filtering, rib relief and JPEG quantisation. Depth-based contact shading contributes little to this edge. Judge the brightness of the surrounding paving separately from edge sharpness.

The angular bias used in L6 and L8 removed the repeating pattern on the inner wall but left the crosshatch on the lit plinth. L3 fixed both by accident because an anisotropic projection changed the angles. The replacement computes the actual filter footprint on the plane using the two light axes, texel width and offsets of the four taps. Verify both faces before accepting a shadow adjustment.

Only the upper sky through the western opening contributes. The approximation omits reflected light from exterior paving. The floor and plinth tolerances in the image checks are local empirical thresholds on the test hardware. They are intended to catch a regression in image quality and should not be interpreted as historic measurements.
