# Leaves: less work at every step

27 December 2026 · Make trees and walking faster

At Moser's garden a quarter of what the page did for each picture went to setting out plants (live page in a container, 13 of 51 ms; the Mac mini needs about a quarter of that).

## Built

- **Leaves within arm's reach** (`src/plants/nearLeaves.ts`). Every step makes up to sixty of them anew, each from 133 corners, and each corner made a dozen small lists that were thrown away at once. They are now worked out in place. A step takes 2.6 ms instead of 5.9 in a test with four shrubs, and not one value of the 900 leaves differs over 160 steps.
- **Trees** (`src/plants/treeCrown.ts`). The list of leaves of each kind was written and sent whole at every step, though most trees need the same ones as before. It is now written from the first tree that differs, and trees that the edge of the picture cuts come last. In an avenue of 160 trees that is 147 KB a step instead of 300, with the same leaves listed at each of 150 steps, walking and turning.

## Learned

- The lists themselves take little time: the page gained less than a tenth on trees. What counts is what is sent.
- A list can be written twice before the card takes it, once for a pool and once for the visitor. The part to be sent then reaches back to the earlier one.
