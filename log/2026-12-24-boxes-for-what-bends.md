# Boxes for what the wind bends

Hidden pieces are found by their boxes only where a shader leaves every vertex where the shape has it. Garden plants and clipped hedges bend in the wind, so they had only their balls, and those took no account of the bending.

- **Said by the shape.** `geometry.userData.moves` is the farthest that a shader carries a vertex, in the units of the scene. Balls and boxes get that much more room. Backs and tiny triangles of such a shape are still drawn, as bending may turn them.
- **Plants:** 1.6 cm, read off the wind in `beddingMaterial`: at most .4 times .03 and .004 along each axis. Only beds in pieces say it, where no leaf grows with distance. Grass doesn't, as its blades are stretched by the shader.
- **Test.** `tests/marquetry/pieces.js` has shapes behind the wall that a shader carries 0.61 up and aside. Without `moves` three numbers of the picture differ when one comes round the corner, so the balls alone did miss something. With it none differ.
- **Cost of saying too much.** With so large a reach, 74 % more triangles were drawn behind the wall than with the balls that were too small. A reach should be as tight as it is safe.
- **In the whole fair, in software, 480×300, same coarseness (1.46), Ville de Paris:** triangles of plants drawn bare 1.76 to 1.09 million, of everything in pieces 2.23 to 1.56 million. With what was hidden left out as before the two goes, 9.4 million. In all of them the same 16,026 show. Pictures with and without the two goes, taken one after the other, differ by more than 32 steps in 0.04 % of the dots.
- **Stray triangles** (see [the rest of a division](2026-12-24-the-rest-of-a-division.md)) are gone from the esplanade, also with 15.4 million triangles drawn bare.
