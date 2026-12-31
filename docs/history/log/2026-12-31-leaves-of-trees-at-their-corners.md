# Leaves of trees are lit at their corners

31 December 2026

Tiny triangles have their light worked out at their three corners instead of at each dot, but only in shapes that are drawn
together. The leaves of trees are draws that three.js makes by itself, and in flight those hold 63 % of all triangles of the main
picture. They kept their dots.

The card already picks from such a draw the triangles that show. Now it makes two lists of them in one go: the large ones from the
start of the draw's room, the small ones from its end (`picking` in `src/marquetry/shows.ts`). The second list is drawn with the
same finish at its corners (`smallOf` in `src/marquetry/gl.ts`). There is no second way for leaves: it serves every such draw.

A corner of these draws knows nothing of the other two of its triangle. Without that a gloss came out 1.9 of 255 too dark and a
checked pattern 1.3. So only a finish that says `SMALL_AT_CORNERS` goes this way, as beds and grass did before. Leaves of trees
say it now.

- `tests/marquetry/small.mjs` draws nine finishes once more as single draws. The three that say it differ by 0.3 to 1.0 of 255
  and flicker as before, the other six don't change.
- Thirty chestnuts at 20 and 60 m: the leaves are 2 of 255 darker, as veins and the fold of a leaf of a few dots are left out.
- The normal map of the finish `rough` is the checked pattern, so the test now holds it to the limit of patterns (it was at 4.85
  with a limit of 4.5 in shapes drawn together, which this change doesn't touch).

The time on the Mac mini is not measured yet.
