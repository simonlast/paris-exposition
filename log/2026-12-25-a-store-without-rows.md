# A store without rows, and a view that comes back

With 1 GB of room the store on the Mac mini took in 43.6 GB in one opening and four minutes of
walking. Two things in it were wrong. Neither is timed on the Mac yet.

## Worked

- **No rows** (`room.ts`). A piece had to lie within a row of 4,096 texels, so that it could be sent
  at once. Ends of rows were lost, and 919 pieces that are a little longer threw out thousands of
  others. Now pieces lie one behind the other and may go on in the next row: the card lays them out
  by number anyway. What is given back joins what is free on both sides, and a piece goes to the
  shortest free run that holds it. With the sizes of 106,000 pieces of the fair, a store of 256 MB
  and the oldest going first:

  |                        | In use | Least  | Time   | Longest search |
  | ---------------------- | ------ | ------ | ------ | -------------- |
  | Rows, as in release 49 | 95.0 % | 70.5 % | 505 ms | 12.1 ms        |
  | Rows, bfba9dfc4        | 94.4 % | 93.0 % | 190 ms | 0.2 ms         |
  | No rows                | 96.5 % | 95.0 % | 165 ms | 2.2 ms         |

  Views may fill 94 % of the room, so with rows there was next to nothing to spare.

- **A view comes back** (`judge` in `store.ts`). When the views need a little too much for a while,
  they now get coarser by one notch. Before, it went on until the sums fitted, and as those hardly
  change over ten notches it went from 1.6 to 4.6 times coarser at once. Then it stayed there: what
  stands around the eye may cost the views two notches, but these were counted from the finest that
  was told, so each answer added to the last. `too little memory`, the second view: 4.2 to 4.6 times
  coarser and 2.6 to 2.9 % of the dots off, now 1.95 and 1.4 %. It also ended at one of two levels by
  chance, and once failed because of that.
- The walk of 30 m with too little room (what-comes-back.md): 12.9 MB instead of 14.5 with 16 MB of
  room, 5.5 instead of 6.0 with 19.

## Did not work

- Halving pieces that are longer than a row when they are cut. It worked, but has no use without
  rows, so it was taken out again.
