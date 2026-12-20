# Counting hidden bridge work

Run `node tests/railSavings.mjs` from the repository root. The script starts a local Vite server and runs two fresh Chrome pages. Only the control restricts web occlusion to 14 m and omits the rail from the mirror test. The 14 m guard and original slab and crown tests remain active in both pages.

The camera starts on the east footway at (15.9, 0). The crossing uses the first four seconds of the motion test's sinusoidal drag with the simulator's walking collisions and a fixed 60 Hz step. The approach samples the DELZA performance path from (11.25, 5.75) at 1/16 m intervals. At 1569 × 1019, both pages use a 1 cm nudge before each capture to refresh cached views, then sample the same pose with time held at 1.5 seconds. Each pair must agree by SHA-256 of the complete RGBA framebuffer. The first crossing view must remove work while retaining the same river decision. The three open-water controls must still submit the mirror.

## Why the rule is conservative

At a walking height of 2.1 m above the iron datum, a ray from transverse ordinate 16 m to the outermost web reaches the sill less than 0.22 m above its chord. The original limit of 14 m at 3.5 m above datum allowed 0.274 m. The light and reflected cameras retain their own geometry.

The four camera side planes bound the strip between banks at water level. For |x| ≤ 200 and |z + 0.1x| ≤ 57, station |b| < 59 and transverse offset |u − x| < 0.39. At y = 0.60 the deck contains |u| ≤ 19.92 up to |b| = 19. The solid sill intersects that edge and rises to at least 1.07 m for |b| ≤ 16 or 1.02 m for |b| ≤ 19. A ray still inside both edges at that height must hit the sill or the slab before reaching y = 0.60. Leave the mirror enabled whenever the bounds are inconclusive.

## Workload

All 413 frames agreed in the integrated M36 trial. Counts are rounded means for nonempty perspective draws. The final column counts frames submitting at least one river reflection draw.

| Route | Exact frames | Draw calls | Triangles | River passes |
| --- | ---: | ---: | ---: | ---: |
| Crossing | 241 | 559 → 505 | 2,506,852 → 2,237,600 | 214 → 160 |
| DELZA approach | 169 | 625 → 534 | 2,593,186 → 2,273,358 | 131 → 20 |
| Open controls | 3 | 568 → 566 | 2,410,341 → 2,271,708 | 3 → 3 |

The two open controls on the bridge still benefit from web occlusion. At the distant river viewpoint both rules leave the work unchanged. Geometry changes can move the counts. Compare both modes on the same revision.

This is an untimed workload diagnostic. Orthographic shadow draws and post-processing are excluded. Full readback synchronizes the GPU and fixed pose sampling does not model input latency or frame pacing. Keep the existing release timing runs. Run `node tests/riverTransitions.mjs` to verify actual water samples and cached windows across switches, and `node tests/visibility.mjs` to test other rendering passes and shadow refreshes.
