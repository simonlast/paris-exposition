# Finished shapes told in fewer words

28 December 2026 · Open the scene faster as detail grows

- The files that describe all finished shapes come before the scene can be built. They held 8.8 MB, of which 2.3 MB said how large pictures lie on each shape and 1.2 MB repeated the same lists.
- Long lists of numbers that grow evenly are kept as differences, and an entry that is the same as an earlier one is told once (`tools/shapes.mjs`, `stored.ts`). All 41,228 lists of the live files read back without a difference.
- How large a picture lies on a shape is kept with few digits (`toNumbers` in `keep.ts`). It is rounded to the side that asks for the finer picture, so nothing gets coarser.
