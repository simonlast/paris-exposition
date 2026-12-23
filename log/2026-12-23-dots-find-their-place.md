# A dot works out its own place

23 December 2026 · Renderer · no pull request yet

## Worked

- **Counted first.** In the programs of the fair every corner hands on 17 to 45 numbers. Ten of them are in every finish and say only where the dot is: the way to the eye twice, and the place in the map of the sun.
- **[dots.ts](../src/marquetry/dots.ts)** leaves such numbers out of any program, by reading its text after the `#define`s. A dot gets its place from where it lies in the picture and how deep. Whatever follows from the place by numbers that are the same for the whole draw is worked out there. Coordinates that differ only by a stretch are handed on once, and what no dot reads is not handed on. Leaves go from 24 numbers to 14, plaster from 29 to 17, bark from 25 to 13, relief from 40 to 23, tiles from 17 to 7. Over all triangles, those for shadows included, 7.0 becomes 3.2.
- Only what is a plane over the triangle is moved, so a dot gets the number it got before. If a finish moves a place by itself, as flags do for their shadow, its numbers stay. All 163 programs of the fair still translate, and `check:webgpu` gives the same pictures (at most 0.05 % of the pixels).
- The garden of the real fair, drawn with `?gpu` in software with and without this, is the same: one dot of 522,000 differs enough to see, and 0.005 % by more than 4 of 255. Not covered by that: `core=new`, other views and a real card.
- Finishes of tiny leaves (`#pragma centroid`) hand on their depth, one number, as such a leaf may miss the middle of its dot.
- Finishes that were joined into one choose their coordinates by a number of the whole draw (`joinedKind`). The dot chooses as well as the corner, so they too are handed on once.
- What is written `centroid` asks for a spot that the triangle covers. That is not the middle of the dot, so light that was baked for each corner is still handed on.
- Beds moved the depth of their shadow by hand, in the corner. They now say `SUN_OFF`, the metres that stay free of shade, and the dot does it.

## Open

- On the Mac mini the south esplanade went from 45.6 and 47.3 ms to 40.1 and 36.9, but the store was full in both of the new runs, so how much of it is real is open. The garden shows no clear gain. Together with [only what shows](2026-12-23-only-what-shows.md) it is timed there.
- `vColor` keeps its fourth number where it is always 1.
