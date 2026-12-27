# The smeared sky above the Eiffel Tower

23 December 2026 · Views out of the fair

## Worked
- Simon saw a big smear above the Eiffel Tower. The sky picture is sound. The clouds drift, but its glow has to stay on the sun, so those within 6 degrees of the sun stood still and those beyond 37 degrees moved. The ring between was pulled out into streaks, worst after two to six minutes. The evening sun stood right over the tower.
- The clouds now come to rest over 120 degrees instead of 31 (`stay` in `src/renderer/sky.ts`), and the path of the drift goes round the picture's own place instead of off to one side. The sky is at most 2.1 times longer one way than the other, all of it from fitting a low sun. It was 12,000 times.
- `tests/skyDrift.test.mjs` measures the stretch over the whole sky and one full round of the drift.

## Did not work
- Looking at the sky just after loading. The drift is nothing at the start, and photo comparisons always draw second 0, so no comparison and no check ever showed it. Shift the clock to look at anything that moves.

## Open
- Nothing that lights the scene changed: neither the probe nor any bake reads the drift.
