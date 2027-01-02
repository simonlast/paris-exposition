# Mixing only the pieces that something new lies near

26 December 2026 · Prove the new renderer is better

A link to Moser's garden opens after 22.9 s with the walk's new light and after 14.3 s without it (Mac mini). Light
comes in cells, and each cell made every piece of every shape it touches find its samples anew: read the step
again, look at each corner, send the words to the card. For a large ground that is the whole ground, once for every cell.

- `mixer` in `src/marquetry/samples.ts` now writes down where samples and faces came or went, and tells where the
  corners of a piece lie and how far off their third sample is. A piece that nothing new lies near keeps its words.
- `mixesHere` keeps that for each step it has mixed, and passes over a step that nothing touched before it is read.
- Corners of bent faces are known by name only, so when such a part comes the whole shape is still looked through.
  Each part comes once.

The test lets cells come and go at three levels over a ground with a step. No piece that was passed over would have found
anything else, and over 60 % were passed over.

Not measured yet: what a visitor gains on the mini.
