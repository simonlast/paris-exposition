# A mirror gets only the leaves that stand in it

31 December 2026

At Moser's garden and in flight 50 of the 60 slowest pictures were slow through a mirror. Taken apart on the Mac mini, a
strip of the pool's mirror with 442 x 497 dots drew 2.4 million triangles, 11 for each dot and more than twice as many as
the picture itself. It took 3.7 ms, and nearly as long in eight rows of dots, so the triangles set the time. 82 % of them
were leaves of trees.

A crown was put out for a mirror as a whole as soon as any of it could show there, and the strip told the trees its two
sides but not its upper and lower edge.

Now whoever draws a small picture tells the windows through which it shows anything (`windows` in `PlantsFor`,
`src/renderer/around.ts`). Bunches of leaves that stand in none of the windows are left out (`src/renderer/windows.ts`), at
any distance. For panes of glass each pane is a window, so what only the wall between two of them could show is left out too.
The picture stays as it was, and so does the visitor's own.

A first version also gave a pool's mirror only as many leaves as its own dots need. In Moser's pool single leaves then became
large pale shapes, also at rest, so they stay as fine as before.
