# A photograph that did not arrive

23 December 2026 · Interface

Simon saw no thumbnail for A48012.

## Good to know
- No file was missing. All 281 comparisons have their photograph and their thumbnail, and all 1,090 pictures of the archive and the orbs answered on the live site.
- An orb loaded the large photograph, not the thumbnail, and showed nothing until all of it was there. A48012 is the fourth largest: 686 KB, where the thumbnail has 39. It also stood in line behind the files of the scene.
- A picture was asked for once. The host now and then answers a good address with an error (seen once in one visit, on another picture). An orb or a tile then stayed empty until the page was reloaded.
- Which of the two Simon met can't be told afterwards. Both could happen to every comparison.

## Worked
- Orbs show the thumbnail, ahead of the scene's own files.
- Every picture of the page that fails is asked for three times more, at a new address each time (`src/pictures.ts`). An orb starts over with the next hover.
- `npm run check:sources` reads the thumbnail and photograph of every comparison and every thumbnail of the archive, and finds missing and cut files. A build stops when a listed thumbnail is missing.
- `npm run check:quick` opens every orb and the whole archive, and refuses one picture twice.
