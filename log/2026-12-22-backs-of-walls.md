# The backs of walls no longer show after tree feet

22 December 2026 · Renderer, seen in Italy's hall

## Worked

- A grey slab covered the left quarter of a floor close-up in Italy's hall (A47910, release 19). It was the back of the wall behind the photographer.
- The cause was joined drawing (`src/renderer/joined.ts`). It hides the backs of solid things itself, by telling the card directly. The soil at the feet of trees is see-through, and three.js draws such things once for each side. Its record then said that backs were hidden while the card showed them, and the next picture came out wrong. Any view that ends with tree feet could do this to the one after it.
- Joined drawing now tells the card through three.js, so the record stays true. See-through joined parts are prepared once instead of twice.
- `npm run check:joined` has a view in the hall and compares the record with the card after every view. With the fault put back it reports the garden view.

## Did not work

- Comparing pictures alone does not find this fault. In the hall view of the check both pictures look right, because it depends on what was drawn last.
