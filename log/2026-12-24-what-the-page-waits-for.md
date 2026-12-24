# What the page waits for before it builds

24 December 2026 · Open the scene faster as detail grows

## Worked

- `node tools/proof/holds.mjs` now also says when each thing came that the opening waits for: the finishes, the gilding, the city's plan and houses, the light. A file that seems late may only be waiting for another. On a machine with four cores all pictures of the finishes had come after 3.3 s, and the finishes still came after 5.5.
- **What they waited for were the shapes.** Goods in the shops and the gilded groups lie in the same 45 files as everything that the workshop makes. Nothing was handed over until the last of them was unpacked, and theirs were the last in the line. That rule is only needed where a light and a full version of one shape come in two files (`src/workshop/index.ts`). Otherwise each file is now handed over as it comes, those without a job of their own come first, and whoever waits for a name hears of it at once (`cameMade`).
- **The houses of the city hold up nothing.** A worker raises them from the survey at every visit. Only the picture of the ground is needed at first, and the houses once the pavilions stand (`src/backdrop/paris.ts`). The upper Seine joins the water then.

- **The bridge needs nothing from the workshop**, although the page waited for all 45 files before it built it. Found by noting every shape that was asked for until the bridge stood: none. It builds while the files come, and so does the light of the walk, which is first needed for the shaders.
- **The heads of the library are unpacked once.** The page and the worker that reads its files each did that, 0.6 s here on the page. The worker now hands over a copy (`opened` in `src/marquetry/library.ts`).
- The volume of bounced light is put together four bytes in one go: 98 instead of 228 ms, the same bytes.

- **The large faces that hide things are found when the site is built.** Of 63 MB of finished shapes, 56 were places and corners that only this search still read (`facesOf` in `src/renderer/cover.ts`), some 400 MB once unpacked. It hangs on the shape alone, so `tools/libraryPage.js` hears of its answer and writes it beside the shape (`walls` in `src/workshop/pack.ts`). 7.4 MB are left. A page with all numbers finds the same 25,377 faces of 464 meshes, by a sum over all corners. With all of this the joining begins 14.6 s after the start here, and 17 to 18 before.
- To find such a reader: `needed` in `tools/libraryPage.js` is where a list is marked. Keep the stack of the first call for each and add up the bytes.
- **The list of the first view fits any machine.** Release 46 went live without its file: the shapes of the build on GitHub lay in slightly other places than on the Mac, so the list was left out, with one line in a log. A visitor fetched 230 MB in 5,700 requests in place of one file of 86, and entered after 21 s and not 17. The list now names every shape by its mark. A build on GitHub stops if less than nine in ten are found.

## Did not work

- Reading `probe` in a module that `tools/libraryPage.js` loads before it sets the probe: the page then opens as for a visitor and never hands anything over. That tool must import nothing that leads to `src/renderer/profiling.ts`.

- On four cores hardly anything is won by waiting less: the building then shares them with the files, so the joining begins only about half a second sooner. What counts is a machine with cores to spare.
- Leaving out the wait for the shaders' translator, which a finished build never needs: it is there before the shaders' file is, so it holds nothing up.

## Open

- The times on the Mac mini, for a first and a later visit. `holds.mjs` names every wait.
