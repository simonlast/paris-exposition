# Reflection stability from the restaurant deck

Run `npm run test:river-integration` with Chrome. The report in `.test/river-integration/report.json` compares the same 24 × 12 window on the Seine in nine frozen pitch phases. Each 0.4 px step moves a near-grazing ray by around 21 cm on the water. Replay the existing water shader on a padded crop with the original mirror and lighting, at native density and 8, 16 and 32 samples per axis. Use the native colour readback as a control for cropping. Integrate the much finer results in linear light and compare spatial gradients as well as brightness. This diagnostic uses the existing wave model and mirror. It cannot detect an inaccurate reflection already present in the mirror.

| Sample | Mean absolute luma error against 32 | Gradient correlation | Contrast relative to 32 | Coherent motion residual |
| --- | ---: | ---: | ---: | ---: |
| Native | 15.58 | 0.753 | 1.273 | 60.32% |
| Isolated at 1 | 15.47 | 0.754 | 1.274 | 60.32% |
| 8 | 3.41 | 0.937 | 1.013 | 19.05% |
| 16 | 1.91 | 0.977 | 0.991 | 4.76% |
| 32 | 0 | 1 | 1 | 4.76% |

The isolated 1× control differs by 0.39 levels from the normal frame. The reference converges on this patch at 16×16. At 32×32, 25.8% of pixels still exceed 12 levels after bilinear reprojection. The coherent measure counts 4 px tiles where mean signed error exceeds four levels. A static analytic sinusoid with a 2.5 px wavelength can also fail the per-pixel test. Never optimize the motion statistic in isolation.

The first two trials varied the texture footprint of the distorted mirror and of the input slopes. On a wider 96 × 28 strip, the percentage of coherent errors rose from 55.02 to 57.57 and 61.14. Two full reflected rays per pixel cut that to 36.05, but recomputed three slope reads, displacement and reflection. Two cheaper trials kept a shared normal and estimated the residual angular spread from the slope variance. They lost 36% and 26% of the projected contrast on the small control. Keep those experiments out of the render loop. Next compare spatially separated slopes using the same coarse wave field and evaluate large water coverage before accepting the additional work.
