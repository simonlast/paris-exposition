# The new basin water waits

The new surface of the fountains' basins cost 3.5 ms a picture 11 m from Lalique's fountain on the Mac mini
(21 ms became 25 to 28), nearly all of it in drawing the water with light. So the old surface stays until the
new one costs under about 1 ms there. The new jets and splashes are live, Moser's slim one among them.

To bring it back, revert the commit that added this note: `pondWater.ts`, `fountainWater.ts`, `ripples.ts`,
`rippleLoop.ts`, `ripples.worker.ts`, `swell.ts` and `tests/ripples.test.mjs` return with it.
