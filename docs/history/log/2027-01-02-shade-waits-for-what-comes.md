# The shade after a jump waits for what it shows, not for a clock

On the Mac mini, at 100 Mbit/s, the crisp shade came 8.6 s after a jump to the avenue and 10.9 s after one to
Moser's garden, though what is in the picture was there after 4 to 5 s. A record of each picture showed what it
waited for, and the code why.

- **For shapes that throw no shade into the picture.** What does is chosen apart (`views.cast` in `joined.ts`),
  but that ended as soon as the map of the sun lacked nothing for a moment. Then all that the map still asked for
  counted, for four to five seconds more. Now it stays for as long as a place counts as new.
- **For what nobody fetched any more.** A kept picture asks for its shapes only as it is drawn. A request that
  waited two seconds behind others is given up, and nobody told. Now that is news like a shape that came, so the
  map is drawn again and asks again (`misses.ts`). What was turned down at once is not waited for, nor, with a
  full store, a map that is drawn ever more seldom (`renewals.ts`).
- **For the squares of the large map close by.** Two of four came after 7.7 s in Moser's garden: they shared the
  line with a dozen squares further off and up to 96 parts of shapes. Now those within 48 m go first
  (`squaresNext`), and until they are there only six parts of shapes are on the line beside them.
- **Shut again and again.** Each step that came showed the next that was missing, and that counted as the shadow of
  a block. Now only what is more than twice as rough as it should be counts as one.

Tests: `tests/marquetry/misses.test.mjs`, `tests/squaresNext.test.mjs`. How long the shade takes now has to be
timed on the mini.
