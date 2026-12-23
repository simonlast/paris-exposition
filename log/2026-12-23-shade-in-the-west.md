# Shade in the western places

23 December 2026 · French village, Cours Albert, toy village · branch claude/project-thread-bp4tuu

## Worked

- The village, the Cours Albert and the toy village lie outside the traced volume of bounced light. They took an older shade, tinted blue by a fixed amount and equally light everywhere, and never read the traced shade of the ground. In `src/renderer/shelter.ts` they now get the colour of shade that the rest has.
- Three new places in `tools/light/floors.json`, on a sheet 640 rows taller (984 kB, was 937). They took 3 minutes with two at a time. Posts, benches, porches and the feet of walls now stand in soft shade.
- Against A47996S, A47999 and A48000 the village street was 1.2, 1.4 and 1.7 times too dark in red, green and blue, in sun as in shade. That is paint, so its gravel is lighter and a little cooler. In the walk its sunlit part gives back .46, the plate .48.
- Under thick haze the sky is hardly blue any more. In A48000 the street in shade went from a red of .71 of its blue to 1.05; the plate has .94.

## Still open

- In A48000 the shaded street is .73 of the wall beside it, on the plate 1.9 times it. The crowns let half of the light of the sky through and none of the thin sun.
- Walls and porches of these places have no traced light. That needs a wider volume and a full trace.
