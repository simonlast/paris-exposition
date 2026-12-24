# Longer lists without starting over

The Mac mini found single frames of 180 to 300 ms on a walk with release 46, at the esplanade in every round, never with release 45. In one of them the page made 145 MB of buffers, as much in pictures, and 3,053 bind groups.

## Worked

- **What threw everything away.** Draws are written down once and repeated ([again.ts](../src/marquetry/again.ts)). `lists.again?.clear()` dropped them all in two cases: when any one group began to be listed in blocks, so each time something new comes into view (since the lists of blocks, new in 46), and when a view needed more room for its pieces or corners. All groups then went the slow way through three.js at once, for some frames.
- **Only the one that changes leaves.** `leave(n)` drops one record and keeps its place among the numbers for the next one. The others go on.
- **More room.** `renew()` writes the repeated draws down again with the longer list. The picture that holds the places of the pieces stays the same picture, with another texture in it, so nothing has to be drawn anew for it.
- Tests: `again.test.mjs` lets one leave in each of 810 frames, and swaps the list. In `check:webgpu` a view first stands with its back to the scene and then turns round, with room for 1,024 pieces at first (`pieces` in switches.ts): its lists grow, and the draws are still repeated.

## Did not work

- Naming the long frames from the sizes alone: of the mini's four, one fits the longer list. Whether the lists of blocks are behind the frames of 300 ms is to be shown by the count of repeated draws in each frame, on the mini.
