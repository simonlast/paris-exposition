# Going from rest to motion makes no large picture anew

Measured on the Mac mini (1 January, 00:12 UTC): blocks of 34 to 95 MB were still made anew while one turns, several hundred MB in
three seconds. They are not the mirrors': the main picture has 5.9 million dots at rest and about 2.1 while one moves, each with four
samples, and every change of that made the pictures in which it finds out what shows anew.

- **What shows** (`src/marquetry/shows.ts`): both pictures and the one of how far one sees come from the stock and go back to it.
- **The stock** (`stock.ts`) keeps things for a minute instead of ten seconds. What waits and what is in use together take no more than
  256 MB above what was ever in use at once, so the large pictures of a rest wait while one walks and the peak stays as it was. It lets
  go only once a picture is through: before, giving back the large ones threw out the small ones that were asked for next.
- **Shop windows** (`src/renderer/glass.ts`) had a small stock of their own. It is gone.
- **The river's mirror** has sizes in steps of 64 dots, or each turn of the head asked for another one.

Counted in "more dots at rest" (`hard.js`): large pictures made for the second and later changes, 0 dots instead of 144,000 to 1.5 million.
Tests: that one, and `stock.test.mjs`.
