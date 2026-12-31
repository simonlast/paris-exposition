# A mirror gets only the leaves that stand in it

31 December 2026

At Moser's garden and in flight 50 of the 60 slowest pictures were slow through a mirror. Taken apart on the Mac mini, a
strip of the pool's mirror with 442 x 497 dots drew 2.4 million triangles, 11 for each dot and more than twice as many as
the picture itself. It took 3.7 ms, and nearly as long in eight rows of dots, so the triangles set the time. 82 % of them
were leaves of trees.

A crown was put out for a mirror as a whole as soon as any of it could show there, and the strip told the trees its two
sides but not its upper and lower edge. A pool's mirror also got as many leaves as the screen would need, with half the
rows.

Now whoever draws a small picture tells the windows through which it shows anything (`windows` in `PlantsFor`,
`src/renderer/around.ts`), and how much coarser its dots are. Bunches of leaves that stand in none of the windows are left
out (`src/renderer/windows.ts`), at any distance. For panes of glass each pane is a window, so what only the wall between
two of them could show is left out too. The picture stays as it was, but for the pool's leaves, which go by the dots of the
mirror. The visitor's own picture is unchanged.
