28 December 2026 · Make trees and walking faster

## Found

Of 8.4 million triangles that are drawn bare in flight, 2.4 million turn their backs. Whole pieces that do are left out already, but a carved piece faces everywhere. Measured over 355 cut shapes: of all triangles 37 % turn away, and only 2 % lie in pieces of which all do.

Rows of 16 triangles as they lie in the files hold 9 % that can go. Put in order by the way they face, along a curve on the sphere, it would be 22 %, but then neighbours no longer share corners: 1.64 corners for each finished triangle, up from 1.29. By the six sides of a cube, each side in its old order, it is 18 % for 1.43. That is what is used.

## Changed

- `facing.ts`: workers put the triangles of a piece in that order before it goes to the card. The files stay as they are. It takes 19 µs a piece, beside 45 for packing. Masses of leaves keep their order.
- `boxing` in `chooser.ts` works out for each row which way it faces, once for each piece that comes. The numbers take a sixty-fourth of the room of the shapes.
- Whoever chooses pieces leaves out the rows that turn away. A little more than the eye can go while one choice serves is allowed for.
- Only in groups that are listed in rows, of things that have a closed outside and that no shader moves. While something that came still waits for its numbers, every row is drawn.

## Proof

- Test pictures of WebGPU: the same triangles show as with every row drawn, and up to 15 % fewer are drawn, with pieces still in their old order.
- Times only from the Mac mini.
