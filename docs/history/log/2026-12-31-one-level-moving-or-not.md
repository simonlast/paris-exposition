# A shape keeps its level, moving or not

While one walked, the picture had fewer dots and shapes were allowed to be rougher by as much. On stopping, everything far off took finer steps at once, and setting off undid that. A rule that hangs on movement can always be seen to switch.

- `rougher` is gone from the chooser, with its numbers in the look and the second way through the shader. What a shape may be off by is one number, 0.75 of a dot of a window 1,300 high, for the picture at rest and in motion. Before it was 0.5 at rest, and 0.55 to 0.72 in motion, by the dots of the picture.
- Counted from the lists of the live page, with nothing hidden left out: the Cour des Métiers falls from 54.0 to 35.8 million triangles at rest and from 48.5 to 35.8 in motion, Moser's garden from 76.5 to 52.5 and from 69.5 to 52.5.
- `npm run test:renderer -- fewerDots` now asks that a picture with fewer dots draws the same shapes.
- The round shape in `tests/refine.test.mjs` has fewer sides, so that each is still larger than what may be left out.

Inferred: that nobody sees 0.75. Shapes at one and two dots were judged side by side before, for beds only.
