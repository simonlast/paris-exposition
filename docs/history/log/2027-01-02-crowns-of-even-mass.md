# Crowns of even mass, 2 January 2027

From afar a crown is drawn with a few larger leaves in place of all. How much larger was one rule for every tree, by how many leaves were left. But in a dense crown most leaves hide behind others, so the larger ones covered far more of the sky than all had. The clipped yew swelled by 58 % on its way to 220 m, a round chestnut by 21 %, and each step of a tree that one walks away from made it denser.

- **Measured for every tree.** `tools/plants/crownSizes.mjs` draws each crown from three sides, and finds for every level the size of leaf that covers as much sky as all leaves do: `src/plants/crownSizes.json`. It takes half a minute, and has to run again after `grow.mjs` or when the numbers of leaves change.
- As many triangles as before. Compared with the whole crown by the rule of the other shapes (`measure.ts`), a yew at 150 m is now off by 0.7 to 1 times what is allowed, and was by 3.4 to 9. A chestnut there is at 0.6 to 1.1, and was at 0.7 to 2.1.
- Tried and dropped: one rhombus for a leaf in place of two slivers, which makes a heap of plates, and leaves that grow about their middle, which changes next to nothing.
- `crownGeometry` counted corners with 16 bits however many there were, so a test that drew a whole crown saw only a part of it.
- `tests/foliage.test.mjs` holds the mass of four crowns to 3 %.
