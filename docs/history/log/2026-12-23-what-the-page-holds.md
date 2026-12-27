# What the page holds on the graphics card

23 December 2026 · shop windows, photo comparisons · branch claude/project-thread-hawuqn

GitHub's Mac lost the 3D view on release 38: on the first flight up to the map, and minutes after the archive opened. So the question was whether a visitor who pages through the photographs loses it too.

## Worked

- `node tools/comparisonCost.mjs` now prints, after each photograph, what the page holds on the card: shapes, pictures, and the surfaces it draws into. `--rounds=2` goes through all of them twice, `--scale=2` draws as sharp as a visitor's screen. Every 25th line names the largest pictures. The counting is in `tests/cardMemory.mjs` and any other check can use it.
- Release 38.1 holds 4.5 GB for the first photograph: 2.7 GB of shapes and 1.8 GB of pictures. The scene's pictures reach 2.1 GB after ten photographs and stay there. A Mac with 7 GB for everything, as GitHub's, is too small for it.
- **A leak.** Every row of shop windows kept its own mirror picture for good once it had been looked at, up to 90 MB for a large one. It grew with every photograph and on every walk past shops. Now windows out of sight keep the newest 4 million pixels, about 150 MB, and give the rest back (`forget` in `src/renderer/glass.ts`). A window that comes back into sight after that is drawn again, as when it was first seen.
- That leak is small so far: thirteen photographs drawn here at `--scale=2` hold 139 MB of surfaces with the mend. At a quarter of the pixels the kept mirrors stayed below the limit, and ten photographs looked the same before and after. It adds up over many photographs, but it did not stop GitHub's Mac.

## Open

- The run through all photographs on the Mac mini, before and after the mend. It also shows whether the page's own memory, 1.4 GB at the start and 1.9 GB after thirteen photographs, keeps growing.
