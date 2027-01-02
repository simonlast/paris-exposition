# Walls on the edge of a room

27 December 2026 · Stop surfaces changing shade while walking

Simon, 27 December 2026: "we need to eliminate this sort of bug and get our rendering extremely smooth and lifelike".

## Found

At the open door of the post office (from -206.9, -94.3, looking 313) pale stripes came and went on the wall beside the upper windows, others with every step. The hall's box in `src/baked/bounceGrid.json` ends exactly on the face of that wall. Whether a dot takes the light of the room or of the street is asked by comparing the two, so rounding decided, column by column.

Four rooms of the Collectionneur had the same fault and were widened one by one (`wider` in `src/renderer/bounce.ts`).

The doorstep there also flipped by 12 of 255 in broad bands: the threshold, the step before it and the floor behind it lay at exactly the same height.

## Mended

Every room's box now reaches 2 cm further on all sides, unless `wider` gives more. Faces that look outwards are still refused by the look ahead of 20 cm, so no outer wall takes a room's light. The threshold is 4 mm higher.

## Rule

A test for inside or outside must never lie on a surface that is drawn.
