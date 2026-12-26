# Hidden bunches of plants are left out before they are drawn bare

26 December 2026 · Renderer · no pull request yet

## Worked

- **Counted first.** On the Mac mini (release 55.18, Moser's garden) the garden plants near by are 6.2 million triangles in one draw, and 0.65 million of them show. 246 of 390 thousand blocks of 16 triangles hold nothing that shows, most because other plants stand before them. With every corner given up at once in the shader that draw still took 5.9 of 7.6 ms, so only fewer corners help. (`tools/proof/fates.mjs` and `parts.mjs --plants` on branch `claude/project-thread-f0rpf8`.)
- **Blocks are held against the depth picture one by one** (`sieve` in [chooser.ts](../../../src/marquetry/chooser.ts)). Until now that was asked of whole pieces, and a piece of a hedge nearly always has a leaf that shows. Where a block stands is worked out from its corners as they lie on the card, with the room that the wind needs. So nothing is kept for it, no file changes, and no finish. The first go leaves hidden blocks for the second, which asks again with what stands in the picture by then.
- Only shapes whose shader says how far it carries a vertex (`userData.moves`) are asked, as for the boxes of pieces.
- In a dense bed of roses and pelargoniums 62,499 blocks became 52,154, with the same picture standing and in the first frame after a leap: 0 to 4 of 576,000 dots differ, and 6 to 10 of 256,000 with strong wind. Those are slivers seen on edge, where a card's rounding puts a sample outside the triangle.

## Did not work

- **The first version flashed.** In the fair whole pictures turned into large grey walls and back, about 3 s after some leaps. One choice is drawn for up to 30 pictures while the eye rests, and its second go is made anew each time, but the counts of the second go were never set back. With wind in the leaves a few bunches come into view in each picture: a list of 25 blocks grew to 4,202 within 30 pictures, then spilled into the lists of the next groups, which were drawn with corners of something else. Without wind nothing comes into view, so no still test could show it. Now `rest` empties them, and no group can write beyond its own room.

## Open

- The time on a Mac.
