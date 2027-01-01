# Lawns, meadow and beds are drawn like everything else

1 January 2027

**Why.** Grass was the last of the planting that the page laid out again for whoever looks: rings of tiles round the visitor, other rings for each mirror, and three meshes for three distances.

**What is new.** Each of the five forms of grass is one shape that brings its own levels (`src/plants/blades.ts`), and the chooser on the card takes it for the visitor, the mirrors and the sun. Nothing is listed again while one walks. The two drawings of a tile for the middle and the distance, and the rings, are gone.

**How.** The shader has always let blades down one by one with the distance, in the order of their rank, while the others broaden. So a level is the same tile without the blades that are down by then, and what one sees does not change with it. There are twelve, from all 3,400 blades underfoot to a single one beyond 40 m, where all have sunk into the turf.

**The gardens beyond the plots** had single tiles that followed the visitor. As copies that stand still they would be 350,000. So there 121 tiles are one shape of 6 m, standing on each green cell, and its blades are still picked by rank.

**Beds.** They were in pieces already, but pages without WebGPU still had the older way beside it: five levels, two sketches for mirrors and the sun, a mesh from the air, and plants that came late. Those pages now use `plain.ts` like trees do. With that no mirror lays plants out again, so the call for it in `around.ts` and `glass.ts` is gone, and so are the layers `leavesInGlass` and `roughPlants`. Windows and the river now show grass as well.

**Pages without WebGPU.** Our photographs draw there. With trees in pieces a first picture took over eight minutes for 43 seconds before, as each mirror and the sun drew every leaf of the nearest trees. They have a plainer one now (`plain.ts`).
Two more causes were found there. The first map of the sun came before `advanceTrees`, so it had every leaf of every tree: 11.7 billion triangles. Trees are laid out first now, and nothing is drawn before the eye is known. And what mirrors and the sun draw was never left out when they couldn't see it, so it is now put together by squares of 40 m. The first picture of A47096S has 182 million.

**Traps.**

- The levels go by the view height that the chooser takes for its slope (1,300 dots), as the shader counts in metres and knows nothing of dots.
- A blade grows up to 2.5 times as tall in the shader, so its ball has to hold that, or blades at the edge of the picture go.
- `stirred` in `shape.ts` has no user any more. Taking it out cuts every shape again, so it goes with the next change there.

**Not measured here:** frame times, which only the Mac mini can tell.

Finished plants went to the page in another order than a worker had made them in, as a worker can't tell
that the page cuts: the turf got a flower's shape. A job for plants and its result now say `whole`.
