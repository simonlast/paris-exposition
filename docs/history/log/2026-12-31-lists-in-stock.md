# Lists on the card are used again, and setting off forgets nothing

Measured on the Mac mini (31 December, 23:02 UTC): while one turns, 95 MB blocks were made on the card three or four times in four
seconds, and two of three pictures over 110 ms came with one.

- **The list of corners of each view** (`out` in `src/marquetry/chooser.ts`, 24 million corners at first) was destroyed with its view and
  made anew for the next mirror. It now goes to the stock (`stock.ts`) and the next view takes the smallest that will do, up to twice
  as long as asked for. Twenty mirrors in a row: seven more lists of 9.6 MB before, none after the first twelve now.
- **What showed lately of loose leaves** (`recalled.ts`) was wiped at each change of the picture's size, and the size changes just as one
  sets off. So the first picture of a walk drew every hedge whole. It is wiped only when the dots become more, at rest.
  In the test's meadow: 83,000 triangles instead of 133,000 in that picture.

Tests: `stock.test.mjs`; "mirrors one after another" and "more dots at rest" in `hard.js`.
