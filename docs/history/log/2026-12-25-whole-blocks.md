# 2026-12-25: A packed picture comes back in whole blocks

- On the last 1.8 km of the run the Mac's card refused a picture once: 128 by 133 dots in blocks of four. By reading, it
  was `paintings/holland-windows.webp` (2048 by 2128) at a sixteenth, the only picture of the build with that size.
- `keep.ts` had it laid out from its kept blocks at whatever size was wanted. `shrink` in gl.ts asked whether the sides
  are whole blocks, laying out did not.
- Now it takes the next finer size with whole blocks, here a quarter. Tested in tests/wholeBlocks.test.mjs. Not run on
  a Mac yet.
