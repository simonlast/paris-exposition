# The picture holds still while you move

22 December 2026 · Interface

## Worked
- One fix for the whole scene, `src/renderer/steady.ts`. Leaves, blades of grass and window bars are thinner than a pixel, so they lit up and went out with every step. The depth of a pixel tells where it was in the frame before, and the picture blends with what was seen there. The contact shade is steadied the same way, or the grass still sparkles.
- Old colours are held within the range of the pixels around them, so nothing leaves a trail. Checked at walking pace, with water, leaves and clouds moving, by the river, under trees, at glass and shop windows, and turning 45° a second past flowers.
- It is sharpened while moving, and matched to the same view drawn sixteen times finer. At rest it settles on the plain picture. Photo comparisons never use it.
- `npm run test:flicker` now also walks towards things and has a limit for each spot. Add a line to `tests/flickerSpots.mjs` for anything that flickers, or name a photograph.

| Restless pixels | Before | Now |
|---|---|---|
| Avenue lawn at 30, 15 and 8 m | 2.5, 14.2, 10.1% | 1.6, 1.8, 2.7% |
| Poland at 38 and 28 to 30 m | 3.9, 2.3% | 0.3, 0.3% |
| Any climb, 6 to 600 m | | 0.11% at most |

## Did not work
- Hiding small parts from high up. They were less than 0.01% of the picture.
- A slower blend (0.1). The lawn was steadier still, but soft.
- Sharpening alone. It brings the sparkle back.

## Open
- The avenue lawn against the light is still the most restless place.
- One more full-screen pass. The estimate moves by −1.4 to +3.0 ms a view, most of it noise.
