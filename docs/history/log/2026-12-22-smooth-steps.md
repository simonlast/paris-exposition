# The eye glides over steps, and three more flickering places are still

22 December 2026 · Interface

## Worked
- The eye now follows `footing()` in `src/model.ts`: the average ground height within 60 cm, weighted towards the middle. Before, it followed `groundHeight()`, which jumped in one frame at about 15 places, by up to 1.08 m, and turned sharply at the foot and head of every flight.
- The average depends on the place alone. It cannot lag, and it is the same at any speed and frame rate. Its samples lie on a fixed lattice and fade out at the rim, so no sample enters with a jolt. It takes 13 microseconds a frame.
- Largest movement in one frame, walking at 60 frames a second: 45 cm before and 2.6 cm now at the terrace by the river, 23 and 2.0 at the court of trades, 20 and 0.8 at Clichy.
- Any new stair is smooth without further work. Give its true height to `groundHeight()` and add a line to `tests/footing.test.mjs`.
- Pomone's stepped blocks: the caps lie 6 mm over the walls. River wall on the right bank: the stone edge lies 1 cm over the gravel. Both had shared a plane.

## Did not work
- A delay that lets the eye catch up. It would sink into a stair on the way up and float on the way down, more so at speed.

## Open
- At the British terrace, beside the Belgian porch and beside the Swedish porch a visitor can walk off an edge of 0.5 to 1.1 m where there are no steps. It is a glide now, but a wall or a rail should stop it.
