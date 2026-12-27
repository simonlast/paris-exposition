# The dark band beneath Alexandre III

In [Auguste Léon’s A73764X](../../../public/photos/full/A73764X.jpg), looking east from the Pont des Invalides, the water darkens sharply below the arch. The M19 reconstruction has its darkest band closer to the viewer. This CPU diagnostic asks which parts of the bridge and banks a water facet could reflect. It does not fit the scan or predict pixel colour.

## Reproduce

Python 3 with NumPy and SciPy suffices. The optional JPEG comparison uses Pillow. From the repository root run

```sh
python3 research/bridge-survey/water/rays.py
python3 research/bridge-survey/water/rays.py --pair .test/comparisons/A73764X.jpg
```

The [script](rays.py) freezes [camera](../../../src/archive/matches.ts), [river](../../../src/renderer/river.ts), [span](../../../src/places/bridge/bridgeProfile.ts) and [survey](../../../src/archive/surveys/bridgeSurvey.ts) inputs from `33977a4cf238`. Recheck these before comparing a changed camera or bridge. Units are metres, +x toward Concorde, +z south, +y up, water y = −8.

The 1896 × 724 comparison contains two 942 × 699 panels starting at (0,25) and (954,25). Local coordinates start at the upper left of each panel. Pixel (x,y) samples (x+½,y+½). Scale these edge-relative coordinates by (2560/942,1899/699) for the original scan. The solver uses the integer viewport aspect, positive screen y down, the shifted principal point, and the YXZ rotation including roll. The continuous panel ray (170,434) meets the water at (−37.63733,−8,7.64598), checked against Three.js unprojection.

## Results and controls

All ranges exclude the upper endpoint. Rays sample every third column in x = 80…259. Median green uses every pixel in the same width, encoded 8-bit values with no exposure correction. These compare appearance only.

|Rows|Photo → M19 green|Flat → rough reflection weight|Flat → rough bridge share|Flat → rough bank share|
|---|---:|---:|---:|---:|
|371–395|163 → 191|.865 → .645|0 → 0|.203 → .040|
|422–446|109 → 176|.727 → .576|0 → .265|0 → .011|
|545–569|136 → 142|.482 → .430|0 → .105|0 → .003|

`mu` is the vertical component of the flat reflected ray. `F0` is its unpolarized Fresnel reflectance. `F1` integrates single-bounce reflection across visible facets. `meanY` is the resulting weighted vertical direction. Suffixes 0 and 1 on obstacle columns indicate flat ray counts and rough reflected weight fractions respectively. The script checks Fresnel at grazing and normal incidence, normalization of projected visible area, finite weights and convergence to the flat result at negligible roughness.

The rough case assumes all three slope bands unresolved, mean gust, independent bands and Gaussian slopes along the viewing azimuth. The Sobel component has variance 1/16 at texel centres for independent uniform heights. Bilinear interpolation multiplies it by (2/3)(2/3 + 2/9) from the two neighbour correlations. The script projects the anisotropic variances into the sight line and integrates ±5 standard deviations with height-correlated Smith masking. Actual lost variance depends on texture filtering and pixel footprint.

The bank test asks whether the ray crosses |z + 0.1x| = 56 before rising to y = 0. The bridge test brackets the soffit at x = 20 and a deck height of 1.15 at x = −20. These are separate envelope tests. They omit buildings, boats, individual ribs, changes of azimuth and secondary bounces. A clear ray could still meet distant geometry.

## Unconfirmed implications for a renderer trial

At row 433, rough facets direct about 27% of reflected weight toward the bridge envelope, rising to 50% at row 443. Near row 417 the fraction is effectively zero. The bank alone is a weak explanation for the central deficit. The origin of the sharp leading edge, actual water level, wind and shutter integration remain unresolved.

Test whether filtering **lost** slope variance together with reflected direction and Fresnel moves the band toward the plate. Preserve measured mirror depths and check parallax at the waterline. Verify the near and far control windows, the oblique 751 view, walking stability and GPU cost. Independently isolate direct sun and diffuse body light. A cast shadow on the water does not by itself remove reflected sky. Use the table only for diagnosis. Performance gains and colour accuracy need separate tests.
