# One river mirror for many pictures

28 December 2026 · Make trees and walking faster

Simon, 28 December 2026: "push hard on perf". Where the river shows in flight, its mirror takes 3 of the page's 14 ms and about 6 of the graphics card's 26. It was drawn in two of three pictures.

## Changed

- The water looked up what it mirrors by its own place, which is right only for the eye that drew the mirror. Some metres on, near things stood in the wrong spot. Now each dot of water first reads how far off the mirrored thing is and looks where that thing is for this eye (`mirrorAt` in `src/renderer/river.ts`). For the eye that drew the mirror nothing changes.
- So a mirror serves four times as far: 4 m where the nearest water is 60 m off (`stepLeft` in `src/renderer/riverCamera.ts`). On foot near the water it stays at 12 cm.
- The spare edge of the mirror now has to do for steps as well as turns, so no water looks past its rim.

## Checked

Quays, houses, boats and a bridge from three places, held against a mirror drawn for the very eye, mean difference of 255: 0.07 to 0.18 for the old way from 1 m off, 0.09 to 0.27 for the new way from 4 m off. In WebGPU and WebGL alike. What is left are things that one eye sees behind others and the other doesn't.

`tests/riverCamera.test.mjs`: wherever a mirror serves, all that the water looks up lies in it. A flight of 110 m takes 5 mirrors in place of 17, the 79 m after it 6.5 in place of 22.
