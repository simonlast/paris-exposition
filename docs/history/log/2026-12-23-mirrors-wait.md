# Mirrors wait until the shapes have come

23 December 2026 · Renderer

- **Found.** Right after arriving at the esplanade the new way took 55 ms a frame, no less than today's 52.5. Of
  that, 10 to 12 ms went into drawing shop windows again. `mirrorsLate` in `src/marquetry/joined.ts` asked for it
  every 120 frames as long as shapes came, and each time all windows in sight count as stale. They are drawn one or
  two a frame, so there was never an end to it. Whoever walks is always in that state.

## Worked

- While shapes are on their way the windows keep their picture, for 900 frames at most, and are drawn again once all
  have come. What was drawn in the meantime is remembered as owed, since the view that knows what it lacked is let go
  after 200 frames. Where a list was cut short, so that there are holes, it is still drawn again after 3 frames.
  A visitor who walks gets new pictures of the windows by walking, as before.

- 24 December. At the Cours the page went on asking for files for ever, 180 a second, also when nobody moved: 74,000 requests of
  mirrors in half a minute. One mirror camera goes through some twenty windows. Together they show more than the store
  has room for, so each brings back what another pushed out, and that counted as something finer that had come. While the
  eye rests they are now drawn again three times at most, eight with holes. `mirrors with too little memory` in
  `tests/marquetry/hard.js` never came to rest before.

## Open

- The time on the Mac mini.
- What one such mirror costs in the page's own code, 10 to 12 ms, is a matter of its own.
- How long a square of the large shadow map may ask for more on the smallest machine that builds the site.

## Did not work

- To let each square of the large shadow map wait at build until everything it lacked has come (965d6e57f). Shapes that
  nobody asks for again within 30 frames are no longer sent for, and only drawing asks. So square 27 waited for ever.
  Now a square is drawn again as soon as nothing is on its way, at most 40 times, and the build says how often.
