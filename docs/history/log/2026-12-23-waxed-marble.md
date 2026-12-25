# Marble, plaster and edges of the French gallery

23 December 2026 · south esplanade · materials

The arcade of A45557S is the test place for making one spot look truly real. This is the part of the walls, pillars and ceiling. Shapes, paving and light have their own notes.

## Worked

- **Grain between the pixels of a photographed marble.** The pictures hold 3 mm to a pixel and were taken through haze. `mirrorStreet` in `src/south/galleryPolish.ts` now moves the threshold between dark ground and pale pieces by the fine flecks of the stone scan, so the pieces have crisp edges at arm's length. Where the pieces lie still comes from the plates.
- Pillars: a dark red ground and duller, smaller pale pieces (A46158S, A45594S).
- Plinth: greyer and lower in contrast (A46158S), and its slabs are turned over instead of mirrored. Mirroring drew faces and hearts at every joint.
- A slope of a few thousandths in the polish, dull crystals, and dust in the lowest 20 cm.
- Ceilings get the waves of the float and the mended patches that walls had. This reaches every painted ceiling at the fair (`stoneSkin` in `src/renderer/scans.ts`).
- Edges 5 to 8 mm round, by turning the normal over them: the pillars, the beams (`softSlab` in `src/southKit.ts`) and the window frames.

## Did not work

- A hard threshold for the pale pieces: two flat tones, like camouflage.
- Letting the middle tones of the picture turn pale: big flakes, red-brown from afar. Only its brightest spots are pale now, and the scan adds the finest.
- Choosing the plinth by its height in the shader: a ruler-sharp line across the stone, which a judge took for a wrong shadow. It is chosen by its place in the picture now.
- A bevel on a frame whose opening runs down to the floor: three.js fills the opening. Only windows have it.

## Inferred

- The fine flecks, the dust and the roundness of the edges.

- Reading the open sky for every polished face. A ray that turned inward went through the back wall, and dark pillars took a green skin from trees. It now stops at the wall and ceiling (`mirrorStreet`).
- Sunlit fronts in the mirror at every hour. In the morning they stand in the gallery's own shadow, and their reflection washed out the back wall.

## Judged

Second joined version (e752e37ac), a fresh blind judge: new in four of five views, old at the chair by a hair (patches in the gravel). Whole 2 against 2.5. Named next: growth on the roof edge and the blurred plinth, both mended since, then contact at the chairs' feet, the pierced beam lost in black, flat brick opposite, glass without reflection under the roof.

First joined version (f9c2d2d90) by a blind judge: new in A45557S, at the pillar and looking out, old at the wall (the line above) and at the chair (dark patches in the gravel). The whole stayed at 2.5 for both. The growth on the roof edge and the flat light were named first.

## Open

- The onyx panels are soft close up, because the plates are.
- Cost on a Mac: the marble reads one more picture, up to eight times a pixel close up. Not timed yet.
