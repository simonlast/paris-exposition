# The marble girl with the flower basket, seen from every side

22 December 2026 · French and foreign galleries

## Worked
- The girl of A47113 is a sculpted figure now, in place of three stand-ins built from balls and limbs.
- The figure at post 14 in A45594S and A45595S is the same statue. Turned to that camera, the new shape has the same bob, cape hem, forward arm and gap between robe and pillar. So the plates of 22 June check her side, which A47113 does not show.
- A47113 is dated 26 September and shows her between two mosaics, where post 14 has a door on its left. She had been moved. The scene keeps the place of June, and the third pedestal is gone.
- Pedestals measured against the slabs of the wall in A47113: 0.52 m wide and 1.12 m high, one block without a cap. They were 1.4 m with a dark top.
- The body is one TRELLIS run from a cleaned cut-out of the plate. The clean face of that run stayed. Its stepped hat went, and the bob was carved into the distance field of the figure: half widths read from the plate, depth from A45594S.
- Two fresh critics saw her numbered sheet among others, without knowing which was new. Neither found a joint fault. The first gave 2.5 and named the blank back of the robe and the torn sleeve tips. With both mended the second gave 1.5, the best of four sheets.

- Small white dashes ran along her creases, in the shade of the awning. The shortcut that skips the sun's shadow on faces turned from the sun asked a block of four pixels to agree. A card that takes one difference for the whole block sees only two of them, so lit pixels beside two dark ones lost their shadow. Now only lit pixels have a say (`litMean` in `src/renderer/shadow.ts`, which main had reached separately). It helps every curved thing in shade.

## Did not work
- Four wrong guesses at the dashes: polish, the reading of the surface map, the stored sky light, and `pow` of a negative number. Six copies side by side, each with one part of the material taken away, found the cause in one load. A camera that stays put reuses the last picture, so look away between two tries.
- The head shaped on its own at full detail, half an hour: the right profile, but a chipped surface and a boxy back.
- Joining head and body as two solids and thinning the result: flat faces of the block became long slivers, and the cast came out cracked. One even distance field for the whole figure cured it.
- Sharpening the head first (`paint.py`): it wiped out the fringe line and the shade of the eyes.
- Shaping in half precision on a processor without the instructions for it: five minutes a step. Plain 32 bit was 2.6 times faster with the same result.

## Open
- The figure at post 12 is cut off by the edge of A45594S and has no second view. Its pedestal stays empty.
- Close up, fingers and petals melt into each other, and the feet are plain pads.
- Her lowered lids, the strands of her hair, the folds down the back of the robe and the line of her mouth are inferred. The plate shows only a soft shade at the eyes, and no plate shows her back.
- Where she stood in September is not known.
