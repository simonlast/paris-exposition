# Foliage sky response

A45587S shows a light edge around a darker interior above the garden cornice. A47102S gives a second view of the same growth template at the Primavera dome, along with the neighbouring entrance tree. A73764X is an adverse distant control. These sources constrain broad contrast. They cannot establish glossy surface properties, absolute irradiance, film response or species.

Measured on N in the native garden box of research/foliage/light.py, the blue contrast score alone looked close, 41.77% against 44.55%. Display luma gave 34.3% against 49.2%. In renderer-only controls replace leaf outgoing radiance by 0 and 5 before the air step, retaining all alpha. Their difference over 175 codes selects 13,021 of 16,848 native samples. Suppressing air over those samples reduced mean luma by 4.7 codes. Suppressing the entire beam reduced it by 15.5, environment specular by 17.2, and the broad wax reflection by 14.7. The last two together removed 35.9 but made the tree too hard. These are independent changes after tone mapping. Do not add them or interpret them as percentages of energy.

The spray normals point out of the crown even when looking at the underside. In Three's standard lighting a negative dot product with the viewer saturates to zero in the specular integration. This treats the whole reverse like grazing incidence. Substituting its absolute value alone reduced luma by 4.8 in the garden, .4 on the river. Globally capping existing access at one cost the river 8.4 levels. Reducing exposure half a stop shifted nearby pale masonry from 227 to 203 against 229 on the plate.

J9 blends over a range of nominal blade slopes using the smooth normal before the fine surface detail. Keep the sun, shadow map, cutout, scattering in air, sky visibility bake and separate cuticle lobe. Inward-facing material receives a fraction of the broad indirect light. The stronger H3 trial used the shelter model’s estimated leaf transmission (.32) as the diffuse floor and .20 for specular. It increased motion contrast too far. J9 allows more scattered light back in with .50 diffuse and .32 specular. The angular window −.40 to +.12 is an estimate for a cluster of leaves. Each multiplier is continuous and bounded by one. Existing rough reflection, sky gain and transmission remain approximations. The study does not claim calibrated light transport or exact energy conservation. No new texture, draw, geometry, per-camera branch or runtime sample.

For the directional controls, compare two identical 512 × 256 four-sample render targets, planting at origin, height 11.71 m, width .92 and azimuth 3.916 radians. Look at (0,5,0) from (5,1.7,0), (−4,1.6,7), (0,9,6), (12,2,−5) and (4,1,20), FOV 55°. The 132,787 nonzero alpha samples over all five views matched. Unlit, ambient-only, one unshadowed sun and both shadowed sun directions matched in all four channels. The suns at (±8,21,5) looked at the tree. Adding a hemisphere light with beam strength zero changed 156,817 RGB channels while preserving alpha. This test isolates the intended contribution. It does not check the cost of a full frame.

Run `node tools/crownSky.mjs --check`, `npm run test:canopy`, `npm run test:tree-stability`, `python3 research/foliage/islands.py .test/canopy` and `python3 research/foliage/light.py .test/canopy`. Compare before and after with the same fork geometry. For luma use native boxes and sky from light.py, the 900 px lossless pair resampled with Lanczos, Y′ = .2126R + .7152G + .0722B in display codes, Gaussian σ1.45 native px, and 100 × (1 − body p15 / sky median).

| Shot | Y′ median, plate / before / J9 | Relative contrast %, same order |
|---|---|---|
| A45587S garden | 144 / 179 / 167 | 49.2 / 34.3 / 40.7 |
| A47102S entrance | 99 / 136 / 124 | 55.1 / 52.5 / 60.4 |
| A47102S dome | 139 / 145 / 144 | 45.8 / 42.3 / 42.6 |
| A73764X Seine | 137 / 131 / 129 | 33.3 / 40.3 / 40.9 |

J9 retains 14.8 of H3’s 19.7 levels of garden darkening on the interior mask. Entrance contrast now overshoots against a brighter sky. Seine is slightly worse on luma. Local contrast at the garden is already too high at leaf scale and missing foliage still shows through gaps. None of these readings justify a general exposure change.

H3 failed 0.6 mm and 1 cm movement at bark and low, 1 cm at rise and 0.6 mm at under. Applying it only to the broad sprays still failed low. J9 uses the same response across layers. All offsets and repeats passed with unchanged limits. Maximum tick / travel percentages were 1.141 / 15.411 at bark, 1.095 / 15.454 at low, .352 / 11.717 at rise, .382 / 6.541 at under. Mirror, stability, island sizes (maximum 169 px) and sky checks passed. These whole-region counts include ordinary parallax.

The independent assembled run agreed byte for byte on motion.json, eave.json, retreat.json and sweep.json. Twenty-five eave positions replayed exactly. Across 10 cm retreat steps the largest coverage change was .735 percentage points for the crown and 1.517 for a quadrant. The 24 constant-projection sweeps reported zero detected displacement and zero locked change. Maximum step flux was 1.0943% near and .2365% far. These checks concern coverage and movement, not the aesthetic quality of light.

The final blue-channel contrasts from light.py, in table order above, were 46.59%, 64.58%, 51.06% and 47.29%. Source readings were 44.55%, 61.08%, 52.53% and 38.65%. These values include non-leaf surfaces and the camera response. Do not infer structural holes from brightness thresholds alone.
