# Pomone, a test of relief and returned daylight

The earlier [control](M47-optics.md) exposed a problem with a convincing fixed image. A crest could have four times the linear base colour of its trough. Removing the vertex colours nearly erased some groups. In the new transom, the same operation leaves the main flutes bright. The response follows their physical cross sections.

## What the photographs establish

The visible cuts in [A47152S](../../public/photos/full/A47152S.jpg) and [A47153S](../../research/photographs/full/A47153S.jpg) consistently show pale flutes on a darker field. Both photographs helped fit the geometry. They have almost coincident viewpoints and differing exposures, so neither one validates movement. They cannot tell us how much light passed through the window, which glass was used or whether there was a backing. In this model a solid wall lies immediately behind the sheet. A ray through that wall into an open sky would be misleading.

## Interpretation and alternatives

The rolled sheet retains its pane tints. Each fluted cut has a single base colour. Small pale leaves, beads and cut ornaments share a second base. A byte per vertex distinguishes plain or opaque parts, fluting and pale ornament. The optical path starts at the mesh surface and ends at the nominal plane 7.034 m in local coordinates. Real crests stand up to 15 mm above it. A refracted ray at index 1.5 sets the path length. The surviving fraction is exp(−60 × path in metres). The slant factor is bounded at 1/.45 since a long grazing path could leave the next facet. The shader mixes in 37% of the geometric normal on raised faces, retaining some roll across edges.

Unscattered light can reach a rough rear plane, reflect, and refract back through the face. The entrance cube supplies both the front reflection and that wider lobe. Where total internal reflection prevents an exit the diffuse estimate remains. The estimated gallery opening from the previous study still affects the return, but on the transom it only attenuates it. The previous multiplier of up to 7.23 and additive sky term are gone from this material. Other windows retain their earlier finish. The scattering rate, normal blend, aperture angles, 14 m proxy distance, direct diffuse loss and division between diffuse and reflected light are estimates. This is a single-path approximation. It does not trace rays between individual facets or reproduce caustics.

* A single body colour across all groups recovered the large flutes but lost the separate pale sprays.
* A distant environment alone gave a strong registered fit and a dark, metallic walk. Sampling a second ray in that same environment made little difference. The local cube restored the cool reflection above ENTRÉE at steep angles.
* An unrestricted broad return lifted the midtones behind the lettering and weakened the dark centre. Inferring transmission from the whole substrate’s rolled depth also lost contrast around the heart. Keeping the old treatment on just the clear sheet made some flutes appear dark against a chalky field on approach. The selected variant keeps the common relief response, limits the dark backing’s return and uses local daylight.

## Fixed geometry controls

Run from the repository root with Chrome, Node and the existing Python environment.

```sh
node --test tests/pomoneGlazing.test.mjs
node tools/geometry.mjs
node tests/lightStudy.mjs
.venv/bin/python research/pomone-flutes.py .test/light/{stock,flat,noGain,plain}
.venv/bin/python research/pomone-score.py --layers .test/light/{stock,flat,noGain,plain}/detail.png
```

In this revision `noGain` bypasses the entire cut-glass shader. `flat` fixes the base colour while retaining optical classes and geometry. `plain` combines both changes. Use the M47 revision to reproduce the earlier study.

Project the 52 measured flutes above the first O at chart x175–272, y256–322 cm. Rectify each frame at two samples per cm, then blur at σ = 0.475 cm. Compare the central ±0.30 cm of each crest with both flanks 1.50–2.40 cm away. Average along the axis at nine positions, 10% through 90%. Each entry below gives the number with positive contrast out of 52 and the median paired difference in display luma. Large applied letters, occlusion, perspective approximation and resampling remain in these measurements. The values are not irradiance.

| Condition | Registered | Walk | Diagonal |
| --- | ---: | ---: | ---: |
| A47152S | 52 / +26.1 | — | — |
| A47153S | 52 / +27.3 | — | — |
| M47 stock | 48 / +21.9 | 48 / +23.8 | 52 / +31.2 |
| New stock | 50 / +24.4 | 48 / +20.0 | 52 / +25.4 |
| Flat base | 49 / +23.7 | 48 / +20.5 | 52 / +24.8 |
| Optical model disabled | 26 / −0.1 | 20 / −0.9 | 34 / +2.8 |
| Both disabled | 41 / +0.9 | 34 / +2.7 | 46 / +5.5 |

At a closer walk position (x31.8, z102.65, eye 1.72, yaw 135°, pitch 30°, 1280 × 950), the stock result changed from 52 / +27.5 to 51 / +26.2. Save this optional frame as `near.png` beside the other files to measure it.

## Limits and QA

Across both plates the whole field at σ 1.4 / 3.2 / 7 cm moves from .218 / .347 / .451 to .233 / .364 / .466. The paired flutes move from .644 / .798 / .771 to .704 / .858 / .821. The name falls at the two larger scales, from .347 / .473 to .324 / .450. The fixed `pomone-score.py --against` comparison passes the nine regions, narrowly at the heart (−.027, eight of nine shifts worse). The side arc loses .017 and shoulder .007. Spray and shoulder have excessive contrast at 1.51 and 1.55 times the source. The upper-right bright field remains too weak, and the dark POMONE inscription can blend into the backing.

The candidate keeps the triangles, batches and existing capture. The extra attribute adds 9,730 bytes. The larger receiver may cause the first cube capture earlier when a crop shows the transom alone. During capture the glass samples no local cube. The local contribution fades between 26 and 31 m, before the existing 32 m cull. Unrelated stone and DELZA controls matched the concurrent baseline byte for byte. The seven optical study modes, 22 glazing tests, geometry limits and TypeScript checks passed in isolation.

Movement remains a caveat. A ±0.5 mm strafe across a patch including the entire high-contrast frame increased the 99.9th percentile green-channel second difference from 27.5 to 30.5 near the entrance and from 27.5 to 32 on approach. Returning to the same eye after the archive changed up to two levels in 199 of 100,700 green samples on approach, consistent with lighting captured from different initial shadow positions. A 1 cm crossing at 32 m gave mean absolute difference 2.56 vs 3.17 in the old frame including fine leadwork. These are diagnostics, not a claim of perfect frame stability or a substitute for the release tests.
