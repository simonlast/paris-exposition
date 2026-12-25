# Building surfaces

Stream D of [the realism plan](../../docs/history/REALISM.md). Before is on the left.

![Pavilions](surfaces/pavilions.jpg)
![Shop galleries](surfaces/galleries.jpg)

Photograph, before and after for A45525, A47136S and A45590:

![Plates](surfaces/plates.jpg)

## How it works

- [finishes.ts](../../src/kit/finishes.ts) reads a material from each part's paint colour. It travels in the fraction of the instance's red, so batches still share geometry and the draw count is unchanged. Wrap parts in `finish('stone', () => …)` from [kit.ts](../../src/kit/kit.ts) to choose another material.
- [facade.ts](../../src/renderer/facade.ts) draws plaster, stone, timber, zinc, slate, paint, gilding and glazing in one program. Boxes get rounded edges, and joints fitted to the size of each face.
- Boxes painted `glass` and the gallery backs become windows. The shader continues the view ray through the flat panel to a reveal, sash, curtains and room. Sun and shadow inside the opening come from the sun's direction. No geometry changed, so the baked light data stays valid.
- Set `rooms` to false in facade.ts to drop the interiors if a slower machine needs it.

## Limits

- Frame rate on a GPU is not measured. In a software renderer at 800 × 600, `node tools/frameCost.mjs` gave these times relative to 8cb536c. Draw calls and triangles did not change.

  | View | First version | After trimming texture reads |
  | --- | --- | --- |
  | Pavilion 42 | 1.82 | 1.05 |
  | Shop gallery | 1.62 | 1.13 to 1.33 |
  | Avenue | 1.57 | 1.11 |
  | South avenue | 1.60 | 0.89 |
  | Cours-la-Reine | 1.55 | 1.13 |
  | Bridge | 1.41 | 1.12 |

  Reading the scans was the main cost. Tone and slope now share one texture read, and walls skip it where a pixel covers more than about 3.6 cm.
- Rooms, curtains and goods are plausible inventions. Reflections in these windows show the sky above an invented skyline, not the actual neighbours.
- The bridge shops keep their own materials, with stronger plaster relief and uneven limewash added.
- The two new textures add 2.7 MB to the download and about 28 MB of texture memory.
