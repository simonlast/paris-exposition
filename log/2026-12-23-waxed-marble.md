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
- A bevel on a frame whose opening runs down to the floor: three.js fills the opening. Only windows have it.

## Inferred

- The fine flecks, the dust and the roundness of the edges.

## Open

- The onyx panels are soft close up, because the plates are.
- Cost on a Mac: the marble reads one more picture, up to eight times a pixel close up. Not timed yet.
