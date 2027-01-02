# A rough form keeps to the shape it stands for

Simon, on the live site: "a tree becomes a very weird triangle that extends far beyond its final size to one side".

A rule against that stood in `shape.ts`, but plants were exempt, and the crowns of trees never passed there. Of 526
plants the first form of 340 stuck out by more than a fifth of its size, the worst by one and a half times. The plainest
crown had 32 leaves, which reached 1.4 to 12.9 m outside.

Now one rule holds where steps are made (`cut.ts`), for whatever it is:

- **No step sticks out of the whole by more than 5 % of its size** (`mostBeyond`). Leaves that grow for their
  neighbours are put back inside. One that is too large one way gets as large as the whole, and wider the other ways, or
  a low lawn goes bald.
- **The roughest form covers at least half of what the whole covers**, seen from three sides (`leastCovered`).
- **A leaf grows by no more than six dots** from where it is drawn (`plates` in `measure.ts`). A few plates may fit the
  outline of a rose well, and still they are plates.
- `stepsOf` in `shape.ts` looks at every step of every shape as the library is made, and stops if one breaks the first rule.

Crowns make their own levels (`crownNumbers.ts`). Their leaves now grow towards the middle of the crown. How large they
are was measured again. The step with 55 leaves is gone, and the one with 32 only serves mirrors of a few lines. Near by
no crown begins with fewer than some 900 leaves, as those are loaded with the door (`crownStays`).

**Trunks no longer tear open.** `layered.ts` divided wood by the middles of its triangles. A plain and a fine form have
theirs at different heights, so a ring was missing where the two met. Now what hangs together stays in one cell, in all
its forms.

Triangles, every 48th shape, in millions, with the cut before and now: gate 4.2 and 3.7, bridge 8.8 and 9.2, court 3.4
and 3.4, Moser's garden 5.8 and 6.1. Wood takes as many as before.

Tried: covering 60 % made three times as many triangles of the first forms of walls. Pulling all leaves of a crown in by
one share left a clump of giant leaves in its middle.

Tests: `cut.test.mjs`, `layered.test.mjs`, `foliage.test.mjs`, `farPlants.test.mjs`.

The card refused the crowns on the first build: `inside` was made twice in one program, as a tree puts its leaves together from several texts. Renamed, and `tests/crownShader.test.mjs` looks for such names.
