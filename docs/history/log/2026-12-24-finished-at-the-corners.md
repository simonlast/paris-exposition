# Tiny triangles get their finish at their corners

24 December 2026 · Renderer, planting · no pull request yet

A card finishes dots in blocks of two by two, for every triangle that touches a block. Counted along the Cours-la-Reine, 1925 by 1246: each dot is finished 2.9 times, in Moser's garden 2.8 times. At the Cours more than half of that is leaves, whose triangles are some three dots wide, and one costs about 14 finishes for them.

## Worked

- **A triangle finished at its three corners** ([corners.ts](../src/marquetry/corners.ts)), as Reyes did in 1987 with its small patches. A finish asks for it with `#define FINISH_AT_CORNERS`. The program that finishes dots is then run at the end of the one that places corners, by rewriting the text, so no finish has to be written twice. What a dot learns from its neighbours a corner does without: nothing changes from dot to dot, all patterns are finer than a dot. How wide a dot is, it knows.
- **The card tells small from large in every picture.** With `#define SMALL_AT_CORNERS` a triangle keeps its dots if it fills four of them side by side, counted from what shows (shows.ts). All others go into a second list, drawn by the same finish at its corners. So one plant has veins on the leaves that are near and three finishes a triangle where they are tiny, and no distance has to be guessed. Garden plants use it.
- **What a corner can't draw it takes as a mean.** Leaves of garden plants first lost their mottled tone and came out some 3 % darker. The tone changes slowly across a leaf, so corners carry it, and the light of the veins is added evenly. A bed of pelargoniums and roses is now 2 % darker, and near by 5 % of the dots differ by more than 8 of 255 instead of 10 %.
- **It pays for beds.** On the Mac mini, in Moser's garden, all garden plants at their corners took the card from 31.0 to 27.7 ms (measured 25 December, before the card's choice above). With the choice it is 3.4 ms, and nothing flickers.

## Did not work

- **Leaves of trees at their corners save nothing**: 31.0 ms against 31.0 in Moser's garden and 15.6 against 15.6 at the Cours, though every leaf from 7 m on went that way and that is some 40 % of all finishes at the Cours. It was taken out again.
- A bright line on a corner. The pale rib of a leaf is narrow, but a corner on it spreads it over half the leaf, and trees came out paler. The finish now takes the mean of the rib.
- Taking all patterns for finer than a dot also took the flecks of sun off leaves close by. So the width of a dot is worked out from the distance.
- For an hour the leaves were not there at all and I took the bare crowns far off for right. The bare drawing and the finish counted their attributes differently. A test holds them together now, and `told().showing` shows at once if things are missing.
- Garden plants the same way: blossoms look right, green leaves came out black, as their veins need the width of a dot. Close by the veins must stay, so only the tiny triangles of such plants may go this way. That is what the card's choice above is for.

## Open

- `atDots` in switches.ts finishes everything at the dots as before, so one build measures both.
