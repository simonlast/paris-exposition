# Shapes that never came, 29 December

A comparison opened straight from its link could hang at "Loading" for good, on the live site too. The first file of the shapes comes in two halves, and whoever begins away from the gate has a list of steps read at once, before the late half is there. The head of a late shape is zeros until then. A reader keeps the head it was given, so that shape failed at every later try as well ("No step 0 of the shape at …").

- `library.worker.ts` now gives a head only once it is there. Late shapes wait for the other half, all others come as early as before.
- `tests/marquetry/lateHeads.test.mjs` runs the worker with one late shape. It fails without this change.
- Found on the Mac mini: A45587S hung in 1 of 1 direct visits on 55.57 and in 2 of 2 on the next version.
