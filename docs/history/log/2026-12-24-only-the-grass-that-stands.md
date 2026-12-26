# Only the grass that stands is drawn

24 December 2026 · Moser's garden and the lawns beside the two palaces

Moser's garden is the slowest place of the fair (53 ms a frame walking, on the Mac mini). This is what the lawn round it costs, by counts. The mini's own profile of the place is still to come.

## Worked

- **More than half of the blades lay folded in the turf.** The shader lets blades down one by one with distance, but whole cells of 6 m were drawn with three fixed numbers of blades. At Moser 2.56 million triangles were in view for 0.91 million that could stand. `src/meadow.ts` now draws of each tile only the blades that can stand at its distance, in eleven steps, and no tile on a path or on the garden's floor. The blades of a tile were already kept in the order in which they go, so a step is a shorter list of the same corners and takes no memory of its own to speak of.
- Counted on the lawns alone, in thousands of triangles: Moser 2,972 to 1,365, beside the Petit Palais 2,674 to 1,614, west of the river 1,222 to 635, from 12 m up 1,278 to 840. Draws go up by up to 25.
- **The picture is the same.** Ten views drawn before and after: at most 130 of 576,000 dots differ, single dots at the edge of a blade, as places are added up in another order.
- Choosing costs 0.2 ms a frame on average while walking, against 0.04. Within 9 m the tiles are sorted singly, anew after every 0.3 m.
- `tests/meadow.test.mjs` holds that every blade that can stand is drawn once. It found that a cell on the border between near and far was drawn twice after a small step.

## Did not work

- The first comparison showed no difference because neither version drew grass: Vite adds `?import` to an address put together at run time, so the test filled another copy of the module than the scene read. Give such an address with its origin.
- The second showed thousands of stray dots, as the test's floor lay at 0. The turf is at 0.03 m, above the folded blades.

## Open

- The time it saves, on the mini.
- The formula for the share of blades stands once, in `src/meadow.ts`. Whoever changes how grass thins out changes both the shader and what is drawn.
