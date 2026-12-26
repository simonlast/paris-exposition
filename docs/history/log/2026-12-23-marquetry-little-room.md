# With too little room Marquetry ends the same every time

23 December 2026 · Interface, with the renderer · [Hard cases](2026-12-23-marquetry-in-hard-cases.md)

When a view needs more than the room on the card, everything in it gets coarser together. How much coarser used to follow from what had arrived and in which order, so the same view ended 1.5 to 5.5 times coarser, after 600 to more than 900 frames.

## Worked

- The card tells how much each step is needed by a view, whether the step is there or not, and as if there were room for all. From that the page adds up what each degree of coarseness would take, and goes to the finest that fits at once (`judge` in `store.ts`). In eight runs of two views, 15 of 16 ended at the same degree, mostly 90 to 150 frames after the view changed. The test waits for 60 of these in which nothing happens.
- A step may go as soon as no view needs it, instead of 90 frames after its last use.
- Shadows give way first. The sun asked for more than the eye did.
- Pieces go where the least is left over. With first come, first served, a twentieth of the room ended in parts too small to use.
- What hides other things is drawn equally coarse whatever the room, up to 8 times. Before, a coarser view hid other things, so it needed other pieces, and went back and forth between two ends.
- While something has to wait for room, the card tells what is needed as often as it can. A walk with too little room is 2 to 3.5 % off.
- When there is more room again, shadows that were kept are drawn anew.
- `npm run check:hard` has two more cases: a leap to a far place, and a fast flight. Told of before with `expect`, nothing is rough in the first picture after the leap. Not told, 2.8 % of the pieces are.

## Did not work

- Filling 96 % of the room. After the view turns, some pieces find no place, and the end depends on the order again. It is 94 %.
- Counting only what is missing or drawn as needed. Then the need changed as pieces came.

## Open

- One view of the 16 ended a notch or two coarser, after 353 frames: its room was free only in parts too small to use. That no longer lasts beyond the view. Moving pieces together would cure it.
- The test pictures with a third of the room missing are 2 to 5 % off. A step near the eye is needed at any degree of coarseness, so from some point on, coarser saves almost nothing.
- Shadows may be finer than they have to be, if they were drawn while finer pieces were still there. Between runs that is up to 1.4 % of the pixels.
- The older way, where the page chooses and not the card, still goes by what fits at the moment.
- Not timed on a real card.
