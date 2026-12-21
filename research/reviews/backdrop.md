# River and backdrop

Stream G of [REALISM.md](../../REALISM.md). Before views are M95 (8cb536c).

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
- Unresolved facets are integrated along the line of sight, seven per pixel, each with its own Fresnel term and landing point in the mirror. This produces the upright streaks in A73765X. It replaces the analytic bridge-soffit correction.
- Average the mirror depth over those facets. A single depth switched between the bridge and the sky, leaving blocks in A73764X.
- The body colour follows the grey-olive water in A73764X. That is a visual fit to one autochrome, not a measured reflectance.

## City

- About 9,000 houses are instances of one template bent in the vertex shader. The facade is evaluated with box-filtered pulses, so windows average correctly at distance.
- Pass per-house seeds as `flat` varyings. Interpolation error in the seed speckled every hash drawn from it.
- Monuments outside the 2.5 km far plane stand closer at a proportionate size.

## What is and is not evidence

The street plan, individual houses, tree positions and hill profile are interpretive. Monuments are placed from modern coordinates entered by hand. Their dimensions and small ornament are approximate and need checking against surveys. The Grand Palais keeps the roof section already checked against the IGN samples in [palais.mjs](../../tests/palais.mjs).

## Open

- Frame time on the M5 has not been measured. The backdrop adds an estimated 40 to 70 draws and 0.5 to 0.9 million triangles to the eye pass, by frustum test before occlusion. The river shader takes 7 mirror and 6 depth samples per pixel.
- The geometry storage limit rises from 64 to 70 MB for the city and monuments.
- The mirror is still limited to 640 × 384 in `world.ts`.
- Statues on the Grand Palais and Invalides are plain silhouettes. They do not hold up in close flight.
