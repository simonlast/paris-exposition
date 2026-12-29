# Small triangles of every finish at their corners, 29 December

A card finishes dots in blocks of two by two, so a triangle of one or two dots is finished about four times. Measured on the Mac mini with every finish laid on at the corners: the main picture took 6.1 ms for 8.7 in the air, and about 5 for 8.5 in Moser's garden. Until now only plants asked for it.

- Every lit finish of joined shapes now does it for triangles that go on for less than three dots. Larger ones, facets and finishes with holes keep their dots.
- A corner has no neighbours to ask how far things change from dot to dot. It works that out from the plane it lies in and from two other corners of its piece, so pictures are read at the right size and polished metal keeps the width of its highlight.
- At a round rim a corner may face away while its triangle is seen from the front. With that taken for the back there were dark specks along outlines.
- It takes a second program, half a second of a processor each. So they are made one at a time, once the door is open and all else is made, and only for a finish with 25,000 triangles in view. Until one is there its surface is drawn as before. Plants wait no longer for theirs either.
- The first try, for times only, drew facets black and left out all finishes that share a program, which only showed in the picture.

Known: a pattern as fine as the triangles themselves gets a little softer where one triangle is two dots wide.

Tests: `npm run test:renderer -- small`, `tests/marquetry/corners.test.mjs`, `tests/marquetry/ahead.test.mjs`. Neither looks nor times were seen on a real card yet. The shader pack has to be made anew.
