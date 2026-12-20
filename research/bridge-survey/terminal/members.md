# Reading the southwest railing in Rol 751

Run `npm run compare -- --west` and pass its landing pair to `python3 research/bridge-survey/terminal/members.py PATH/TO/751-landing.jpg`. The only Python dependencies are NumPy and Pillow.

## Registration and measurement

The photograph comes directly from the [native Rol 751 negative](../../../public/photos/full/751.jpg), 8470 × 6167. Convert the rectangle at (4100,4120) of size 3330 × 1350 to grayscale and resize it bicubically to 900 × 365. Measure the reconstruction in the 1844 × 427 export at (928,46). The left image checks the identity of the pair. Using the original scan for the actual comparison avoids differences of up to three levels from browser resampling and JPEG compression.

The fixed segments in members.py use local pane coordinates. They are projections of the two-bay and four-bay runs from the M32 landing geometry through the registered 751 lens, frozen before trying the finish. They include eight upright shafts, all six lengths of handrail and the two upper diagonals of each bay. Precision in those array entries holds nearest-pixel rounding constant. The scan does not support subpixel claims. The jogs, terminals, footplates, lower arms and braces remain visual checks where the stone or another member obscures the contour.

Sample 14 equally spaced stations over the middle 44% of each segment. On the perpendicular at each station take the brightest sample within four pixels of the axis minus the mean on the two flanks six to eight pixels away. The segment result is the median of the 14 differences, in eight-bit luma. Report all 26 differences and the four class medians. No per-member translation, matching of exposure or masking of the last post is applied.

| Model or plate | Uprights | Handrail | Rising band | Fine return |
|---|---:|---:|---:|---:|
| Rol 751 | 113 | 92 | 78 | 19 |
| Original uniform surface with revised seat | 82 | 83 | 90 | 24 |
| Lighter uniform coating | 110 | 103 | 116 | 38 |
| Relative tones on the existing material | 108 | 89 | 77 | 18 |
| Assembled with pale apron and denser curls | 108 | 89 | 77 | 18 |

The checker rejects deviations greater than 15 levels for a class, or more than nine on average across the four classes. This allows for fluctuations in the water, mineral shadows and edge coverage. Both uniform surfaces fail. The thresholds are regression margins from this experiment. They are not historical confidence bounds.

## Limits and interpretation

The thin, bright rising sections got too strong when the whole paint was lightened. The selected treatment keeps the common hue, roughness and highlights. Neutral reflectance multipliers are 1.42 on socketed posts, 1.07 on round sections and 0.85 on the flat straps. Those are inferences from relative lightness, not a recovered paint specification. A lighter summer water background and different response curves also affect separation. Shade, exposure and wear cannot be inferred independently from one monochrome photograph.

In the assembled enamel trial the last post has a contrast of 137 against 52 on the plate. The pale return behind the upright is scarcely visible there. The adjacent rectangle x6698–6717 y4618–4689 on the original has median luma 172, compared with 44 in the trial. A geometry correction may improve this individual discrepancy while slightly changing the median. Preserve inspection at the abutment as well as on open water. Avoid tuning a single post to cancel its background. The contrast check does not assess paint texture, fasteners, exact colours or motion stability.

The separate rounded return trial brought the rectangle to 176 and reduced the last post’s contrast from 137 to 70. The class medians were 102 / 89 / 77 / 18. This trial passes the same contrast thresholds. The new stone must also satisfy its own projection and placement checks.
