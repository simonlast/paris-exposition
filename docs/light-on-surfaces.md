# Light kept by the surfaces themselves

Simon, 24 December 2026: "are we using a sota strategy for light tracing? let's not do hacks, do this properly. remember: goal is to pre bake crazy photorealism". This is the plan for how the walk's light is kept. It takes the place of the cubes of `baked-walk-light.md`, which will get no more mends. The new tracer has a plan of its own.

## Why the cubes had to go

The old store cuts space in cubes and keeps a small picture for each way a face can look. A dot on the screen guesses which picture is its own from where it is. Every fault we chased came from that guess: two faces in one cube, narrow rims with the light of what lies behind them, pictures side by side that disagree. The narrower a thing, the worse, and shop fronts are made of narrow things.

## The new way

A surface knows its own light. Nothing is guessed.

1. **Every corner of every shape has its light.** The value is not the light at the corner. It is solved by least squares, so that what the card blends across the triangles comes closest to the light of many points spread over them (Kavan, Bargteil and Sloan, "Least Squares Vertex Baking", 2011). Shapes are shared by many copies, light is not: each copy has its own numbers.
2. **Large flat faces have a light picture as well**, as their corners lie too far apart. The picture lies in the face's own plane, and its first and last spots lie exactly on the face's edges. A corner knows its place in it. Paving that rises by millimetres still counts as one face: the spots lie on the real surface.
3. **The sun is kept apart and finer**, as its edges are sharp: a spot each 1.25 cm, only where an edge crosses. Elsewhere one number does.

A triangle whose three corners name the same picture reads the picture, any other one its corners. If the picture has not come yet, the corners answer. So there is always light, and it only gets finer.

Marquetry's simpler steps keep some of the corners of the finer ones and move none, so they find their light without anything further, in all steps. A lightmap in the usual sense breaks there: a simpler step runs across the seams of its picture (which is what happens in Unreal with Nanite).

## What a spot holds

The light of the half of the world that the face looks at, not one brightness: relief in shade and gloss need the way it comes from. The model is Activision's (Roughton, Sloan, Silvennoinen and Shirley, "Hemispherical Lighting Insights", ATVI-TR-24-01, 2024): the light on the plain face, exact; how much of it comes from all round; and the way the rest comes from. The solving is done in the linear form (constant, x, y, z in the face's own frame), the packing after it.

The unit stays: ground of paint 1 under the open sky. Sun, sky with thrown back light, and the sun's own thrown back light come apart from the tracer.

## Points that must not count

- A point inside another body, such as the foot of a pillar in its base, is black, and nobody sees it. In a fit it darkens all around it. Each point counts by how much of the world it sees: looks that end within 10 cm, or on the inside of something, count as nothing.
- A sheet has two sides with a light each.
- The place beyond the end of a face has no light. The solver leaves it to its neighbours.

## Files and card

A shape is shared by all its copies, light is not. So the two are kept apart, and what is the same for all copies stays in the shape.

- **In the shape, for each corner:** its number, and its place in a light picture if it lies on a large flat face (which picture of the shape, and where in it). 12 bytes, the same for all copies.
- **For each copy:** where its list of light begins, how much of it is there, and where its pictures begin.
- **The list of a copy:** one entry of 5 bytes for each corner, in the order of the corners' numbers. Corners are numbered by how long they last: those that the simplest step still has come first, those that only the finest has come last. Marquetry's simpler steps keep some of the corners of the finer ones and move none. So the beginning of the list is already the whole light of the copy as seen from afar, and coming closer only means loading more of the same list. Nothing is sent twice, and nothing has to be swapped.
- **Pictures of faces** are cut in pages of 64 x 64 spots, each step half as fine as the last. Which pages come follows from how large a spot is on the screen, as with shapes. The coarsest step of all of them is always there.
- **Fixed room on the card:** 128 MB for lists, 128 MB for pages. What nobody looks at gives its place away. So the fair can grow and the memory does not.

The card's choice of pieces, the store of shapes and the draws need no change for this: a finish reads three more numbers of its corner, and one row of its copy.

Two ways were left out. Light inside the vertices of a shape would be simplest, but needs a shape for each copy, and shapes stand dozens of times. Light in the pieces, a block for each copy, would load the light of all copies wherever one of them is near.

## Proof before building

On the bridge at (3, -5), a view that failed twice with the cubes, 1.62 m high, both ways of keeping light are held against 2,048 paths for each dot of the picture (its own grain: 0.03 stops). See the table below.

| what holds the light             | off by over half a stop, within 8 m | whole view | 99 of 100 dots within |
| -------------------------------- | ----------------------------------- | ---------- | --------------------- |
| cubes, three layers from 5 cm on | 1.30 %                              | 3.29 %     | 0.97 stops            |
| surfaces, a spot each 2.5 cm     | not measured                        | 0.51 %     | 0.35                  |
| **surfaces, a spot each 5 cm**   | **0.17 %**                          | **0.82 %** | **0.42**              |
| surfaces, a spot each 10 cm      | not measured                        | 1.49 %     | 0.68                  |

Spots get coarser with the distance in all rows, so the whole view tells more about edges far off than about their size up close. With 128 paths a point the result is nearly the same as with 1,024 (0.89 % and 0.82 %).

Packed to 41 bits a spot (sun 8, brightness 8 as a logarithm over 13 stops, colour 2 x 5, direction 3 x 5) the picture is as good as unpacked. So a spot takes 5 bytes before any packing for the way over the internet.

## What it will take for the whole fair

Counted on the shapes of release 48. These are estimates until the first whole bake.

- Solid shapes have 79 million triangles, so some 45 million corners. At 5 bytes that is 225 MB unpacked, of which a page fetches what comes with the pieces it draws.
- Flat faces: half of them can't be seen from any walk (round the bridge shops 2,244 of 4,586 can), and get no picture.
- On the card: 5 bytes on top of the 30 or so that a corner has now, and the fixed room of 256 MB for pages. The live shadow maps (198 MB) can go once leaves, water and moving things have an answer of their own.
