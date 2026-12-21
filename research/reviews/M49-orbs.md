# Lina's marker and the two repeatable gaps

The M47 and M48 M5 traces share two long frame intervals near the same positions. Held Shift in M48 still drives the original 4 m/s tests. The HUD captions do not change at either location. The actual shadow refresh occurs elsewhere. On M48 avenue it ran at 1.482 s, well before the 1.540 s gap, and on diagonal it ran at 3.723 s, after the 3.424 s gap. No new program checks or shader compilations were recorded.

Replaying the current marker projector at 1440 × 932 CSS pixels and a 55° lens gives the first full-brightness A47154 marker after 1.524 s on avenue and 3.401 s on diagonal. The avenue already has that marker in view. On diagonal the marker enters at full brightness. Measured gaps begin within roughly one frame of these projections. Replaying the actual orbit poses gives a stronger independent cross-check.

| Test | M47 start and gap, ms | M48 start and gap, ms |
|---|---|---|
| Avenue | 1529, 37.7 | 1540, 52.3 |
| Diagonal | 3413, 34.3 | 3424, 52.0 |
| Orbit first A47154 at full brightness | 1972, 44 | 1958, 49.7 |

## Test procedure

Recheck the production routes separately with `node tests/motion.mjs --m5 avenue` and `node tests/motion.mjs --m5 diagonal`. Use the same rendering size for comparison. A browser timeline recording with Layout and input events enabled distinguishes time in the driver from the delay before the animation callback. Recheck the orbs themselves with `npm run test:orbs`.

## Controlled trials

In six fresh emulated desktop Chrome 159.0.8154.108 sessions, Apple M5 Metal, 1925 × 1246 rendering, same production files throughout. CSS overrides changed only the isolation and peak opacity of the two marker pseudo-elements. Each row is one traced run, taken in table order.

| CSS | Route | Hit at ms | Layout µs | Widget to Animate ms | Renderer interval at hit ms | Completed fps | Late callbacks |
|---|---|---:|---:|---:|---:|---:|---:|
| Original | Avenue | 1533.3 | 54 | 16.455 | 33.3 | 56.8 | 11 |
| Original | Diagonal | 3417.6 | 52 | 19.572 | 36.1 | 58.8 | 4 |
| Isolation | Avenue | 1533.0 | – | .002 | 17.6 | 59.1 | 3 |
| Isolation | Diagonal | 3417.0 | – | .002 | 16.8 | 59.5 | 1 |
| Peak .999 | Avenue | 1533.5 | – | .003 | 16.8 | 52.8 | 7 |
| Peak .999 | Diagonal | 3428.2 | – | .004 | 17.5 | 56.6 | 10 |

The stock traces show Layout, then the next WebFrameWidgetImpl::BeginMainFrame stalls before Blink.Animate.UpdateTime. A synthetic mouse move and pointer capture notification occur at the far side of each wait. The subsequent callbacks themselves took microseconds. Renderer entry to submit at the affected frame took 2.3 and 3.1 ms, GPU timers 12.8 and 8.4 ms. With constant isolation, full opacity survives at the end of both routes and no Layout or synthetic mouse move appears around the brightness change. Setting the opacity ceiling just below one produces similar event-level evidence, with no advantage over preserving unit opacity.

Use `isolation: isolate` on the two pseudo-elements. It keeps the same paint grouping when the brightness becomes one. It leaves movement speed, pointer capture, preview activation, focus, article links and the authored brightness curve unchanged. Verify hover and focus states with the full UI tests. Each isolated run preserved full brightness in the post-walk computed style. No claim about another engine's scheduling follows.

This change addresses one event. The three late callbacks on the isolation avenue run were at 146, 196 and 296 ms. Its first three GPU timings were 35, 31 and 26 ms. The opacity-ceiling avenue trial suffered a separate 262 ms interval ending at 3848 ms, outside the event window. Its cause is unknown. Full-route and soak assertions remain binding. Rerun without tracing and with actual production CSS before attributing any broader performance gain.
