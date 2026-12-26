# Boxes for what the wind bends

Hidden pieces are found by their boxes only where a shader leaves every vertex where the shape has it. Garden plants and clipped hedges bend in the wind, so they had only their balls, and those took no account of the bending.

## Worked

- **Said by the shape.** `geometry.userData.moves` is the farthest that a shader carries a vertex, in the units of the scene. Balls and boxes get that much more room. Backs and tiny triangles of such a shape are still drawn, as bending may turn them.
- **Plants:** 1.6 cm, read off the wind in `beddingMaterial`: at most .4 times .03 and .004 along each axis. Only beds in pieces say it, where no leaf grows with distance. Grass doesn't, as its blades are stretched by the shader.
- **Test.** `tests/marquetry/pieces.js` has shapes behind the wall that a shader carries 1.64 up and aside, so that some show only because of it. Who leaps to a place before the wall misses 737 dots of them if the shapes don't say so, in both of two tries, and none if they do. With lighter shapes, which the test keeps for its speed, it is 317 dots.
- **Cost of saying too much.** With a reach of 0.62, 74 % more triangles were drawn behind the wall than with the balls that were too small. A reach should be as tight as it is safe.
- **In the whole fair, in software, 480×300, same coarseness (1.46), Ville de Paris:** triangles of plants drawn bare 1.76 to 1.09 million, of everything in pieces 2.23 to 1.56 million. With what was hidden left out as before the two goes, 9.4 million. Nearly as many show: 16,026 the new way, 16,012 the old, a moment later. Pictures with and without the two goes, taken one after the other, differ by more than 32 steps in 0.04 % of the dots.
- **Stray triangles** (see [the rest of a division](2026-12-24-the-rest-of-a-division.md)) are gone from the esplanade, also with 15.4 million triangles drawn bare.

## Did not work

- **A first version of the test was wrong.** It carried them only 0.61. One dot differed without `moves`, and we took that for a missing piece. Repeated 14 times, it swapped between the same two greens in 7 of them, also in pictures where nothing is left out: two surfaces lie at the same depth there, and whichever the card lists last wins. For plants, whose reach is small, no miss was ever seen. The room for the wind is there by reasoning.
