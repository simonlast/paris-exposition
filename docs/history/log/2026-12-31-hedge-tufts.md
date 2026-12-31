# The court's hedge as tufts

31 December 2026. `src/plants/tufts.ts`, `src/plants/stretches.ts`, finish in `src/plants/bedding.ts`.

Half of the court's 36 million triangles were hedge, 10 to 30 m away. From 16 m on the hedge is now tufts: one triangle turned to the eye for all leaves in a cell some three dots wide. Its plants stay up to there and go beyond.

- **One shape for a whole hedge.** The eight halves are two hands, each planted four times in quarter turns, so two sets of tufts serve all. Tufts plant by plant save only half as much or less.
- **Made on arrival** by the worker that also grows single plants (`tuftsOf.ts`; two workers that start each other cannot be built, `tests/workers.test.mjs` holds that), 5 to 14 s in a container. Nothing is stored, nothing waits for it. The tufts then sweep in from 60 m, so no hedge changes all at once.
- **The plants go in lots** of 1.6 m, each a mesh that shows or not (`lots` in `stretches.ts`). At first the far ones were written out of one list each time one walked. A list that is filled again leaves the core's choice of pieces, so three.js drew all 20,000 plants whole: 150 million triangles and 72 ms at the court on the Mac mini. `tests/marquetry/hedge.mjs` counts what is really drawn.
- **Each tuft knows the distances it fits.** Eight steps, each a quarter wider than the last. Near and far ends of one hedge show different steps.
- **By size on the screen.** A long lens or a tall window keeps the leaves farther out. Standing or walking makes no difference.
- **Held against every leaf**, 16 pictures laid over each other: tone at 13, 19 and 13 m from above .99, 1.01 and .97 (today's leaves .91, .92, .91), contrast 1.02, 1.05 and .98 (1.12, 1.21, 1.13).
- **Blind judges** gave tufts and leaves 6 and 7 of 10 at 19 m, 5 and 7 at 13 m, where the dappled shade runs in stripes over the tufts. So they begin at 16 m, not at 12.
- **Tried and dropped:** softer dapples (the hedge goes flat, 5 to 7), tufts of uneven brightness (no nearer to the truth), one ellipsoid of leaves a tuft (no better than one number for how alike they lie).
- **Traps.** Without a `normal` three.js lights a triangle as it lies, towards the eye. The middle colour must weigh leaves by the light they get, or it is too dark. Leaves behind the outer ones need wider tufts, or the sky shows through.
- **Not timed** on the Mac mini yet, and not seen on film. About 40 MB of lists on the card.
