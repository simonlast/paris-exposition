# What lies beside comes first

26 December 2026

Simon, on the live site: walking and zooming "looks very low res and takes way too long to load up".

After opening, the page fetched 600 MB of shape files ahead, always in the same order, whole files of a megabyte and six at a time. Two things were wrong with that. Those 600 MB are the coarse half of the fair (counted in the library of 54.1: 1,101 MB in 1,256 files, the bands end at 160, 384, 592, 794 and 941 MB), so the fine shapes a few steps further on were never among them. And at 100 Mbit/s the six files under way held the line for half a second whenever the view wanted something.

- Files hold neighbours together. So the rest of every file that was just asked for comes first, the latest before all, and then the files beside it (`src/marquetry/nearby.ts`). Two hands do that for each one that brings the coarse files. At first it is the other way round, until the coarsest 150 MB are there: counted for the 289 places of release 54, a view needs 34 MB of steps on average, 22 of them from the first 160 MB of the library and 29 from the first 384. So 13 s after the door on a line of 100 Mbit/s most of any place is on the visitor's disk already.
- Only blocks that are not there yet are fetched, in parts that take about 0.12 s, on a slow line as on a fast one. None starts while somebody waits for a block.

Not timed on a card. A home line is what it is for: the Mac mini's own is so fast that it hardly shows there.
