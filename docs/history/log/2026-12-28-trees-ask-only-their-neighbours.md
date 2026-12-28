# Trees ask only their neighbours

28 December 2026 · Open the scene faster as detail grows

- **Read** in the mini's second visit of 55.43: 0.11 s of the page's thread goes into comparing every tree of the fair with every other, to leave out estimated ones within five metres of a measured one (`landscape.ts`), and to see which trees of the parks stand inside a wood (`greenery.ts`).
- **Now** trees lie in squares as wide as the distance that counts, and each asks only the nine squares around it (`closeBy.ts`). `closeBy.test.mjs` compares that with asking everybody, on 1,505 places.
- The same trees stand as before.
