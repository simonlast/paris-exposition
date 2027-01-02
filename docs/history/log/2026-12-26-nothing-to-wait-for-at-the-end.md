# Nothing to wait for at the end

26 December 2026 · Open the scene faster as detail grows

On the Mac the first view stood after 8.2 s, and one walked after 9.0. In between nothing was drawn anew. The page waited there until not a single fine step was missing for eight pictures, for 0.8 s at most, and as some step nearly always is, it waited for all of the 0.8 s.

- Whoever still looks as they came waits for one picture. The scene was made ready for that very view.
- Whoever turned in the pictures waits until nobody would see that something is missing (`clear` in `world.ts`), and no longer for the last fine step.

Expected 0.8 s less on every visit from the gate. Not timed yet.

## Two slow corners of the building

A profile of the building (18 s in a container, about 3.4 on the Mac) shows hundreds of small parts and few large ones. Two were slow without need:

- The soft map of the haze outside the fair took 0.75 s here, as it made an object for each side of the outline and each of its dots. A worker makes it now while the first files come (`src/loading/beforehand`), and it takes half as long. Dot for dot the same.
- Each of the plants in the beds got a name of its own, put together from four numbers, to find its plot. One number does the same.

What is left is spread thin. The next large step can't be a faster builder, but less that has to be built before one walks.
