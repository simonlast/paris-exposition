# M45 walking and frame pacing

[Public revision 6dedeb639f00](https://github.com/simonlast/paris-exposition/commit/6dedeb639f00) · [Routes and checks](../../tests/motion.mjs) · [Machine protocol](M39-M5.md)

Rebuild the revision and run these separately on this M5 with no other render jobs. Run the sustained route even if the short suite fails.

```sh
npm run build
QA_DIR=.test/m45/isolated/m5 node tests/motion.mjs --m5
QA_DIR=.test/m45/isolated/soak node tests/motion.mjs --soak
```

Headless Chrome at 1925 × 1246. Starts count render intervals and completion includes waiting for the GPU fence at the end. Neither measures the panel directly. The first local QA run at 1922 × 1248 averaged 53.34 FPS backing away and 39.36 by the river. The subsequent machine tests overlapped site checks and the sustained test lost its path. Keep those as failed runs. These figures come from the separate repeat after the public checks ended.

| Route | Starts/s | Completed/s | Late callbacks | Interval p95 ms | GPU p95 ms | Result |
| --- | ---: | ---: | ---: | ---: | ---: | --- |
| DELZA backwards | 60.00 | 59.79 | 0 | 17.5 | 13.95 | Pass |
| Diagonal | 58.34 | 58.17 | 7 | 21.9 | 17.76 | Miss |
| Avenue | 59.06 | 58.90 | 4 | 19.3 | 15.58 | Miss |
| Crossing | 53.97 | 52.92 | 25 | 25.6 | 19.83 | Miss |
| River | 50.10 | 49.03 | 41 | 25.4 | 16.97 | Miss |
| Garden | 60.02 | 59.80 | 0 | 17.4 | 8.33 | Pass |

The short runs allow two late callbacks. Only two routes pass every limit. The river had 978 calls and 3.75 million submitted triangles at the sampled frame, versus 283 and 0.63 million in the garden. It spent 98 ms draining the queue. Separate the cost of submitting visible objects, their appearance in reflections and pixel shading before choosing a remedy. The crossing has a worse GPU tail than the river. Neither route compiled a shader during the measured section.

The isolated 72-second orbit covered 288.06 m with 57.64 completed frames/s and 166 late callbacks. All four final laps were at 60 starts/s with no late callbacks, but the first four missed the target in aggregate. Lap three dropped to 51.11 starts/s and its GPU p95 was 18.86 ms. Include the cold laps in future comparisons. A steady section alone would hide this failure.
