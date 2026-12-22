# The garden of Sèvres has its fountain, its reliefs and its animals

22 December 2026 · the esplanade · [south esplanade](../docs/places/south-esplanade.md)

## Worked

- Three more photographs are located: [A47066](https://collections.albert-kahn.hauts-de-seine.fr/document/x/617a7a42cf8b8968b337a4f9), [A47087S](https://collections.albert-kahn.hauts-de-seine.fr/document/x/617a7a42cf8b8968b337a50e) and [A47088S](https://collections.albert-kahn.hauts-de-seine.fr/document/x/617a7a42cf8b8968b337a50f). The first two were solved together on the piers, the urns and the hall's corner, and A45505 was solved again.
- The vertical air photograph settled the layout. Measured from the fountain, everything in it is the same on both sides to about 10 cm: pools, animals, piers and halls. The garden was drawn to that, and then all four cameras fell into place. The halls moved 0.4 m out, the fountain 0.65 m east, and the pier rows 0.44 m out.
- The museum's own page serves scans of 2000 pixels. At that size the lines of Bouchard's drawings, the tiles and the horn of the ram can be read. At 960 they can't.
- The lines on the fountain are traced from the plates and carried into metres with the solved cameras, then laid back over the plates to check.
- The fountain is measured from the plates: a round bowl, not a square one, and spouts on the axes above the steps, not between them.
- The floor is a picture of one quarter of the mosaic, turned four times. It is sharper than the tiles that were built before and costs next to nothing.
- Blondat's reliefs are holes in a sheet of wall: the torn edge is traced, cut along its line, and the gold ground lies 8 cm behind.
- Animals are cut from a field by rays that come from outside toward the spine. They come out smooth and closed, without a grid.
- Joints in a floor glint from above, because three.js keeps a bump equally steep at any distance. The Sèvres floor flattens its bump as a pixel grows (`sevresFloor` in `src/streetMaterials.ts`).
- The search for a way on foot steps two metres at a time and slipped through a thin row of piers. It now looks halfway too.

## Did not work

- The first picture on a page of the museum's site belongs to another document. Take the one named in the page's header.
- `eye` in a located view counts from the ground under the camera, and a `shift` above zero moves the picture down. Solved cameras count from zero, so take 0.62 m off on the terrace.
- The west hall stands 1.2 m nearer than its entry in `places.json`: `sevresSites.ts` moves it. A fit against the entry gave a camera that leaned by 7 degrees.
- The first pair of cameras fitted to 10 pixels and was still 14% too large, because the piers had been numbered one off. An even row can be counted wrong and still fit. Check the size against something that is not in the row.

## Open

- Inferred: the far sides of the animals, the two southern animals, how far the children stand out of the reliefs, the rooms behind the mouths, and which drawing is on the faces that no plate shows.
- Water lilies in the pools, and the brown border round each cone.
