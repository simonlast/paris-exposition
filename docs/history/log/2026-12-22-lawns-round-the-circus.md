# Lawns round the circus

Photographs: A47095 (La Maîtrise), A45551 (Studium Louvre) and the air photograph of 24 May 1925.

## Worked

- The planted plot before the south flight is a square on its corner, not a rounded oblong. Its south edges, read from the air, fall on the edge of the grass in A47095 when drawn through that plate's solved camera.
- A pointed lawn lies between the roses and the kerb. It was missing. Its outline is clear from the air. No ground photograph shows its surface, so mown grass is inferred.
- Both lawns before the Studium Louvre follow the air photograph. The flower beds of the earlier fit fall within 30 cm of it, so its frame could be trusted.
- Real lawns are not flat. In A45551 and A45506 the turf rises from the gravel in a rounded shoulder about 20 cm high and 70 cm wide, up to about 28 cm in the middle, and its edge wanders by a few centimetres. `src/ground/bank.ts` gives the outline (`ragged`) and the height (`bankHeight`). Pass `fine: 0.3` to `grassPlot`, or the shoulder has corners. Before La Maîtrise it is half as high (A47095).
- Measuring height from the skyline of a lawn: the ray over its far crest, with the outline known from the air, gives the height directly.
- Rays through the same clipped ball in three plates meet within 7 cm. That removed one ball and moved the others onto the lawn.

## Did not work

- Chairs placed inside `sized()` came out a quarter too large. Undo the scale for anything with a size of its own.
- `fringe` tiles that ignored the slope sank into the bank and left its foot bald. They now lie along it.

## Open

- In May the two long beds were four separate blocks each, growing towards the pavilion. We follow the roses and cones of September (A47206S).
- A45506 shows more chairs along the same edge than A45551. We follow A45551.
- The small ball lawn west of the main one: A46181X has two balls there and A45551 shows none where the nearer one should be. We keep both.
