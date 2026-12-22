# South esplanade

Pavilions, galleries and wine towers south of z 120. Code in `src/south/`.

## Settled positions (x, z), from the air photograph

| What | Where |
|---|---|
| Diamantaires (36) | -50.5, 267.5 |
| Goldscheider (41) | -20, 206.3, front to the avenue |
| Copenhagen | -46, 189.3 and -46, 155.8 |
| Plot 45 | -20, 137.6 |
| French gallery (7) | Posts on x 39.14, every 6.36 m from z 306.2. Wall on 42.98. The eave reaches 1 m past the posts |
| Nancy (14) | 23.49, 392. The round hall is open from front to back |
| Roubaix-Tourcoing (16) | 23.6, 351.8, an octagon 16.44 across |
| Avenue lamps | x ±11, z 312, 344.5, 377.4, 408.5, 440.5. Every plate agrees |
| Cour des Métiers | Turret centres at x ±16.5 and ±24.4, z 509.4. Garden centre (0, 545.3), walls 15.3 from it. Street wall z 572.3 |
| Painted walls | South: L’Enseignement, L’Architecture, Le Mobilier. East: Les Transports, Les Sports, La Rue. West: Le Théâtre, La Parure, Les Jardins. The north side is open |
| Lalique fountain | (-0.1, 490.8), 13.3 m high, pool 15.7 across |
| Theatre and library | x 27.2 to 51.6 and -50.9 to -26.9. All blocks are in `courtSites.ts` |

## Methods

- Signs hang in `src/signs/places.ts`, not in the pavilion's own file. See [signs and lettering](../../crafts/lettering.md).
- Real stone, mosaic and carving are lifted from photographs into one picture, `public/south/gallery.webp`, by `tools/gallery_marble.py`.
- `tools/esplanade_lifts.py` does the same for Roubaix, Nancy and the Diamantaires' workshop, into `public/south/lifts.webp`. Pieces are placed with `lift()` in `lifts.ts`.
- `cathedralGlass.ts` is see-through amber wire glass. Its shadow drops every other texel, so half the sun comes through.
- The Diamantaires' frieze is traced as real relief in `diamantaireFrieze.ts`, from faces squared up at 500 px a metre.
- `tools/pavilion_panels.py` squares up a wall panel through a fitted camera. `tools/plate_fit.py` solves cameras and sizes together.
- After adding or moving a building run `tools/bounce.mjs`, `tools/bounce.py`, `npm run shelter` and `tools/groundZones.mjs`.
- Large Albert-Kahn scans sit behind the `data-url` on the museum's document page.
- Plan II of the official report (plate 0013, 1:400) gives true sizes at this end. Photographs taken in one closed place give shape but not size: the Cour des Métiers was fitted 10% too large until the plan was laid over it.
- `courtSites.ts` keeps the fitted numbers and two frames that carry them to true metres. Draw inside `solved()` in `court.ts`, and scale a camera the same way.

- The galleries repeat every 6.36 m, so a camera can be a whole bay out and still fit the posts. Check it against the end of the wall and a pavilion opposite.
- The polished marble mirrors the walk in its shader, `galleryPolish.ts`. If a front opposite moves or changes height, change it there too.

## Open

The order to take these in is in [the record](../../critique/views/south-esplanade.md).

- Nancy: A46200 has the north-west corner about 1.3 m further south, with a wider window, than A46213S gives. The hall is darker than plate LVIII. The frieze is a photograph in a frame until the carved one is ready.
- Roubaix: the lead of the north gable is a guess. No plate shows that front.
- Martel's four concrete trees belong in the two lawns north of Roubaix, at about x 16.5 and 30, z 331 and 338.
- Differences from the air photograph, not yet built: the domes of Fontaine and Lyon, Mulhouse 17 m wide, and the west row 2.5 m further west.
- A45501S and A47981S show a small round domed building where plot 38 has a plain hall.
- Goldscheider's window figurines. Roofs of plots 1 to 19 against the air views.
- Theatre and library: the outline, doorways and roof heights are measured, but no photograph of them from the ground is held. Bars, hoods and mouldings are inferred.
- La Douce France: four pillars carried carved figures. Ours are plain until a close photograph is found.
- Court beds have a broad band of yellow-green foliage around dark red in A47172 and A47173. Ours are too loose and too pink. The pools reflect too much sky.
- The canopy ceiling of the court is too orange. The plates show cream.
- French gallery: what A45557S and A45595S still show and the scene lacks is listed in [the log](../../log/2026-12-22-french-gallery.md).
