# A number that came apart once is watched again

30 December 2026

After some jumps whole fronts stood dark for one to two seconds, in some visits at every later stop and in others never.
In the stills (Mac mini, CNAM-XI-21) all stood in its place and the plaster's grain was sharp, but whatever stands upright
had the wrong light, and whatever lies level the right one. That is how a surface looks whose directions are turned with
the view from before the jump. That this is what happened there is for the Mac mini to say. The fault itself is proved.

Draws that are repeated (`src/marquetry/again.ts`) hold a number together if they have the same value, and two of them are
watched. When those two got different values in one picture, the name was left to each draw for good. Nobody watched it any
more, so after every later leap each draw kept the old value until it had its turn. In the test 293 of 300 draws were
wrong, for 63 to 71 pictures. While one walked, 226 to 300 of them were drawn the usual way in every picture, for 6
before.

Now the draws that disagree go their own way for a while, as any other that moves by itself, and all others are asked in
the next picture. Only a name that comes apart more than three times, each within 600 pictures of the last, is left to each
draw, for 600 pictures. When a draw then finds a new value in its turn, the others are asked as well, ever more seldom if it
goes on. This holds for any scene, as it asks for no name and no kind of draw.

Tests: two in `tests/marquetry/again.test.mjs`. The first failed before. The second says that a name that really comes apart all
the time costs no more than it did (61 of 300 draws a picture, before and after).

Ruled out on the way: soft light that comes late, the finish at the corners of small triangles, a full store. Found on the
way, and still open: of 1,323 cut shapes with clean directions, 319 have a simplest form with more than a tenth of its surface
turned elsewhere than its light, though some of that is right for a slanted stand-in.

## What starts it

The Mac mini saw the matrix for directions given up in two of eight visits. It comes apart by itself: two things that stand the
same way, but were turned by different sums, differ in it by at most 0.00000000000000008 in 47 % of all views from above or
below, and in a mirror's level views by the sign of a nought in 26 %. In one view they have the same bits and are held
together, in the next they are not. The place of a thing has no such trouble, as few share it.

So `src/marquetry/noise.ts` writes a plain nought where a number is less than 2^-40 of the largest in its column. A float keeps
24 bits, so nothing drawn can change by it. Test: `tests/marquetry/noise.test.mjs`, 0 of 5,000 views for more than 1,000.
