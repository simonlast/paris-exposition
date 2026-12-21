# Building surfaces

Stream D of [the realism plan](../../REALISM.md). Before is on the left.

![Pavilions](surfaces/pavilions.jpg)
![Shop galleries](surfaces/galleries.jpg)

Photograph, before and after for A45525, A47136S and A45590:

![Plates](surfaces/plates.jpg)

## How it works

- [finishes.ts](../../src/finishes.ts) reads a material from each part's paint colour. It travels in the fraction of the instance's red, so batches still share geometry and the draw count is unchanged. Wrap parts in `finish('stone', () => …)` from [kit.ts](../../src/kit.ts) to choose another material.
- [facade.ts](../../src/renderer/facade.ts) draws plaster, stone, timber, zinc, slate, paint, gilding and glazing in one program. Boxes get rounded edges, and joints fitted to the size of each face.
- Boxes painted `glass` and the gallery backs become windows. The shader continues the view ray through the flat panel to a reveal, sash, curtains and room. Sun and shadow inside the opening come from the sun's direction. No geometry changed, so the baked light data stays valid.
- Set `rooms` to false in facade.ts to drop the interiors if a slower machine needs it.

## Limits

- Frame rate on the M5 is not measured. In a software renderer at 800 × 600 whole frames took 1.2 to 1.8 times as long, worst with a window wall filling the view. Run `npm run perf:m5`.
- Rooms, curtains and goods are plausible inventions. Reflections in these windows show the sky above an invented skyline, not the actual neighbours.
- The bridge shops keep their own materials, with stronger plaster relief and uneven limewash added.
- The two new textures add 2.7 MB to the download and about 43 MB of texture memory.
