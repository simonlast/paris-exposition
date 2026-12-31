# Finishes that come late are taken up a few at a time

A finish for small triangles (`src/marquetry/corners.ts`) is made only once 25,000 of its triangles are in view, so often in the
middle of a flight. When it came, every list of repeated draws was written again in one picture: 279 lists on the Mac mini, and
that picture took 140 ms.

- A finish for draws that three.js makes by itself, such as the leaves of trees, is in no list. So nothing is written for it now.
- For all others only those draws are written again that the finish belongs to, and at most two of 72 parts in a picture
  (`refine` in `src/marquetry/again.ts`). The others keep their dots until then. The card is told in the same picture whose small
  triangles are drawn apart, so none goes missing. `tests/marquetry/again.test.mjs` holds both.

- Finishes asked for on the way through the fair are named in the later file, so the card makes them right behind the door and not in
  flight.

Not timed on the Mac mini yet.
