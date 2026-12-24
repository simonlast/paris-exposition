# What the page need not work out itself

24 December 2026 · Open the scene faster as detail grows

A later visit fetches almost nothing, so what holds it up is the page's own work: about 13 s here before the joining, half of that on the Mac mini.

## Worked

- **Things that are quickly made but large to fetch are made by workers at every visit** (`src/beforehand`): the carving over the arches, Dumas' beaten metal and three painted fields of the Cours. They begin before the renderer does and are ready when the page comes to them. What is missing the page makes itself, with the same result. Fetching them in place of that would have cost some 15 MB.
- The trees are read by a worker of their own (`src/trees.worker.ts`), which then works out clusters, leaf pictures and mirrored crowns, one tree after the other. The volume of bounced light is put together where it is unpacked.
- **Bounds and normals of plain shapes** (`src/geometry/measures.ts`). Three calls several small functions for every point. A plain loop finds the same numbers to the last bit in two fifths of the time, for every shape of the fair at once.
- The arches in half the time: plain lists, and the four rounds that bend normals back stop once a round changes nothing. Crowns likewise. The blades of a lawn ask nine times a tile whether they stand inside, now from a flat list.
- Checked by the sum over all lists of 69 things made by the old and the new code: arches folded and not, fields, crowns of every tree. All the same.

- **Every cut is kept under a mark of the code that cuts** (`code` in `tools/pieces.mjs`): shape.ts, cut.ts, measure.ts, likeness.ts and the writing half of file.ts. Two lines in shape.ts that only took over what a worker sent would have had all 8,088 shapes cut anew at the next build. They now stand in `src/world.ts`. Change those files only to cut differently.

- **Three small ones on the page** (after the first round): what a finish does with its pictures is found once for each text and not once for each slot (`src/renderer/reads.ts`), how fine a picture lies on a shape without a list for every triangle (`stretches`, a third of the time, the same numbers), and only the lists of shapes are taken over from the workshop's answers, not thousands of small notes. About 0.4 s of 14 on four cores.

## Did not work

- Making the painted noise faster: the page's compiler already does all that can be won. It has to be done elsewhere, not better.
- Packing the bounced light tighter, by storing steps between neighbours: 13.4 in place of 15.4 MB. It is noise from tracing, so not worth a slower start.

- A machine with four cores wins only about half a second: the workers then take their time from the page. So there is a second one only where there are more cores.

## Open

- The rest of the page's work is spread thin over hundreds of builders. The next large ones are the raising of beds, the lists of signs and what the joining does.
