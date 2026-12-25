# Shrubs keep their shape as you approach

Simon, 22 December, beside the Gant pavilion: “When you get closer and farther away from it, they just completely change like multiple times.”

## Worked

- The lighter meshes of a shrub were other plants. `keep()` skipped a leaf before drawing its random numbers, so everything after it landed elsewhere. Now every mesh goes through the same motions and only leaves out leaves.
- Each leaf has a rank and knows its root. The shader closes the leaves above the share that belongs to the distance and lets the others grow, for each plant by its own distance and by the lens. A mesh only lacks leaves that have already closed, so changing it shows nothing. This covers all shrubs, clipped box and yew, hedges, cypress, spruce, bamboo and the balls of box.
- `tests/steady.test.mjs` compares the leaves on both sides of every change. The spot `gant shrubs` in the flicker test looks at the real place, and `--returns` arrives there from afar and from close by. The worst patch differs by 5.6 of 255.
- Distant trees were sent leaves that the shader had already closed. More steps past 150 m save 0.1 to 1.3 million triangles without changing a pixel in the four views compared.
- One tall yew stands in each of the first two western beds before a thick hedge, measured from A47222 and A45522S.
- The balls on the barge steps are cut round and dense, as in A45420S.

- Nothing hidden behind a wall was left out any more after release 15: giving plain finishes one vertex layout turned the boxes of the scene into shapes that `cover.ts` does not know. They stay boxes now. Avenue 11.1 to 9.7 million triangles, esplanade 6.9 to 5.5, with about 120 to 160 fewer draws.

## Did not work

- Splitting tree crowns into sectors to skip the far side. Tree leaves are 4 to 17% of the triangles in the ground views, and 10 to 30% of the far leaves show through gaps.
- Comparing whole frames of a walk. Things that pass in front of the shrubs drown the change. Look at the shrub alone, or compare leaf by leaf.

## Open

- Flowers keep their places between meshes, but their size still steps.
- Small cones by the Mulhouse house, behind the new yew, are not in A47222.
