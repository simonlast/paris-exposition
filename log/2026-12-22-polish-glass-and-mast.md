# The Polish pavilion gets its mast, hand-set glass and planting

22 December 2026 · Poland

## Worked

- The large pillar on the right of A45411S is a red-brown mast with a furled flag on a fluted granite foot. It was measured from A45411S and A45412S.
- `src/cours/glazing.ts` draws old glass for any pavilion. `leadedGlass` is for small panes in leads and `windowGlass` for casements. Every pane hangs a degree or so out of true, so each mirrors its own bit of sky. Bevels, waves and dust come from the pane number, with no extra lookup or second view.
- What made the lantern look real was contrast between facets. In the photograph the facets square to the camera are pale and those at a slant are dark, so the glass decides that from the view. Painting some facets dark got the side bays the wrong way round.
- The iron ribs form tall lozenges that run on through each diamond, with about seventeen small panes across the diamond of the middle storey.
- The finials have three rising ranks of leaves that curl over, as A45677 shows against the sky.
- The lantern no longer flickers as you walk towards it. Zinc lay in the same plane as the lower half of each diamond, and the two fought for depth. Thin ribs and the bars along the zinc are now drawn by the glass, so they turn paler below a pixel instead of breaking up into sparks.
- Far facets are drawn first, in their own pass, with faint leads. `npm run test:flicker` now walks past the lantern as well.
- The garden gate is forged from ridged leaves, scrolls and polished ears in four squares a side. La Construction moderne of 28 June 1925 describes the squares and names the smith, W. Gostyński of Warsaw.
- Geraniums, laurels and box balls now use the leaf-by-leaf plants.

## Did not work

- Pale, fairly solid panes read as plastic.
- Multiplying two blends, lead over glass and facet tone over lead. Halfway along every edge the product is brighter than either, which drew pale rings on the dark panes.
- `gl_FrontFacing` to find the far side. In the pass for back faces three.js turns the winding over, so it is always true. Use `FLIP_SIDED`.
- Texture coordinates past 64 on a vertex. They are stored in 16 bits up to `uvSpan`, so the leads vanished on one storey only.
- Judging the glass under the default sun. Use the photograph's own sun.

## Open

- The mast above 9.9 m is outside the picture, so its height of 13.6 m and its finial are guesses.
- A45526 shows a second mast like this one beside the Swedish pool. It is not built yet.
