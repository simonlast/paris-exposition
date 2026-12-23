# Only the triangles that show get their finish

23 December 2026 · Renderer · no pull request yet

## Worked

- **A trial that stands alone** (`node tools/rasterTrial.mjs --gpu`): the same plants drawn in ten ways, pictures compared before times. On the Mac mini 16.9 million triangles with a simple finish take 6.4 ms with four points a dot. The esplanade's scene pass takes 28.6 ms for 16.4 million. So bare triangles are cheap, and the time goes to working out corners and finishes.
- **Only what shows** ([shows.ts](../src/marquetry/shows.ts)): draws that repeat first run with their own vertex shader, stripped to where a corner stands, and write which triangle it is. A step on the card marks what is left at any point of the picture. The same programs then draw only those triangles. Wind and other movement stay right, nothing is kept from earlier frames, and finishes with `discard` are drawn as before. In the small scenes of `check:webgpu` the picture is the same, with 35,326 of 164,541 triangles left.
- `node tests/marquetry/webgpu.mjs --bare` compares only that, in 80 seconds.
- `npm run check:hard` runs the hard cases with it, and fails where nothing was drawn bare first. Things added, removed and moving, thousands that walk, a lost card and a changing window all give the same picture. 

## Did not work

- **Tiny triangles drawn by a compute step** with the new 64-bit atomics of Chrome: from 23 % slower to 19 % faster with four points a dot. With one point it saves a third to a half, but edges are no longer smooth.
- **Depth worked out by a compute step to find what shows:** it has to round places exactly as the card does. With room for that, far more triangles stay than need to.
- The first run of the new test passed for nothing. `pieces.js` never drew the visitor's own eye (layer 3) and gave no `hidden`, so no draw was repeated. The test now fails if nothing was left out.

- **Remembering which triangles showed a frame ago**, to draw those first and write only what could show beside them (counted, not built; a bed of 2,340 plants at 1920 by 1200). It is exact, but saves little as soon as the eye moves: 1 to 4 % fewer triangles at a walk, 9 to 17 % with the last eight frames remembered, against a third to a half while standing still. Triangles smaller than a dot are met by chance. A step to the side meets others, so what showed before leaves holes in the depth everywhere.

## On the Mac mini

Milliseconds a frame, two runs each, alone on the machine (b95d2e89 against 7d3d4880).

| | South esplanade | of it the card | Garden | of it the card |
|---|---|---|---|---|
| Before | 45.6 / 47.3 | 37.6 / 40.0 | 37.4 / 38.8 | 22.1 / 24.7 |
| With fewer numbers handed on | 40.1 / 36.9 | 33.4 / 29.9 | 36.6 / 33.0 | 23.4 / 22.6 |
| And only what shows | **28.8 / 33.7** | 17.5 / 19.1 | **27.4 / 32.4** | 14.8 / 21.4 |

In several runs the store was full, which draws coarser and so cheaper. The only pair with room on both sides is 47.3 against 33.7 ms at the esplanade, 29 % less. By eye the pictures are the same. Nothing is proven for `+uncut`. The Cours and the map are not timed.

Since then it is how Marquetry draws. The switch `every` gives every triangle its finish, for tests.

## Open

- What the card's remaining time is spent on.
- Mirrors and other cameras still draw every triangle with its finish.
- The bare picture and the second list take room on the card, guessed at 270 MB.
