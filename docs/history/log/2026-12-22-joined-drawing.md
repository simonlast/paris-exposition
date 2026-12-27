# Parts that share a finish are drawn together, and the river is mirrored only when it shows

22 December 2026 · the whole scene · renderer

## Worked
- **Joined drawing.** All fixed parts with one finish now sit in one object, and a single call draws the pieces in view. Every piece keeps its own test for walls and view, and its own distance steps. The garden went from 1,859 draw calls to 139, the esplanade from 914 to 127, the avenue from 1,223 to 460. Pictures of ten views, before and after, match. Where they differ by a pixel, a carving now keeps its fine version for longer. See "Joined drawing" in [ENGINE.md](../ENGINE.md).
- **The river's mirror.** The garden drew the fair a second time for a reflection, though no water is in sight there. One box round the slanting river held much of the fair. Short boxes now follow its banks, and the graphics card says whether any water showed in the last frame. In 29 random views, two of three mirrors had been for nothing. The garden went from 7.7 to 3.6 million triangles.
- **Beds, trunks and the trees' shadow copies** join too, about 7,000 objects. The doors of the Italian pavilion still swing.
- **Measured first.** On a hosted Mac, 2,000 separate objects took 24.9 ms and the same 6.4 million triangles joined took 10.6. [drawCost.mjs](../../../tools/drawCost.mjs) repeats the test.

## Did not work
- **WebGPU** with the card choosing the pieces took 12.0 ms in the same test. It gains nothing over joined WebGL and would mean rewriting every finish.
- **Writing a new list of triangles each frame** took 57.9 ms, because the whole list is sent again.
- **Reading corners from textures** took 11.8 ms, slower than plain joined drawing.
- Leaving meshes on a mirror's layer out of the join. Most shop rows are on one, so little was joined.

## Open
- Tree leaves, carved panels that melt between two versions, and glass are still drawn one by one.
- River, Cours and map need 81 to 87 pipelines, over the limit of 80.
- Joined shapes are kept twice in memory, as built and as joined.
