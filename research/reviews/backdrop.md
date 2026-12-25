# River and backdrop

Stream G of [REALISM.md](../../docs/history/REALISM.md). Before views are M95 (8cb536c).

| View | Link |
| --- | --- |
| Downstream from the bridge | [#0,-24,0,6,-90,-5,1](https://simonlast.org/paris-exposition/#0,-24,0,6,-90,-5,1,-1,explore) |
| Low over the water | [#0,-60,20,-5.5,80,-1,1](https://simonlast.org/paris-exposition/#0,-60,20,-5.5,80,-1,1,-1,explore) |
| Over the esplanade | [#0,-20,300,60,160,-12,1](https://simonlast.org/paris-exposition/#0,-20,300,60,160,-12,1,-1,explore) |
| Rooftops toward the Eiffel Tower | [#0,-160,300,40,-100,-8,1](https://simonlast.org/paris-exposition/#0,-160,300,40,-100,-8,1,-1,explore) |
| Invalides | [#0,0,600,14,180,9,1](https://simonlast.org/paris-exposition/#0,0,600,14,180,9,1,-1,explore) |

![A73764X, before and after](backdrop/photo-A73764X.jpg)

## River

- [riverWaves.ts](../../src/renderer/riverWaves.ts) synthesises one tile of slopes from a directional wind-sea spectrum. The shader moves copies at different scales and angles at deep-water phase speeds.
- Unresolved facets are integrated along the line of sight, five per pixel, each with its own Fresnel term and landing point in the mirror. This produces the upright streaks in A73765X. It replaces the analytic bridge-soffit correction.
- Average the mirror depth over those facets. A single depth switched between the bridge and the sky, leaving blocks in A73764X.
- The body colour follows the grey-olive water in A73764X. That is a visual fit to one autochrome, not a measured reflectance.

## City

- About 9,000 houses are instances of one template bent in the vertex shader. The facade is evaluated with box-filtered pulses, so windows average correctly at distance.
- Pass per-house seeds as `flat` varyings. Interpolation error in the seed speckled every hash drawn from it.
- Monuments outside the 2.5 km far plane stand closer at a proportionate size.

## Checked against the plates

| Plate | What it settles |
| --- | --- |
| [751](../../public/photos/full/751.jpg), 21 April 1925 | Registered view. Dark reflection under the arch, short broken ripples and the far bank agree. |
| [A73764X](../../public/photos/full/A73764X.jpg) | Registered view. Sets the water colour. |
| [A73765X](../../public/photos/full/A73765X.jpg), 12 May 1925 | Upright streaks in the far water. On the Grand Palais: dark brown-grey glass in lapped courses, pale ribs in pairs, the outline of the lantern, and a bronze chariot group on the corner nearest the bridge. No registered camera. |
| [696](../../public/photos/full/696.jpg), postcard | Left-bank roofs and walls print well below the pavilions, and the Invalides dome is darker than the sky. House fronts and zinc were darkened and the gilding dulled to follow it. The print has no tonal reference, so the amount is a judgement. |
| [750](../../public/photos/full/750.jpg), 21 April 1925 | Hazy day. The Eiffel Tower is a faint outline, much fainter than here in clear weather. |

![A73765X beside the rebuilt roof](backdrop/palais-A73765X.jpg)

The scene had four chariot groups. There are two, both by Georges Récipon on the avenue front ([Grand Palais](https://en.wikipedia.org/wiki/Grand_Palais)). Their size and the poses of the horses and figures are judged by eye from the plate.

The backdrop rows now use the site's distant chestnuts and elms, darkened to the tone of postcard 696.

## What is and is not evidence

The street plan, individual houses, tree positions and hill profile are interpretive. Monuments are placed from modern coordinates entered by hand. Their dimensions and small ornament are approximate and need checking against surveys. The Grand Palais keeps the roof section already checked against the IGN samples in [palais.mjs](../../tests/palais.mjs).

## Open

- Frame time on the M5 has not been measured. `npm run perf:check -- --all` passes with the Grand Palais and tree changes against a0c8602. The largest estimated increase is 1.1 ms, at the Redfern shop, and the highest estimate is 22.9 ms.
- To cut cost further, reduce the five facets in `river.ts` first, then the 110 m near-house radius in `city.ts`.
- The mirror is still limited to 640 × 384 in `world.ts`.
- Rooftop statues share two poses. Individual sculptures are not modelled.
