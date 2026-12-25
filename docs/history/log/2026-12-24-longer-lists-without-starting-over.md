# Longer lists without starting over

Looking for the single frames of up to 300 ms on a walk with release 46, I found that all repeated draws were thrown away now and then. That was not the cause of those frames, but it is mended.

## Worked

- **What threw everything away.** Draws are written down once and repeated ([again.ts](../../../src/marquetry/again.ts)). `lists.again?.clear()` dropped them all in two cases: when any one group began to be listed in blocks, so each time something new comes into view (since the lists of blocks, new in 46), and when a view needed more room for its pieces or corners. All groups then went the slow way through three.js at once. Walking 16 m from the esplanade's middle in software, that was so in 7 of the first 19 frames, while things still came: 746 to 751 draws made the usual way instead of some 33. In the 26 frames after them it never was.
- **Only the one that changes leaves.** `leave(n)` drops one record and keeps its place among the numbers for the next one. The others go on.
- **More room.** `renew()` writes the repeated draws down again with the longer list. The picture that holds the places of the pieces stays the same picture, with another texture in it, so nothing has to be drawn anew for it.
- Numbers that changed for more than a quarter of the draws go to the card in one call instead of one for each draw.
- Tests: `again.test.mjs` lets one leave in each of 810 frames, and swaps the list. In `check:webgpu` a view first stands with its back to the scene and then turns round, with room for 1,024 pieces at first (`pieces` in switches.ts): its lists grow, and the draws are still repeated.

## Did not work

- **As the cause of the long frames.** The mini counted the draws in every frame of six walks at the esplanade: in the long ones 30 to 32 were made the usual way and 756 to 758 repeated, as in those around them. The long frames are the first picture for a pool's mirror. One frame at the Cours, with 145 MB of new buffers, as much in pictures and 3,053 bind groups, does fit a list that grew, but was not measured with that count.

The mini had 14 such frames in 12,162, seven on each two-minute walk that had them. They took 47 ms on average and their neighbours 30, so the mend is worth about 15 ms each time. It has not been timed on a Mac itself.
