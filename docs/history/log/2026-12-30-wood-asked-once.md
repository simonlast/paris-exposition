# What the wood of trees lacks is asked once a picture

A trunk stays until the finer one has come ([standIns.ts](../../../src/renderer/standIns.ts)). To find that out, every tree asked in every picture how rough each level of wood was, which cost the page about 0.17 ms of a picture in flight. The answer is the same for all copies of a level but for how far away they stand.

- Now each level is asked once a picture (`off` tells it for a metre away), and the nearest tree that is due for finer wood asks for all of them.
- 600 trees, 200 pictures, walking and flying, with wood missing at every level by turns: the same trunks and the same wishes to the last number, with 24 questions a picture for 284.
- `tests/crowns.test.mjs` counts the questions for 30 and for 240 trees. It failed before.
