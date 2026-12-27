# The descriptions of all shapes take less than half the room

24 December 2026 · Open the scene faster as detail grows

- **Seen.** The largest file that a visitor waits for is the first of the shape files: 21.8 MB. 14.7 of them are heads, which
  tell where each of 585,000 pieces lies, how large it is and how far off. Another 1.4 were numbers to know shapes by.
- **Now.** Balls and errors are rounded outwards by half a percent on average, so every ball still holds what it held and
  no simpler step claims to be better than it is. Each kind of number lies by itself, a byte at a time, and says how much
  more it is than the last (`src/marquetry/heads.ts`). A shape is told by six numbers where they are enough.
- Pieces, their order and what machines have cut stay the same. Older files are still read.

## Worked

- On all heads of the fair: 14.7 to 6.9 MB, unpacked in 0.12 s in a container, beside the page. Rounding twice changes nothing,
  so shapes taken over from another machine stay the same.

## Open

- A visitor's page now compares six numbers of a shape and the build still all of up to ninety. A shape that comes out
  differently in the page, and only in the other numbers, would no longer be noticed.
