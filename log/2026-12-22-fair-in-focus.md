# From the air, the city beyond the fair fades back

22 December 2026 · River, city and sky

Simon: "anything outside of that region we should sort of blur out and haze increasingly as you scroll up."

## Worked
- Beyond `outline` in `src/fair.ts` the city gets paler and loses contrast as the eye climbs. Nothing changes below 35 m, and it is complete at 420 m. The fair keeps its full colour.
- One number sets the strength: `fade` in `src/renderer/surroundings.ts`, now 0.6. The outline is read from `fair.ts`, so moving it moves the fade.
- It runs once per pixel in the last pass, from the depth of the finished frame. No material and no new shader program is involved.

## Did not work
- A bluish veil. It turned the streets lavender beside the warm haze at the horizon.
- Real blur was left out on purpose. It makes a view from the air look like a model railway.

## Open
- Photographs from the air are compared without the fade.
