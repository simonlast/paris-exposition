# Needles and darker crowns

## Worked

- Yew, cypress and spruce have sprigs of eight pairs of needles near by, and the nearest 900 sprigs get forty single needles each on a twig (`sprig` in `src/weave.ts` and `src/nearLeaves.ts`). The needles share their feet, so a sprig costs 25 vertices.
- The feathery tree at the gate (A46137S) grew again: wider, twice the leaf area, a thicker trunk and a darker green. It had been a wire frame.
- Young conifers have more limbs, and their sprays point outward (A47095, A47967S).
- Outer leaves are less yellow, and trunks are darker with darker furrows. The bank in A45420S now reads as one dark mass.
- Side veins of a chestnut leaf are unevenly spaced and the halves do not meet. Leaves differ in green, and some are blotched.
- Four trees stand behind the diamond pavilion where the air photograph and A45560S show crowns and the plans have nothing.

## Did not work

- Fat triangles as needles. Within half a metre they look like arrowheads.
- Stepping through sprigs without skipping wood. Wood sways too, so it was taken for needles 25 vertices at a time. A sprig has a rank and wood has none.

## Open

- The diamond pavilion looks about a fifth too small in A45560S.
- The close shapes of all shrubs take about 260 MB of memory, 80 of it for the spruce.
- The frame time has not been estimated. `src/trees.bin` changed, so the tree shade and the light need baking.
