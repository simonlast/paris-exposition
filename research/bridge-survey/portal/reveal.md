# Southwest passage · support inside the left reveal

[Rol 751](../../../public/photos/full/751.jpg), 21 April 1925. Inspect native x7620–7890 y4180–4650. There are two short light courses on the projecting corner of a dark upright. Both die out at the left. Between them the return darkens distinctly. The lower bright line turns near x7778 and runs up towards x7850. The upper one is foreshortened and fades earlier. The isolated white spot near (7775,4505), high thin scratch and obstruction at the bottom are ambiguous. Nothing in this measurement justifies a finial, lettering or a particular metal.

At y4280 the very weak dark boundaries are around x7670 and 7850. Preserve the previous depth and centre as constraints. Contrast-stretching 18–42 luma reveals some vertical variation, insufficient to count ribs. Measured native bright peaks after Gaussian smoothing at σ2 pixels, sampled over 8-pixel intervals:

| x       | 7740 | 7748 | 7756 | 7764 | 7772 | 7780 | 7788 | 7796 |
| ------- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Upper y | 4528 | 4529 | 4529 | 4530 | 4529 | 4528 | 4528 | 4529 |
| Lower y | 4556 | 4557 | 4558 | 4560 | 4561 | 4562 | 4562 | 4561 |

Use the fixed [Rol projection](courses/P.json) in the local portal frame. An observed corner can slide along its view ray. For example at x7775 y4531, holding the south face at a=−2.54 gives height −5.011 and depth 1.811 m. At a=−2.57 the same mark gives −5.020 and 1.843. The two corner marks yield a vertical interval of approximately 114 mm across those assumptions. The measured 14–19 px stripe width is compatible with about 5–7 cm. The clipped shoulder is a plausible way to seat both bands while matching this interval and the change of slope. No image establishes a regular octagonal shaft, its hidden side, original paint colour, the deep footing or how it attaches to the vault. [The photograph of the western portal in 2025](../return/sources.csv) labelled w14 has deep black shadow and a lamp obscuring this return. A73764X permits a check of intrusion into the opening, not a useful resolution of the layers.

Run from the checkout root with Pillow and the regular comparison tools.

```sh
node --test tests/support.test.mjs
node tools/compare.mjs --west
p=research/bridge-survey/portal
python "$p/reveal.py" public/photos/full/751.jpg .test/comparisons/751-stone.png
python "$p/judge.py" .test/comparisons/751-stone.png
```

For the image check take the same 975×1020 lossless stone view and apply the same 2-pixel blur to both. At each x average the three adjacent columns at each peak and halfway between. Sample the dark shaft at y4420 and the western face at x7680–7708. Report medians over columns. The peak-to-valley difference is a local-contrast check, not an absolute photometric target. The camera, outline and sample positions all use the same Rol plate. First-hit rays independently verify that the measured areas actually meet the support, the lips project into the bore, and each cut tier carries the shaft. Movement and light at other hours require separate visual checks.

## Comparison

| Case                       | Upper |   Gap | Lower | Shaft |  West | Peak contrast |
| -------------------------- | ----: | ----: | ----: | ----: | ----: | ------------: |
| Plate                      | 146.0 |  82.2 | 144.0 |  26.5 |  35.0 |          62.8 |
| Original square stack      | 125.0 | 125.8 | 117.3 |  43.0 | 154.5 |          −4.7 |
| R1 full-width courses      | 155.8 |  75.5 | 149.5 |  43.3 | 150.5 |          77.2 |
| R2 material change at turn | 154.8 |  54.3 | 145.2 |  38.5 |  67.0 |          95.7 |
| R3b stepped side           | 139.3 |  56.7 | 139.8 |  40.0 |  52.3 |          82.9 |
| R4 narrower top lip        | 129.2 |  60.5 | 143.5 |  40.0 |  52.5 |          75.8 |
| R5                         | 139.5 |  70.7 | 140.8 |  40.0 |  48.0 |          69.5 |

R2 appeared painted up close. R3b took both returns behind the continuous dark face and shortened the shaft chamfer to carry all four tested corners through all eight pieces. R4 pinched the upper return. Both independent reviewers preferred the R3b shape. R5 keeps that shape, reduces contrast in the gap and matches the western bearing to the shaft finish. The exact bevels and differences between the materials remain estimates. The shaft is too bright compared with the print and the upper light extends farther around the return than the clearest bright portion in the scan.

The R5 support has 352 triangles, down from 756 in the same paving draw. The passage still resolves 55/55 course points, 11/11 arris points, 14/14 base marks and 17/17 intrados probes. Across the river, rays against the passage and paving in A73764X leave about three native columns clear near x1790–1792 y1095–1101 before other occluders. The visible change is below the resolving power of this image. Do not claim a second measured profile from it.
