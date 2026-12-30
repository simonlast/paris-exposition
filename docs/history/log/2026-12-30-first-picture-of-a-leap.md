# The first picture of a leap draws only itself

30 December 2026

Taken apart in a container, the first picture after a leap into the metalworkers' court took 211 ms, and 113 of them went into one strip of the pool's mirror. Nobody saw that strip: the water shows a mirror only once all of its strips are there.

- No strip and no side of a pool is drawn in the picture of the leap itself (`leaps` in `src/renderer/around.ts`). The mirror is whole one picture later, still within the eleven that its test allows.
- A mirror that copies the draws of another camera also takes over which of them are watched for changing numbers (`copy` in `src/marquetry/again.ts`). Until now each new mirror went through every number of all its draws for that.
- That search still runs for the view itself, where something came or went. Draws that hold a value together now count as alike without being compared.
- The very first mirror of a visit had no other to copy and made all its draws the slow way, 707 in the court of the metalworkers, wherever it came. Now one of two by two dots is drawn while the poster still hides everything (`readyMirrors` in `around.ts`), and then its camera is said to be done with (`ended` in `src/marquetry/joined.ts`). What its draws were stays known to all later ones.

Counted in `again.test.mjs` (a copy searches 0 times, before once) and in `pools.test.mjs` (0 drawings of the scene in the picture of a leap, before 1). In 'mirrors one after another' of `hard` the first mirror of full size makes 38 % of its draws the slow way, before all.

## The first mirror got lost

The Mac mini said "Buffer used in submit while destroyed" twice in each visit, always before the door. The camera
of the first mirror ended right after its picture, and `end` in `src/marquetry/again.ts` destroyed the numbers of that
picture before it was handed to the card. The card refused all of it, so the preparation was partly for nothing. Every
buffer of a list waits for the picture now, also when a list grows. `tests/marquetry/again.test.mjs` holds that, and
the hard cases fail when the card refuses anything ("mirrors one after another" did before the mend).
