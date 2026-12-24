# Memory beside the card

24 December 2026 · Renderer

- **Found.** On the Mac mini the new way took 16 GB where the old one took 11 to 12. Only a small part of the difference
  is on the card. Counted there by kind: 1.9 GB more in the browser's own lists, and 0.9 GB more of room shared by
  the page and the card's program, which counts in both.

## Worked

- **Room for sending.** The browser keeps as much room as was ever on its way at once, in both programs, for as long
  as the page is open. 40 pictures of 2048² in one go left 640 MB, two at a time 32 MB, and it was no slower. Pictures now
  go in portions of 32 MB (`roomToSend` in `src/renderer/pictures.ts`), larger ones in strips (`sendAhead` in
  `src/renderer/prepare.ts`). In the fair, in software: 930 to 240 MB in each of the two programs.
- **Shaders.** The browser holds about 5 MB of working room for a shader as long as the page holds on to it: 100 of
  them 552 MB, and 32 MB after letting go. A pipeline does not need its shader any more once it is made, so
  `src/marquetry/ahead.ts` holds one for a few seconds and makes it again if it is asked for later. In the fair, in
  software: the card's program from about 4.5 to 3.0 GB.
- **The list of what shows** was as long as the list of everything chosen, 394 MB at the esplanade. No more triangles can
  show than the picture has samples, so that is how long it is now (`fit` in `src/marquetry/shows.ts`). For that the
  triangles that show are counted first, then each draw gets its place, then they are written.
- Long lists of what is chosen get a third of spare room, not as much again.

## Did not work

- Portions for the ahead sending alone saved 110 MB. The same pictures went once more all at once in
  `src/renderer/keep.ts`.
- A picture of the page's memory as the browser makes it needs more than a machine of 16 GB has. `tools/pageMemory.js`
  and `tools/cardMemory.js`, run in the page before anything else, count who made what instead.

## Open

- What is chosen for the sun is still held after its squares are drawn, up to 498 MB.
- The page itself: shape files on the main thread after opening, tables that are kept here and on the card.
