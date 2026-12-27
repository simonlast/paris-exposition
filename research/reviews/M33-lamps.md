# Ordinary lamp transitions

The original bronze and glass changed density according to the direction of travel. Extending the fine range fixed one return over the river and moved the same defect into the walk towards DELZA. Complementary screen samples eliminated the return error in the measured lamp crops. A weaker loss of stability remains while moving, particularly on the distant lamps.

| Band | Worst mean tile error, old → new | Mean tile error | Pixels over 12 levels | Largest return error |
| --- | ---: | ---: | ---: | ---: |
| 11.5–13.5 m | 1.245 → 1.126 | 1.057 → 1.058 | 7.48% → 7.59% | 134.4 → 0 |
| 31.5–35.5 m | 2.281 → 2.076 | 1.622 → 1.604 | 13.23% → 13.75% | 144.3 → 0 |

These are relative display luma measurements on one scene and GPU. Each band has 16 steps in each direction. The eye looks east at the western lamp 3½ pitches south of centre. The camera retreats with 0.7 px of lateral travel per step, then retraces the same path. The clock stays at 1.5 seconds. Read each PNG left to right in order of increasing distance, outgoing above and returning below.

Reproject both neighbours onto the vertical plane through the standard. Subtract their average from the middle frame. Measure both the share over 12 levels and the magnitude of the average signed error in each 4 × 4 tile. The worst value is the largest per-frame mean across both directions. Signed tile errors suppress uncorrelated noise. The rising fraction of bright residuals cautions against treating a better tile score as proof of smooth motion. Real parallax, thin edges, bright highlights and bilinear interpolation all affect the result.

Run from the project root with the same scene for both trials. Only the ordinary lamp module changes. The CPU check projects a planar ramp with an independent pinhole camera and injects a 32-level pulse. This diagnostic records images and statistics, without timing the renderer or setting a pass threshold.

```sh
node tests/lampMotion.mjs --cpu
node tests/lampMotion.mjs
git show f4bf0cc94c41:src/places/bridge/bridgeLights.ts > .test/lamp-motion/previous.ts
node tests/lampMotion.mjs hard .test/lamp-motion/previous.ts
```

Compare near.png, far.png and metrics.json under .test/lamp-motion/current and .test/lamp-motion/hard. The JSON includes the measured source hash, poses and per-step scores. Repeat the independent brackets and galleryLamps reversals with `npm run test:west -- brackets` and `npm run test:west -- galleryLamps`.
