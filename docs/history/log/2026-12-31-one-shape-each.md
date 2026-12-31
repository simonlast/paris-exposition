# One shape for each thing, and one renderer for visitors

31 December 2026

**Why.** Simon: "it's probably worth just like burning this down so we get to a better state", about things that choose their detail by rules of their own, and about work for what is far or out of view.

**One shape each.** Furniture, lamps, balustrades, carvings, statues, shop fronts, the gallery and the Palais columns came in two to five versions, and the page chose one by distance. The chooser of pieces does this anyway, for each view and by dots. So each of these things is now one shape, and `Tiers`, `hasVersions`, `levels.ts`, `finest.ts`, `groundRows.ts` and the trimming of rows are gone. A thing painted by `kit.ts` stands once for the visitor and the sun, and no longer as two sets of copies.

**One renderer.** A visitor's page draws with Marquetry on WebGPU or shows the poster. `?core=old` is gone, and so is the quiet change to WebGL after a failure. A card that fails is started once more, then the poster says so and offers another try. Pages under development, and builds without `MARQUETRY=1`, still draw everything whole with three.js, because machines without a graphics card test with it. The last version with the old way is de78fc8e8, release 55.88.

**What looks different.**

- The beads of the shop fronts are now round in the river's mirror. They were eight-sided there.
- Wares, nails and carved panels no longer go at a set distance. They go when they are too small to see.
- A page without a card draws each thing at its finest, so its pictures take longer to draw.

**The list** had 104 places and has 83. One, the lighter lamp in the river's mirror, had been missed in the first count. The next group is the second shape that mirrors and shadows have, 24 places.
