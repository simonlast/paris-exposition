# The first pictures of a page begin coarse

Since release 52 a list brings all shapes of a place before its first picture, and the Mac's graphics
process held a gigabyte more, for good. The mini found out why: one of the eye's first pictures
drew 15.8 million triangles, where without the list 10 is the most. It doesn't know yet what is
hidden. Apple's cards keep all triangles of a pass in blocks of 128 KB, and the process gives none back.
Drawn at an error of 4 dots in the first five seconds, "other unmapped" was 1,060 MB instead of about 2,000.

## Worked

- While nobody looks (`unseen`), the eye begins 8 times coarser, then 2.5 times once a picture is
  known from which hidden things follow, then as fine as asked. In a small scene the largest
  picture had 191,000 triangles instead of 347,000, and the first view was whole after 10 pictures
  instead of 1 (the page draws 5 in any case). A picture that is coarser counts as rough in all
  of its pieces, so the door doesn't open on it. Not measured on the Mac.
- `node tests/marquetry/hard.mjs "the first pictures of a page"` fails without it.

## Did not work

- Sending fewer bytes at a time, and making the store as large as it gets at once: no change.
- Coarser shapes in the sun's map alone (`flat`): no change, though it draws 24 million.

## Not known yet

- A leap to a place whose shapes are all there has no picture of it either. Someone looks then, so it
  is not made coarser.
