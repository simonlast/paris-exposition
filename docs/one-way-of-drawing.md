# One way of drawing

Simon, 31 December 2026: "Simpler leaves while you move seems kinda like a hack? Why not rethink how we are doing leaves in general", "Yes apply this everywhere not just leaves / Be more radical", and "Each element must be fundamentally more performant using our framework / No bespoke inefficient stuff".

So there is one way, for the picture, the mirrors and the shadows, and it lives in [Marquetry](../src/marquetry/README.md). It knows nothing of the fair.

## What always holds

1. **A thing is a chain of levels.** The chooser takes the coarsest one that is off by less than 0.75 of a dot of a window 1,300 high. Nothing else decides, and above all not whether somebody moves.
2. **The picture, mirrors and shadows ask the same chooser for the same chain**, each with its own eye. There is no second shape for a mirror and none for the sun.
3. **One dial.** If pictures come late, the allowance rises for everything at once.
4. **Each kind has to be cheaper than before at the same look**, measured by itself on the Mac mini, old beside new. If it isn't, its method is thought over again before it moves.
5. **Nothing draws beside it.** [ownWays.json](../tests/ownWays.json) lists each place in the code that still does, and `npm test` fails when one is added. After taking one out: `node tests/ownWays.test.mjs --shorter`. In a page, `renderProbe.joined.apart()` names every mesh that is drawn by itself or has no levels, with the reason.

## What a level carries

| What              | Why                                                                                                                                                                     |
| ----------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Shape             | Triangles, or clumps: one triangle turned to the eye for all matter in a cell of some dots. A clump holds as much area as what it stands for, so no edge needs blending |
| Error             | In metres, on one scale for both. It grows with each step and is never less than that of what it replaces                                                               |
| Colour            | The mean of what it replaces, as the light sees it                                                                                                                      |
| Cover and outline | As much of the background shows through as before, and the edge stays as ragged                                                                                         |
| Light             | Enough of the directions it holds to light it as a whole: for clumps the mean of the normals and of their squares                                                       |
| Shadow            | The same level throws it. Nothing may cast from a shape that isn't drawn                                                                                                |

A chain goes on above one thing: many copies that stand together, such as the plants of a bed, share levels for all of them. They are not asked one by one until those are too rough.

## Where a picture's time goes in Moser's garden

Live 55.85, walking, 1,798 by 1,167 dots, on the Mac mini. 5.6 million triangles are gone through and 1.0 million finished.

| Step                                    | ms now   | What it could be with shapes alone                                    |
| --------------------------------------- | -------- | --------------------------------------------------------------------- |
| Choosing pieces                         | 1.9      | 1.0, as a bed is asked once and not plant by plant                    |
| Depth of what showed before             | 3.6      | 2.1 with 1.5 million triangles. A sixteenth of the dots saves nothing |
| What hides what, and the second go      | 1.5      | 1.4                                                                   |
| Lists of the single triangles that show | 1.3      | 0.3: with few triangles whole pieces can be drawn                     |
| Finishing                               | 7.7      | 5.5, estimated. Triangles alone take 2.2, light 5.8                   |
| Steadying, sharpening, glow, last step  | 3.8      | 2.8 if the three steps at full size become one                        |
| **All**                                 | **19.8** | **about 13**                                                          |

So better shapes alone don't reach 10 ms. What is in the way is light: 5.8 ms for 2.1 million dots. Clumps are lit once each and not at every dot, which is why plants go first. The rest of the way is light that costs less per dot. The right column is worked out from single steps, not measured as a whole.

## What still goes its own way

Counted in the live fair on 31 December: what is drawn by itself, and in the code: what chooses by itself.

| #   | What                                                                                                    | Where                                                                     | What replaces it, and what is deleted then                                                                                                                                                                                                                                      |
| --- | ------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Coarser shapes only in motion                                                                           | the chooser                                                               | One allowance. **Done** in one-level                                                                                                                                                                                                                                            |
| 2   | Trees: leaves without levels, parts put in and out by the page, a crown of its own for mirrors and sun  | treeCrown.ts                                                              | One chain a tree, from leaf to crown. **Done** in plants-shared-2: a tree is one shape of leaves and one of wood that bring their own levels, for the view, mirrors and sun. nearLeaves.ts stays for beds                                                                       |
| 3   | Beds, hedges, lawns: levels end at one plant, rows of plants chosen by the page, `middle` and `distant` | bedding.ts, lawns.ts, meadow.ts, foliage.ts                               | Clumps and levels across plants. `fine`, `middle`, `distant`, the ladder of distances and the thinning go. **Done** for lawns and meadow in plants-shared-3: a form of grass is one shape that brings its own levels. The ladder of beds is left for pages without WebGPU alone |
| 4   | Rough masses for mirrors and for the sun                                                                | layers `reflectedCity`, `roughPlants`, `leavesInGlass`, `reflectedGround` | The same chain with the mirror's dots. The layers go. **Done** for all plants: `roughPlants` and `leavesInGlass` are gone                                                                                                                                                       |
| 5   | Sets with levels by distance                                                                            | crowd.ts, treeFeet.ts, city/greenery.ts                                   | Pieces choose. **Done** for buildings, furniture, gallery, candelabra and carvings in shared-way-1: `Tiers`, `hasVersions` and their LODs are gone. Plants followed in plants-shared-1, and Crowd is gone                                                                       |
| 6   | Heavier shape once somebody is near                                                                     | sculpture.ts, gilding.ts, cours, finest.ts                                | **Done** in shared-way-1: a statue is one shape, plain stone until its maps have come. finest.ts is gone                                                                                                                                                                        |
| 7   | Ground in rows, chosen by the page                                                                      | detail.ts, groundRows.ts, staticBatches.ts                                | **Done** in shared-way-1: ground and shop fronts are pieces like all else. groundRows.ts and the trimming in staticBatches.ts are gone                                                                                                                                          |
| 8   | Gravel and litter that follow the visitor (330,000 triangles)                                           | loose.ts                                                                  | A chain whose top is the ground itself                                                                                                                                                                                                                                          |
| 9   | Flags (240,000)                                                                                         | flags                                                                     | Pieces with room for how far they sway                                                                                                                                                                                                                                          |
| 10  | Leaves cut out of a picture, soft edges                                                                 | foliage.ts, shopStock.ts, frontMaterial.ts                                | Real leaves near by, clumps from afar                                                                                                                                                                                                                                           |
| 11  | Glass and panes (430,000 with what is in them)                                                          | cours, vitrail, bridge                                                    | Chosen as pieces, drawn from far to near. Only the order stays its own                                                                                                                                                                                                          |
| 12  | Mirrors with rules of their own: windows, pools, river, coarser by a factor for each                    | glass.ts, around.ts, riverCamera.ts, opposite.ts                          | One system: a mirror is an eye with its dots. The factors and the smaller size in motion go                                                                                                                                                                                     |
| 13  | Shadows: 0.2 of a dot and factors of their own                                                          | shadow.ts                                                                 | The same allowance in dots of the shadow's map                                                                                                                                                                                                                                  |
| 14  | Pictures on surfaces, by the nearest thing                                                              | keep.ts                                                                   | Asked by the chooser with the piece                                                                                                                                                                                                                                             |
| 15  | Dots of the picture, by lateness                                                                        | dots.ts                                                                   | The dial                                                                                                                                                                                                                                                                        |
| 16  | The hall of the Vitrail, threads, jets, fountains, sky, water                                           | a few files                                                               | Finishes that move stay as finishes, with their shapes as pieces                                                                                                                                                                                                                |

The order is that of cost in the audit: 2 and 4 with 3, then 12 and 13, then 5 to 7, then the rest. Moser's garden comes first as a whole place, beside the old.

The list had 104 places on 31 December (103 were counted, a lighter lamp for the river was missed), 83 after shared-way-1, 78 with plants-shared-1, 70 with one-shape-1, 52 with at-rest-1, 46 with own-shade-1 and 42 with own-hooks-1. Then the test also learned to count what the page puts away by itself, four places that nobody had counted; they and the city's layer for the sun are gone or listed, which left 42 again. With the plants in pieces (plants-rest-1) it is 26. What is left are soft edges, the lamps of the bridge and the few shapes that only mirrors or the sun see.

Drawn by itself and kept so on purpose: nothing yet. If one has to stay, it is named here with the reason.
