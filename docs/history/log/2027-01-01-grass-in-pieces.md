# Lawns and meadow are drawn like everything else

1 January 2027

**Why.** Grass was the last of the planting that the page laid out again for whoever looks: rings of tiles round the visitor, other rings for each mirror, and three meshes for three distances.

**What is new.** Each of the five forms of grass is one shape that brings its own levels (`src/plants/blades.ts`), and the chooser on the card takes it for the visitor, the mirrors and the sun. Nothing is listed again while one walks. The two drawings of a tile for the middle and the distance, and the rings, are gone.

**How.** The shader has always let blades down one by one with the distance, in the order of their rank, while the others broaden. So a level is the same tile without the blades that are down by then, and what one sees does not change with it. There are twelve, from all 3,400 blades underfoot to a single one beyond 40 m, where all have sunk into the turf.

**The gardens beyond the plots** had single tiles that followed the visitor. As copies that stand still they would be 350,000. So there 121 tiles are one shape of 6 m, standing on each green cell, and its blades are still picked by rank.

**Traps.**

- The levels go by the view height that the chooser takes for its slope (1,300 dots), as the shader counts in metres and knows nothing of dots.
- A blade grows up to 2.5 times as tall in the shader, so its ball has to hold that, or blades at the edge of the picture go.
- `stirred` in `shape.ts` has no user any more. Taking it out cuts every shape again, so it goes with the next change there.

**Not measured here:** frame times, which only the Mac mini can tell.
