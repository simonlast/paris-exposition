# Pomone · staggered shells on the garden side

[Wall dossier](../atlas/pomone.md#outer-wall-decoration) · [Earlier stair returns](M74.md)

Roger Dumas photographed the garden twice on 22 June 1925. [A45587S](../../public/photos/full/A45587S.jpg) and [A45588S](../../research/photographs/full/A45588S.jpg) show nearly identical geometry with different exposures. For attribution and licences see the [archive note](../atlas/pomone.md#outer-wall-decoration). Coordinates here are native A45587S pixels from top left. The second image was registered by an affine fit on fourteen scene patches, RMS 0.32 px. It is a second exposure at effectively the same station.

## Evidence

Projecting the walls back onto planes identifies a stagger of about 1.245 m right and 1.585 m down. Two such courses repeat the drawing, giving periods of 2.49 and 3.17 m. The central crossing of two boxes is one plane. Use a single origin at local station 4.2 m and elevation 9.46 m. On rectification at 1 cm per sample, the top left of the adjoining salon return matches at (+80,+44) cm and at (−45,+203) cm. The vertical separation recurs at about 317 cm. The left lower and higher salon fronts support the arrangement but need about 3–5% adjustment to pitch. Their wall depths and alignment remain estimates.

The small scallops are light inside a darker edge. Their short rays change sides. Four dots descend from (759,667) to (800,685) and again from (759,1040) to (800,1061). The sequence also appears across the projecting return and above the upper hedge. A longer dotted chain falls beside the paired shells. The conspicuous diagonal hatch around (770,785) is absent in A45588S, so it was excluded. The pen paths are redrawn shapes. Neither photographic pixels nor shadows enter the texture.

Only the five boxes forming these four garden surfaces receive the new drawing, on their outward +X faces in the hall frame. The neighbouring bright turn has dark marks of its own, with an unresolved phase. The zigzag below the eave keeps its height. The drawing continues across the unobserved ends of these same planes. No inference was made about decoration on blank caps or other walls.

## Measurements

From the repository root, run

```sh
.venv/bin/python tools/pomoneGold.py
node --test tests/pomoneGlazing.test.mjs
COMPARE_IDS=A45587S COMPARE_DIR=.test/garden node tools/compare.mjs --raw
.venv/bin/python research/pomone-salons.py .test/garden/A45587S-salons.png
```

The [study](../pomone-salons.py) compares native luminance after subtracting Gaussian smooths at 1.25 and 8.5 px. Larger positive values indicate brighter marks than their local surroundings. Correlations below use fixed fields and mask three damaged patches in the central field. Both plates informed the drawing, so these are registration diagnostics rather than independent validation.

| Correlation with A45587S / A45588S | Earlier | First drawing, dielectric | Revised |
| --- | --- | --- | --- |
| Central | −.015 / −.005 | .163 / .243 | .253 / .378 |
| Upper recess | .042 / .062 | .092 / .174 | .134 / .270 |
| Left, full | .030 / .004 | .074 / .066 | .103 / .104 |
| Left, clear of jamb | −.025 / −.041 | .225 / .280 | .348 / .443 |
| Return | .014 / −.012 | .134 / .174 | .217 / .276 |
| Unchanged bright turn | .014 / .007 | .014 / .007 | .014 / .007 |

Twenty fitted dots have mean contrast +9.74/+16.88 on film, +0.53 previously and +17.26 in the revision. Eight shell centres read +9.29/+18.78 against +0.37 and +16.29. Eight gaps read +0.07/−1.03 against −0.25 and +0.08. The assembly test checks the painted and bare samples by ray and excludes opposing surfaces.

A first partly metallic trial produced a hot reflection on approach and less distinct shells at this station. The revision uses a warmer dielectric accent, roughness 0.44, against darker joints. Its contrast still exceeds the lighter exposure at many dots. At the simulated June sun the main face receives grazing sunlight, while the neighbouring face receives roughly four times its direct irradiance. Glare could explain some differences. Neither the exact pigment nor its response to other light is established. A single texture sample uses the spare blue channel columns across the horizontal wrap, preserving the old stair interval (285–570) and using continuous coordinates for filtering.

The left window remains an important limitation. Its right jamb ends near x154 in both photographs but near x260 in the model. This raises detail deviation in the full left field to 12.05 levels against 3.55/4.62. The narrower clear field measures 3.62 against 3.45/4.65. Do not move the painted repeat to compensate for the glazing.
