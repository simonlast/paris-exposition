# The river mirrors the way ahead

27 December 2026 · Make trees and walking faster

Simon, 27 December 2026: "buttery smooth". The river's mirror draws everything on its banks a second time. From the air it serves several pictures since this morning, but the one in which it is drawn took some 11 ms longer on the Mac, and the others didn't.

## Changed

- Whoever moves evenly will soon be in a place that is known now. The next mirror is drawn for the middle of the way on which it will serve, a sixth to a half of the things in each picture, while the one before still serves. Then the two change places. `riverMirrorAhead` in `src/renderer/riverCamera.ts` decides where and in how many parts.
- Since a mirror is now drawn ahead, the eye is at most half as far from it as before, so the water fits better. Straight above the river, where each picture needed a whole mirror, it needs half of one.
- After a stop, a jump or a sudden turn a whole mirror is drawn at once, as before.

The parts are parts of the things, not of the picture, as pools do it already (`Turn` in `src/renderer/staticBatches.ts`). What is seen through and the sky come last.

## Checked

`tests/riverCamera.test.mjs` flies, walks, turns, stops and jumps, and asks in every picture whether the mirror that shows still serves. On an even flight only the very first one is drawn whole.
