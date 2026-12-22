# South esplanade

Pavilions, galleries and wine towers south of z 120. Code in `src/south/`.

## Settled positions (x, z), from the air photograph

| What | Where |
|---|---|
| Diamantaires (36) | -50.5, 267.5 |
| Goldscheider (41) | -20, 206.3, front to the avenue |
| Copenhagen | -46, 189.3 and -46, 155.8 |
| Plot 45 | -20, 137.6 |
| Nancy (14) | 23.49, 392. The round hall is open from front to back |
| Roubaix-Tourcoing (16) | 23.6, 352.71, an octagon 16.44 across |
| Avenue lamps | x ±11, z 312, 344.5, 377.4, 408.5, 440.5. Every plate agrees |

## Methods

- Signs hang in `src/signs/places.ts`, not in the pavilion's own file. See [signs and lettering](../../crafts/lettering.md).
- Real stone, mosaic and carving are lifted from photographs into one picture, `public/south/gallery.webp`, by `tools/gallery_marble.py`.
- `tools/esplanade_lifts.py` does the same for Roubaix, Nancy and the Diamantaires' workshop, into `public/south/lifts.webp`. Pieces are placed with `lift()` in `lifts.ts`.
- `cathedralGlass.ts` is see-through amber wire glass. Its shadow drops every other texel, so half the sun comes through.
- The Diamantaires' frieze is traced as real relief in `diamantaireFrieze.ts`, from faces squared up at 500 px a metre.
- `tools/pavilion_panels.py` squares up a wall panel through a fitted camera. `tools/plate_fit.py` solves cameras and sizes together.
- After adding or moving a building run `tools/bounce.mjs`, `tools/bounce.py`, `npm run shelter` and `tools/groundZones.mjs`.
- Large Albert-Kahn scans sit behind the `data-url` on the museum's document page.

## Open

The order to take these in is in [the record](../../critique/views/south-esplanade.md).

- Nancy: A46200 has the north-west corner about 1.3 m further south, with a wider window, than A46213S gives. The hall is darker than plate LVIII. The frieze is a photograph in a frame until the carved one is ready.
- Roubaix: the lead of the north gable is a guess. No plate shows that front.
- Martel's four concrete trees belong in the two lawns north of Roubaix, at about x 16.5 and 30, z 331 and 338.
- The carved panels beside the Musée d'Art contemporain's name are inferred. Only their size, frame and tone can be read on plate XLVIII.
- Differences from the air photograph, not yet built: the curved covered walks beside the Cour des Métiers, an 18 m Lalique basin, the domes of Fontaine and Lyon, Mulhouse 17 m wide, and the west row 2.5 m further west.
- The Cour des Métiers may be a quarter turn out. In A46169S and A47172 the Invalides dome and a wine tower show over walls that our cameras for A46166S and A47122S call by another side. Checked by eye only. A46172S would settle it.
- A45501S and A47981S show a small round domed building where plot 38 has a plain hall.
- Goldscheider's window figurines. Roofs of plots 1 to 19 against the air views.
