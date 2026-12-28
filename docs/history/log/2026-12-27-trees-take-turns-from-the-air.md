# Trees take turns, seen from the air

27 December 2026 · Make trees and walking faster

Simon, 27 December 2026: "focus on big rocks that get us fundamental wins in perf". In flight each picture looked at every tree again and wrote its lists anew, a ninth of the page's work, though the eye had gone 1 m and no tree stood nearer than 25.

## Changed

- From 40 m up, where no wall hides a tree any more, the kinds of trees are parted into two halves with about as many trees. Each picture makes the lists of one half, and those of the other serve once more (`serves` in `src/plants/treeCrown.ts`). That ends when the eye turns, or goes farther than 8 % of the way to the nearest tree of a kind.
- What is about to come into view is listed ahead, by a twentieth of the eye's height.
- The leaves within reach aren't picked again for every picture of a flight.

## Checked

`tests/crowns.test.mjs` flies over 160 trees: none in view is missing in any picture, never more than 70 % are looked at in one, and whoever turns or stops sees what belongs there at once. Tried in the live page: 2,881 trees in each half, and the lists take 7.8 instead of 11.6 of some 115 ms a picture in a container.
