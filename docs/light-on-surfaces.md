# Light kept by the surfaces themselves

Simon, 24 December 2026: "are we using a sota strategy for light tracing? let's not do hacks, do this properly. remember: goal is to pre bake crazy photorealism". This is the plan for how the walk's light is kept. It takes the place of the cubes of `baked-walk-light.md`, which will get no more mends. The new tracer has a plan of its own.

## Why the cubes had to go

The old store cuts space in cubes and keeps a small picture for each way a face can look. A dot on the screen guesses which picture is its own from where it is. Every fault we chased came from that guess: two faces in one cube, narrow rims with the light of what lies behind them, pictures side by side that disagree. The narrower a thing, the worse, and shop fronts are made of narrow things.

## The new way

A surface knows its own light. Nothing is guessed.

1. **Each copy of a shape has samples of light on its surface,** 2.5 to 5 cm apart where people come close and up to 45 cm apart far from any walk. A corner mixes the three samples nearest to it that look its way. So light grows with the surface and not with the number of triangles: more detail in a shape costs no more light. The value of a sample is not the light at its place. It is solved by least squares, so that what the card blends across the triangles comes closest to the light of many points spread over them (Kavan, Bargteil and Sloan, "Least Squares Vertex Baking", 2011). Shapes are shared by many copies, light is not: each copy has its own numbers.
2. **Large flat faces have a light picture as well**, as their corners lie too far apart. The picture lies in the face's own plane, and its first and last spots lie exactly on the face's edges. A corner knows its place in it. Paving that rises by millimetres still counts as one face: the spots lie on the real surface.
3. **The sun is kept apart and finer**, as its edges are sharp: a spot each 1.25 cm, only where an edge crosses. Elsewhere one number does.

A triangle whose three corners name the same picture reads the picture, any other one its corners. If the picture has not come yet, the corners answer. So there is always light, and it only gets finer.

Marquetry's simpler steps move no corner, and a corner finds the same samples in whatever piece it lies. So pieces meet without a seam, in all steps, and nothing further is needed. A lightmap in the usual sense breaks there: a simpler step runs across the seams of its picture (which is what happens in Unreal with Nanite).

## What a spot holds

The light of the half of the world that the face looks at, not one brightness: relief in shade and gloss need the way it comes from. The model is Activision's (Roughton, Sloan, Silvennoinen and Shirley, "Hemispherical Lighting Insights", ATVI-TR-24-01, 2024): the light on the plain face, exact; how much of it comes from all round; and the way the rest comes from. The solving is done in the linear form (constant, x, y, z in the face's own frame), the packing after it.

The unit stays: ground of paint 1 under the open sky. Sun, sky with thrown back light, and the sun's own thrown back light come apart from the tracer.

## Points that must not count

- A point inside another body, such as the foot of a pillar in its base, is black, and nobody sees it. In a fit it darkens all around it. Each point counts by how much of the world it sees: looks that end within 10 cm, or on the inside of something, count as nothing.
- A sheet has two sides with a light each.
- The place beyond the end of a face has no light. The solver leaves it to its neighbours.

## Files and card

A shape is shared by all its copies, light is not. So the two are kept apart, and what is the same for all copies stays with the shape.

- **With the shape:** where its samples lie and which way they look, about 4 bytes each, and the planes of its large flat faces. The files of the shapes stay as they are: whoever unpacks a piece, beside the page, finds the three nearest samples of each corner and writes them behind its corners. That takes 16 bytes a corner on the card and nothing over the internet.
- **For each copy:** where its lists of light begin and where its pictures begin.
- **The lists of a copy:** 5 bytes a sample. There are two, a rough one with a sample each 45 cm, which is there for every copy in sight, and a fine one for what is near. A corner knows its samples in both, so there is always an answer.
- **Pictures of faces** are cut in pages of 64 x 64 spots, each step half as fine as the last. Which pages come follows from how large a spot is on the screen, as with shapes. The coarsest step of all of them is always there.
- **Fixed room on the card:** 128 MB for lists, 128 MB for pages. What nobody looks at gives its place away. So the fair can grow and the memory does not.

The card's choice of pieces, the store of shapes and the draws need no change for this: a finish reads one more texel of its corner, and one row of its copy.

Three ways were left out. A number for each corner of each copy came to 6 billion numbers, as ornament has far more corners than its light has shapes. Light inside the vertices of a shape would be simplest, but needs a shape for each copy, and shapes stand dozens of times. Light in the pieces, a block for each copy, would load the light of all copies wherever one of them is near.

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

### Samples or a value on every corner

The same view, only what lies on curved or small shapes (32,575 corners), against the same long trace:

| what a corner says          | samples | off by over half a stop | 99 of 100 dots within |
| --------------------------- | ------- | ----------------------- | --------------------- |
| a value of its own          | 32,575  | 1.75 %                  | 0.73 stops            |
| the nearest sample, 2.5 cm  | 28,931  | 1.75 %                  | 0.72                  |
| three samples mixed, 2.5 cm | 28,931  | 1.88 %                  | 0.78                  |
| three samples mixed, 5 cm   | 22,973  | 2.18 %                  | 0.79                  |
| three samples mixed, 10 cm  | 15,181  | 2.70 %                  | 0.87                  |

Mixing costs a hair here and is needed all the same: with only the nearest one, a smooth body such as a statue shows a patchwork.

## What it will take for the whole fair

Counted on the shapes of release 48. These are estimates until the first whole bake.

- Within 150 m of the squares of the fair lie 4.0 million square metres of surface, 0.65 of them ground. With 5 cm at the closest and a fortieth of the distance beyond, that is 540 million samples and spots; with a twentieth 255 million. Leaving out what nobody can see takes away a good part (round the bridge shops half of all flat faces).
- So 1 to 2 GB before packing for the way over the internet, fetched by what is near, as shapes are.
- The trial at the bridge traced 7.5 million points with 192 paths each in ten minutes on four cores. Two points a spot for the whole fair is some 85 times that: an hour on 20 machines with today's tracer.
- On the card: 16 bytes for each corner in the store, and the fixed room for lists and pages. The live shadow maps (198 MB) can go once leaves, water and moving things have an answer of their own.
