# No piece is longer than a row of the store

The Mac mini counted that 919 pieces of the fair take 4,097 to 4,800 texels, while a row of the
store on the card has 4,096. Each needs two free rows side by side. With a full card the store threw
out others until there were two: 28.1 GB for 64 MB of long ones on 1.8 km.

## Worked

- `within` in `cut.ts` halves such a piece across its longest side, as often as needed. Both halves
  stay in the same step, so nothing opens between them and the same triangles are drawn.
- Tests: the same triangles at three distances, and a shape of loose triangles with many numbers a
  vertex, whose pieces were too long before (`row.test.mjs`).
- The store's own mend (bfba9dfc4) keeps rows aside for long pieces. It stays right, and has nothing
  left to do once all shapes are cut anew.

## Not known yet

- All shapes of the fair have to be cut anew for this. Nobody has counted there how many long pieces
  are left (none should be), or timed it.
