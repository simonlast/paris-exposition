# One trunk for a tree at all distances: does not work

24 December 2026 · Renderer

- **Idea.** A tree changes through up to seven shapes of wood by its distance, and each new one began at its roughest
  step. In pieces it could keep the finest wood at all distances and only get coarser piece by piece.

## Did not work

- At 0,150 looking south 25 million triangles were in view, and the browser died for lack of memory.
  The steps are honest: a twig that goes leaves a hole of 5 to 7 cm, which is over half a dot until far away. So one
  tree keeps all its 285,692 triangles up to 200 m. The old way takes 27,695 at 16 m, 2,660 at 41 m and 108 from 85 m
  on, as its simpler shapes make the thin wood thicker. Measured by "Try bold ways to reach 60 fps".
- **Instead.** The next nearer and farther shape is loaded before a tree changes to it, and the steps that always stay
  look like the tree ([the roughest steps](2026-12-24-the-roughest-steps.md)).
