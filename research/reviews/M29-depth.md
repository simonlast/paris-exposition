# Near clipping in the two registered western views

The 1925 cameras stay fixed. Moving the near clipping plane to 4 m on Rol 751 and Léon A73764X improves depth resolution without moving the eye or principal point. The normal walk stays at 0.12 m and the far limit stays at 2500 m. For perspective depth the approximate eye-space interval at distance d is d² (1/near − 1/far) / (2²⁴ − 1). At 205 m this falls from 20.9 mm to 0.63 mm. This is an estimate for a nominal 24-bit buffer.

## First visible surfaces

A test-only Vite transform resolves the renderer's actual multisample depth buffer even when the contact effect is off. It replaces the final colour conversion with a high-precision texel fetch and packs the unshifted result into RGB. Read pixels in WebGL, then invert perspective depth to obtain distance on the optical axis. The second exposure temporarily enables depth writes on visible depth-tested transparent surfaces, including panes. It cannot see discarded fragments or subpixel objects missed by the resolve.

At 1200 pixels across the unclipped plate, all ten camera poses gave the same nearest distance in both passes. Rol's minimum was 17.729 m near the lower right and Léon's 48.231 m at the lower left. Repeating with 4 m near gave 17.729 and 48.199 m and the conservative hit counts were unchanged at 850690 and 784593. Differences of a few centimetres at the lower edge can arise from the resolved sample and geometry. No inference of survey accuracy is intended. The closest object across all ten plates belonged to Acropole at 4.025 m, too close to use the same margin globally.

## Convergence

Count rendered pixels whose absolute 8-bit grayscale change exceeds 15, comparing only the right half of the stored JPEG pairs or the full 751 stone PNG.

| Crop | 0.12 to 4 m | 4 to 8 m |
| --- | ---: | ---: |
| Rol 751 | 4232 | 84 |
| Ironwork | 1153 | 3 |
| Stone PNG | 44 | 1 |
| Léon A73764X | 789 | 14 |
| Moorings | 3104 | 125 |
| Western key | 5010 | 51 |

This checks convergence over two depth changes. JPEG counts include compression noise. Direct comparisons should also inspect seams and reflections. The cost of a larger clipping margin is unnecessary given the small change from 4 to 8 m.

## Reproduction

Run `npm run test:depth` locally with Chrome. The first pass overrides each registered near plane to 0.12 m for the baseline. The second includes depth-tested panes. The last restores any longer plane from the camera definition and compares visibility. Check both the forward and inverse projection on the first submitted frame when leaving each of the two distant plates, using the button for Rol and a movement key for Léon.
