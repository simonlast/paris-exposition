# South esplanade

Pavilions, galleries and wine towers south of z 120. Code in `src/south/`.

## Settled positions (x, z), from the air photograph

| What | Where |
|---|---|
| Diamantaires (36) | -50.5, 267.5 |
| Goldscheider (41) | -20, 206.3, front to the avenue |
| Copenhagen | -46, 189.3 and -46, 155.8 |
| Plot 45 | -20, 137.6 |

## Methods

- Signs hang in `src/signs/places.ts`, not in the pavilion's own file. See [signs and lettering](../../crafts/lettering.md).
- Real stone, mosaic and carving are lifted from photographs into one picture, `public/south/gallery.webp`, by `tools/gallery_marble.py`.
- `tools/pavilion_panels.py` squares up a wall panel through a fitted camera. `tools/plate_fit.py` solves cameras and sizes together.
- After adding or moving a building run `tools/bounce.mjs`, `tools/bounce.py`, `npm run shelter` and `tools/groundZones.mjs`.
- Large Albert-Kahn scans sit behind the `data-url` on the museum's document page.

## Open

The order to take these in is in [the record](../../critique/views/south-esplanade.md).

- Wine towers, from Simon on 22 December: too much grey concrete where the real one is darker, a curved window that cuts oddly into the wall, a grating with the wrong shapes, and foliage that needs another pass.
- The Cour des Métiers may be a quarter turn out. In A46169S and A47172 the Invalides dome and a wine tower show over walls that our cameras for A46166S and A47122S call by another side. Checked by eye only. A46172S would settle it.
- A45501S and A47981S show a small round domed building where plot 38 has a plain hall.
- Goldscheider's window figurines. The Nancy wall in A45594S needs stepped volumes. Roofs of plots 1 to 19 against the air views.
