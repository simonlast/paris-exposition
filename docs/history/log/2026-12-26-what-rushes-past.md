# What rushes past the eye need not be finer than one can see

26 December 2026 · Draw extreme detail everywhere efficiently

On the last 1.8 km of the walk release 54 sends 25 GB of shapes, 9.4 of them for the eye and 7.6 for where it will be in a moment. Both ask for shapes that are at most half a pixel off, also of a wall that goes by at a jog, two metres away.

An eye can follow a thing that moves by up to about 27 degrees a second. Beyond that its picture slides over the retina, and the finest thing one still sees grows with the speed. So a piece may now be off by more in the same measure, up to two pixels (`src/marquetry/rush.ts`). What lies ahead hardly moves and stays as it was. Whoever slows down gets everything back at once, as the speed is known in each picture. A turn of the head changes nothing.

Pieces only meet without a gap if a coarser one is never allowed more than the finer ones in it. So the slowest line of sight into the ball of a step counts.

- Shadows, mirrors and what stands around the eye for a turn are as fine as before.
- `renderProbe.noRush` is the old way, `renderProbe.clock` the milliseconds of a picture where drawing takes longer.
- Test: `npm run test:renderer -- hard "rushing past houses"`. A fifth fewer pieces, no gap (1.1 % of the pixels are off), and at rest the same picture as ever (0.06 %).

## Did not work

- The slowest point and the farthest point of a ball, each by itself: balls of steps are often as large as their distance, so hardly anything got coarser.
- Counting on the example scene what it saves at 8 metres a second: nothing, as it has too little that is fine enough. Only the fair on the Mac mini can tell.
