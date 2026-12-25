# One queue for all late shapes

22 December 2026 · Loading

## Worked

- Statues and the finest plants each had their own way to arrive after opening. Both now go through `lateShapes` in `src/renderer/late.ts`, which knows only where a shape stands, from how far away its lighter form is drawn anyway, how to fetch it and how to show it. What a visitor would miss most comes first: near for its size, and in view before behind.
- A shape changes beyond its reach, out of view or while the visitor moves fast. Someone who stands before a statue gets it after two seconds. A plant waits until they move on.
- Main gate and seven statues from 5 m, against the version before: six views are the same to within 4 of 255. In the other two the edges had been steadied over more frames, or a surface picture had arrived a little earlier.

## Did not work

- Asking for a new frame whenever something arrives. Hundreds of beds each caused one, and after a minute half as many statues had come. It now asks only when the visitor stands within reach.

## Open

- The shapes that builds make ahead still all come before opening. They grew from 113 to 162 MB with release 28.
