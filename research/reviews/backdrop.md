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
| [A73765X](../../public/photos/full/A73765X.jpg), 12 May 1925 | Upright streaks in the far water, dark Grand Palais roof. No registered camera. |
| [696](../../public/photos/full/696.jpg), postcard | Left-bank roofs and walls print well below the pavilions, and the Invalides dome is darker than the sky. House fronts and zinc were darkened and the gilding dulled to follow it. The print has no tonal reference, so the amount is a judgement. |
| [750](../../public/photos/full/750.jpg), 21 April 1925 | Hazy day. The Eiffel Tower is a faint outline, much fainter than here in clear weather. |

Postcard 696 also shows a denser belt of trees south of the bridge than the scene has.

## What is and is not evidence

The street plan, individual houses, tree positions and hill profile are interpretive. Monuments are placed from modern coordinates entered by hand. Their dimensions and small ornament are approximate and need checking against surveys. The Grand Palais keeps the roof section already checked against the IGN samples in [palais.mjs](../../tests/palais.mjs).

## Open

- Frame time on the M5 has not been measured. Against main at 8af708a, in software rendering at 1280 × 720, median frame time was within about 1% on the bridge walk, 17 to 24% higher looking down the river and 2 to 41% higher low over the water, where repeat runs varied widely. The bridge walk goes from 2.69 to 3.15 million triangles and 426 to 460 draws. The heaviest view tested, high over the bridge, goes from 6.68 to 7.32 million.
- M94 logged GPU p95 of 9.95 to 14.77 ms per walking route on the M5. Those increases would stay inside 33 ms if they carry over, which software timing cannot prove. To cut further, reduce the five facets in `river.ts` first, then the 110 m near-house radius in `city.ts`.
- The geometry storage limit rises from 64 to 70 MB for the city and monuments.
- The mirror is still limited to 640 × 384 in `world.ts`.
- Statues on the Grand Palais and Invalides are plain silhouettes. They do not hold up in close flight.
