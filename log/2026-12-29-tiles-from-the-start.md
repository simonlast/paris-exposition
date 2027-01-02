# A roof has its tiles from the start, 29 December

Whoever leaps somewhere sees each shape at its simplest first. The file of outlines, which comes right behind the door, mends what is off by a fifth of its width. That misses things of many small parts: a tiled roof or a fence can lose nearly all of them and still be off by little.

So all 6,658 larger shapes were measured by the surface they show. One in five shows less than 60 % of it at first. To mend all of them takes 164 MB, but most of the lost surface comes back for very little: the best 300 have 83 % of it.

- `tools/filled.mjs` finds for each shape the steps that bring back three quarters of its surface, if each 1,000 bytes of them win a square metre or more. A fine railing doesn't pass: its bars are little surface for many bytes.
- They come at the very end of the file of outlines (`tools/outlineFile.mjs`), those that win most first. What comes before stays in its order.
- The file grows from 19.0 to 21.0 MB. To measure takes a minute more when a library is new.

Tried on the shapes of 26 December. How much less flashes after a leap has to come from the Mac mini.

Tests: `tests/marquetry/drawn.test.mjs`.
