# Finishes that come late are taken up a few at a time

A finish for small triangles (`src/marquetry/corners.ts`) is made only once 25,000 of its triangles are in view, so often in the
middle of a flight. When it came, every list of repeated draws was written again in one picture: 279 lists on the Mac mini, and
that picture took 140 ms.

- A finish for draws that three.js makes by itself, such as the leaves of trees, is in no list. So nothing is written for it now.
- For all others only those draws are written again that the finish belongs to, and at most two of 72 parts in a picture
  (`refine` in `src/marquetry/again.ts`). The others keep their dots until then. The card is told in the same picture whose small
  triangles are drawn apart, so none goes missing. `tests/marquetry/again.test.mjs` holds both.

- Finishes asked for on the way through the fair are named in the later file, so the card makes them right behind the door and not in
  flight.
- The first try at that named none in the built site. The page that writes the file begins with the shaders of the first
  file, and such a page asks only for finishes whose words it knows already, which that file was to bring. Now those are remembered
  and made once the words are there (`writeSmall`), the build stops if there are none, and the test writes its second file from a page
  that begins with the first.
- The second try named 3 of about 22. Nothing is drawn while the file is written, so the card counts no triangles there, and 25,000 were
  asked for. Now the file names all 64. A visitor's page still takes one up only where it finishes 25,000.
- The card needs 2 to 7 s for all 64 behind the door, and photographs waited for them. They come after what a photograph needs now, and
  it waits only for that. While somebody waits for one, no more of them are begun: a photograph opened right after the door came half a
  second late otherwise.

On the Mac mini the lists written in one picture fell from 279 to at most 129. Not timed yet with the finishes made ahead.

In the first 1.5 s after arriving at the Cour des Métiers the page still needed 4 ms more for a picture while lists were written. Two of
the three lists of a part only find out which triangles show and know no finish, so they stay now, and a third is left to write.
