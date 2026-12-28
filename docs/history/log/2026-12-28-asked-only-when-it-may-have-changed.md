# Asked only when the answer may have changed

28 December 2026 · Make trees and walking faster

Simon, 28 December 2026: "Remember : incremental progress", "And push hard on perf". In flight the page works 13.6 ms a picture on the Mac mini, and one picture in twenty takes longer than the 16.7 there are.

## Changed

- How sharp a surface's picture has to be was worked out for every one of them, twice, in every sixth picture. Each now remembers how far the eye may go until the answer can change at all (`levelAgain` in `src/renderer/keep.ts`). Most hang so far off that some metres change nothing.
- Whether a finish may be drawn in another way was asked of all 869 groups in every picture. It is now asked of those that aren't only repeated (`due` in `src/marquetry/again.ts`), about one in eight.

Nothing that is drawn changes.

## Checked

`tests/reads.test.mjs` flies past 150 pictures and gets the same answers as before for all of them. `tests/marquetry/again.test.mjs` holds in each of its cases that nothing is drawn anew that wasn't told of the picture before. In the live page, in a container: finishes 2.2 → 0.4 ms, sharpness 2.8 → 1.4 of about 60.
