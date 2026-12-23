# The city's shadow map no longer draws the fair

23 December 2026 · Loading

## Worked

- Two fixed shadow maps are drawn before the first picture: a fine one of the fair and a coarse one of the city around it. Both drew every tree of the fair, 250 million triangles together, against 27 million for the picture itself. Inside the fair only the fine map is ever read, so the coarse one now leaves out what stands wholly in there, with 25 m to spare. Its joined parts went from 148 to 56 million triangles.
- Three views from the air, one of them across the edge between the two maps, are the same to the last dot.
- Any shadow map can say what it need not hold: `leavesOut` in `src/renderer/joined.ts`.

## Did not work

- Compiling only the programs whose joined pieces stand in the opening view. 156 are linked before the first picture and 121 draw in it, but the view looks down the whole fair, so not one of the other 35 could wait. Most of those are small ones for shadows.

## Open

- Trees are 69 of the 102 million triangles in the fine map, with 21,000 for each crown.
- The gain in seconds on a Mac is not measured yet.
