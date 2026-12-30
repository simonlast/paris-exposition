# The first picture of a leap draws only itself

30 December 2026

Taken apart in a container, the first picture after a leap into the metalworkers' court took 211 ms, and 113 of them went into one strip of the pool's mirror. Nobody saw that strip: the water shows a mirror only once all of its strips are there.

- No strip and no side of a pool is drawn in the picture of the leap itself (`leaps` in `src/renderer/around.ts`). The mirror is whole one picture later, still within the eleven that its test allows.
- A mirror that copies the draws of another camera also takes over which of them are watched for changing numbers (`copy` in `src/marquetry/again.ts`). Until now each new mirror went through every number of all its draws for that.
- That search still runs for the view itself, where something came or went. Draws that hold a value together now count as alike without being compared.

Counted in `again.test.mjs` (a copy searches 0 times, before once) and in `pools.test.mjs` (0 drawings of the scene in the picture of a leap, before 1).
