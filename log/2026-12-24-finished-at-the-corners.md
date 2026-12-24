# Tiny triangles get their finish at their corners

24 December 2026 · Renderer, planting · no pull request yet

A card finishes dots in blocks of two by two, for every triangle that touches a block. Counted along the Cours-la-Reine, 1925 by 1246: each dot is finished 2.9 times, in Moser's garden 2.8 times. At the Cours more than half of that is leaves, whose triangles are some three dots wide, and one costs about 14 finishes for them.

## Worked

- **A triangle finished at its three corners** ([corners.ts](../src/marquetry/corners.ts)), as Reyes did in 1987 with its small patches. A finish asks for it with `#define FINISH_AT_CORNERS`. The program that finishes dots is then run at the end of the one that places corners, by rewriting the text, so no finish has to be written twice. What a dot learns from its neighbours a corner does without: nothing changes from dot to dot, all patterns are finer than a dot. How wide a dot is, it knows.
- **Leaves of trees from 7 m on** use it (treeCrown.ts). At the Cours that is some 40 % of all finishes, in exchange for three a triangle. Both ways side by side, along the avenue and up into the crowns: every leaf has its shape, its light side and the flecks of sun.

## Did not work

- A bright line on a corner. The pale rib of a leaf is narrow, but a corner on it spreads it over half the leaf, and trees came out paler. The finish now takes the mean of the rib.
- Taking all patterns for finer than a dot also took the flecks of sun off leaves close by. So the width of a dot is worked out from the distance.
- For an hour the leaves were not there at all and I took the bare crowns far off for right. The bare drawing and the finish counted their attributes differently. A test holds them together now, and `told().showing` shows at once if things are missing.
- Garden plants the same way: blossoms look right, green leaves came out black, as their veins need the width of a dot. Close by the veins must stay, so only the tiny triangles of such plants may go this way.

## Open

- Not timed on a Mac. `atDots` in switches.ts finishes at the dots as before, so one build measures both.
