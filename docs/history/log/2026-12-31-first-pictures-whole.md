# The first sixty pictures were drawn whole

31 December 2026 · Rethink how leaves are drawn

Behind the poster the Mac mini's card already took 2.07 GB of room for triangles, as much as later at the Cour des Métiers. It keeps the room for its fullest pass for good, and that pass was the main picture, with 13 to 14.6 million triangles in each of 27 pictures, where 8.3 are enough.

**Cause.** What shows is found out in a bare pass, and then only that gets its finish. A group of draws joins that pass once it was drawn bare twice (`bares` in `chooser.ts`). But draws are repeated from the first picture on, and each group is only drawn anew when it has its turn, one in 60 pictures. Counted in the live page with a pretended card: of 820 groups 43 were bare in the third picture at full size, 57 in the fourth, 73 in the fifth, and so on. All others were drawn whole, with all that hides.

**Mended.** Once is enough, so all groups are bare from the second picture on. In the live page with that one change: 807 of 820 in the second picture. The other 13 are never drawn bare.

**Test.** `node tests/marquetry/opens.mjs` counts the triangles of each pass. It fails if from the third picture on the main one draws more than half of what was looked at. Before the mend it failed for pictures 3 to 5.

**What is left.** The first fine picture looks at three times as many triangles as those a second later, as all leaves are new then. Finer and finer pictures up to that one don't lower it.

**Not known:** memory and time to the door on the Mac mini.
