# What can wait stops at once

26 December 2026 · Draw extreme detail everywhere efficiently

30 jumps on live 55.21 (Mac mini, 100 Mbit/s): 20 places were complete after 1 s and 27 sharp after 3 s. The worst were the second in their list, such as A45494, with torn plants until 13.7 s. After each of the first eight jumps 110 to 170 MB came within 15 s, all the line can carry.

Traced in a container on the live page, with such a line and a pretended card, for four jumps in a row: all but the file of the place was the rough steps of the whole fair (`ahead` in `src/marquetry/library.worker.ts`), up to 600 MB. They only set out while nobody waits for anything, but six parts of 0.8 to 0.9 MB were on their way together. Whoever then needed one small step waited up to half a second behind them, and between two such steps the next six set out.

- **They stop** the moment somebody needs the line, and whole blocks that had come are kept (`src/marquetry/spare.ts`). The rest of each part is fetched later. They begin again when nobody has needed anything for 0.1 s. The same goes for the first pictures of places close by.
- **They stay away** from the moment somebody sets out until the view there is whole, for 10 s at most (`hold`, `seesAll` in `src/app/world.ts`).

In the container nothing of it was on the line for the first 5 s after a jump, where the live version brought 9 to 12 MB each second. There the hold was set to 5 s by hand.

**Not proven:** that this was why A45494 took 13.7 s. The pretended card doesn't tell what a view misses, so only the Mac mini can say.

**No files for all 289 places.** With one 14 of 20 were complete after 1 s and 18 sharp after 3 s, without one 6 and 9 of 10. That is not worth 8 GB.
