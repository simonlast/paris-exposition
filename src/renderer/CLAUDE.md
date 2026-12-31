# src/renderer

How the fair is lit, finished and brought in. The library that draws the triangles is [Marquetry](../marquetry/CLAUDE.md). [Rendering](../../docs/rendering.md) and [loading](../../docs/loading.md) explain the parts.

- **Knows no building.** No name of a place, no position of one. A place that needs something special says so on its mesh.
- **Pictures first, then times.** A saving that shows is not a saving. Compare still and moving pictures before you measure.
- **Nothing new while walking.** No shader, large buffer or picture may be made in the middle of a walk. Prepare it before the door opens, or send it in small parts.
- **Few programs.** A new look is a branch or a number in a program that exists. A frame may use 80 pipelines.
- **One way.** Extend the way things are drawn instead of adding a second one beside it. Visitors have no other renderer. Without `MARQUETRY=1` a page draws all shapes whole with three.js, for machines without a card.
- **Say what you measured.** A time counts from the Mac mini, against the release before, at the same places. A container shows pictures and counts, not times.
- Write down what failed, on the page of the subject under "Tried and dropped".

## Check

    npm test -- renderer
    npm run test:renderer            every frame of twelve ways to move, then WebGPU against WebGL
    node tools/pictures.mjs          pictures per shader: a Mac refuses more than 16
    npm run perf:check               estimated times against main

Then hand the commit to the release thread for pictures and times on the Mac mini. If a changed file went into the shadow map (`tools/shade/made.json`), say so: the map must be made again there.
