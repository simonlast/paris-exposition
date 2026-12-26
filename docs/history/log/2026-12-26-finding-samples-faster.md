# Finding the samples of the walk's light about fifteen times faster

26 December 2026 · Prove the new renderer is better

With the walk's new light (54.2) the page finds, for every corner of every piece, the three samples nearest to
it. On the Mac mini this kept the four step workers busy for most of a visit's first minute at Moser's garden.

- A corner now begins with the three samples of the corner before it. They are mostly the right ones already,
  so little else has to be looked at (`beginAgain` in `src/marquetry/samples.ts`).
- Cells are three times as wide, as most of the space round a surface is empty, and only those within reach of the
  third best so far are looked at.
- A sample counts only within four distances along each axis. Before, cells of far away that share a slot by
  chance could give one, and which did hung on what else was loaded.

In node, 145,200 corners on a wavy ground with steps, 25 lots of samples: 11 to 15 s before, 0.7 s now. 426
corners differ (0.3 %), all beside a step where the old answer came from far away. What a corner finds is the
same in any order and with a finder that was never asked before (test).

Not measured yet: what a visitor gains on the mini.
