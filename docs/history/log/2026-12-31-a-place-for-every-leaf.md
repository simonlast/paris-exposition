# A place for every piece in the table of what showed lately

31 December 2026 · Make every drawn picture cheaper

> Measure and improve
>
> Simon, 31 December 2026

While the eye moves only those triangles of beds and leaves are drawn that showed lately ([how](2026-12-27-only-what-showed-lately.md)). Each piece has a place in a table on the card for that. A count on the Mac mini found that at the court, close to the hedge, only 11 % of what the bare step draws shows, and that 59,000 of the hedge's 115,000 pieces were drawn whole in every picture, large and small ones alike.

The table was full. It had 131,072 places, a piece looked at 4 of them, and one kept its place for 12 pictures after it was last looked at. As one turns, those that have left the picture soon hold more places than those in it. Freeing them at once, tried on the live page, left 58 places free of all: about 170,000 pieces are looked at there in each picture.

- **A place is free again once the last picture didn't look at its piece.** What such a piece remembers is of no use: it is drawn whole at once when it comes back, as before.
- **Twice as many places** (23 MB in place of 12), and a piece looks at 12 of them, in strides of its own. One after the other they form full stretches, and six times as many pieces found none.

A new test does just this on the card (`npm run test:renderer -- recalled`): 170,000 pieces, 30 pictures. Those without a place, before and after: standing 28.9 and 0.04 %, turning 57.8 and 0.1 %, turning fast 100 and 0.4 %.

What is drawn when is unchanged: whole at once what is new, stood at the edge or is passed closely, all others in their turn. The time on the Mac is open.

Raising the limit of 64 dots a block, from which a piece is always drawn whole, changed nothing at the court (5.37 for 5.25 million blocks). It was the first guess.
