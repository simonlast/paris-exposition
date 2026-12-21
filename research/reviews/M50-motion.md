# M50 follow-up · bab57b3b46b6

Actual desktop Chrome on Apple M5 Metal, headless 1440 × 932 at DPR 2, canvas 1925 × 1246. Capture with QA_DIR and node tests/motion.mjs --m5. The second set uses the same tests with the five walking bookmarks changed from 1.72 to 1.62. The river is the unchanged flight. Stress speed 4 m/s. Keep this distinct from 1.45 m/s ordinary gait.

| Trial | Route | Completed fps | Late callbacks | GPU p95 ms | Submit p95 ms | Draws p95 |
|---|---|---:|---:|---:|---:|---:|
| M50 legacy eye | backwards | 56.34 | 15 | 17.03 | 3.7 | 551 |
| M50 legacy eye | diagonal | 51.38 | 32 | 16.01 | 4.6 | 837 |
| M50 legacy eye | avenue | 44.69 | 61 | 17.45 | 7.5 | 851 |
| M50 legacy eye | crossing | 55.13 | 16 | 15.44 | 4.3 | 722 |
| M50 legacy eye | river | 49.85 | 38 | 15.77 | 4.4 | 1022 |
| M50 legacy eye | garden | 59.78 | 0 | 13.52 | 3 | 288 |
| M50 new eye | backwards | 58.14 | 7 | 16.33 | 3.3 | 547 |
| M50 new eye | diagonal | 52.64 | 26 | 15.21 | 4.4 | 838 |
| M50 new eye | avenue | 46.35 | 55 | 15.88 | 6.9 | 850 |
| M50 new eye | crossing | 53.86 | 21 | 18.65 | 4.1 | 710 |
| M50 new eye | river | 51.68 | 29 | 15.91 | 4.3 | 1015 |
| M50 new eye | garden | 59.78 | 0 | 13.64 | 2.7 | 288 |
| A1 M49 | avenue | 44.25 | 63 | 17.84 | 7.8 | 851 |
| B1 M50 | avenue | 44.16 | 64 | 17.28 | 8.8 | 850 |
| B2 M50 | avenue | 42.11 | 72 | 17.53 | 12.4 | 851 |
| A2 M49 | avenue | 37.38 | 93 | 16.96 | 13.3 | 851 |

All four A/B avenue runs failed at 1.72 m. C1 and C2 came from a clean source archive of c7f8a675dd8f built with the same assets and toolchain. No new shaders linked or compiled during the original six paths. The late M49 control was slowest, and submission p95 worsened across the series. This does not isolate a change in geometry or a cause for the slowdown. Repeat from a rested state, compare masked draws and measure CPU time separately from GPU backpressure.

The 1.62 m per-draw diagnostic at avenue z=21.00 to 20.99 submitted 2.136M triangles to the main view and 870k to reflections across three cameras. At z=5 to 4.99, 1.879M and 1.244M respectively. Only about 16k triangles per frame could be rejected by a simple test against the inner rectangular deck slab. The extra cost is unlikely to be justified. Examine static batches and reflected visibility next.
