# Trees far off hide each other leaf by leaf, and leaves share their corners

24 December 2026 · Renderer, planting · no pull request yet

Along the Cours-la-Reine the card needs 26 ms on the Mac mini. Of that it spends 6.6 ms on finding out what shows, before anything gets its finish.

## Worked

- **Counted first.** Seen from (153.4, -114) towards the trees, 5.1 of 7.3 million triangles of that part are leaves. Most don't belong to the trees close by, but to those more than 50 m away, a leaf of which is one to three triangles.
- **Bunches that lie close, for trees far off too** ([crownNumbers.ts](../../../src/crownNumbers.ts), `layered`). Such a tree shows its first leaves by rank, fewer the further away it stands. They lay at random over the crown, so every bunch of 16 reached across the whole tree, and a tree that peeked out anywhere was drawn whole. Now the ranks come in layers, each a fifth larger than all before it, and within a layer leaves that are near each other make a bunch. The same leaves show at the same size as before.
- **A ball round each bunch**, worked out once from the bent leaves of each tree, some 400 bunches a picture. Until then the ball of the whole tree stands in, which draws more but never too little.
- **Triangles share corners** ([shared.ts](../../../src/marquetry/shared.ts)). Each triangle needs a number, which took three corners of its own. The number now travels with its first corner, so the order is chosen such that each triangle begins with a corner that no other begins with. A leaf by the wayside takes 608 corners a bunch instead of 1,056, one at 30 m 176 instead of 240. Leaves of two triangles share nothing.
- **Hidden blocks of garden plants take fewer sums**: a box is turned once with its copy, instead of placing eight corners for each block.

- **Only what changed is sent** ([changes.ts](../../../src/marquetry/changes.ts)). For each picture the page tells the card where every bunch of leaves is. It sent all of that anew, and the mini found 5 to 8 ms a picture for it in Moser's garden. Now the list is held against the one sent before, 4 KB at a time. An avenue of 300 trees, walking: 2.42 MB a picture before, 1.58 of it in use, 0.63 now, for 0.8 ms of comparing in a container. It helps that a far tree keeps its bunches and their balls until it gets to its next layer.
- **The whole fair in software**, 1925 by 1246 with the wind stopped, with and without the bunches of far trees: no dot differs by more than 20 of 255, and fewer by more than 10 than between two pictures of the same commit, which differ by the grain of the film.

## Did not work

- **Far trees gave a tenth, not a half.** Leaves drawn there went from 5.15 to 4.6 million triangles. One sees through most crowns, so there is nearly always a gap that shows a bunch behind.
- One triangle for each leaf far away, instead of two: put aside unwritten. Leaves stand for more of their like the further away they are, so even at 200 m one is about 5 dots wide, and its shape shows.
- Comparing pictures dot by dot without two of the same commit beside them: the grain alone changes half of all dots by 1 to 5.

## Open

- Not timed on a Mac.
- Sending is still more than it need be when a tree early in the list changes, as all after it move up.
- Finishing what shows costs more there, 8.9 ms, and is as before.
