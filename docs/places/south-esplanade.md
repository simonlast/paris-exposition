# South esplanade

Pavilions, galleries and wine towers south of z 120. Code in `src/south/`.

## Settled positions (x, z), from the air photograph

<<<<<<< HEAD
| What                     | Where                                                                                                                                                                                       |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Diamantaires (36)        | -50.5, 267.5                                                                                                                                                                                |
| Iron gateways by the Diamantaires | -60.1, near jambs at z 268.7 and 259 |
| Balustrade before the brick pavilion | z 251.3, x -65.5 to -58.9 |
| Lamp at the Studium Louvre's door | -16.25, 221.3 |
| Concrete post north of the lawn | -41, 255.6 |
| Iron gateways west of it | Near jambs at (-61.2, 263.4) and (-61.45, 249), on low terraces. `ironGateSites.ts`                                                                                                         |
| Goldscheider (41)        | -20, 206.3, front to the avenue                                                                                                                                                             |
| Copenhagen               | -46, 189.3 and -46, 155.8                                                                                                                                                                   |
| Plot 45                  | -20, 137.6                                                                                                                                                                                  |
| French gallery (7)       | Posts on x 39.14, every 6.36 m from z 306.2. Wall on 42.98. The eave reaches 1 m past the posts                                                                                             |
| Foreign gallery (8)      | Posts on x -41.63, every 6.36 m from z 307.2. Wall on -45.47. The middle of its sculpture court lies on the axis of Vacherot's garden. The wine tower north of it stands at (-54.47, 295.3) |
| Nancy (14)               | 23.49, 392. The round hall is open from front to back                                                                                                                                       |
| Roubaix-Tourcoing (16)   | 23.6, 351.8, an octagon 16.44 across                                                                                                                                                        |
| Collectionneur (19)      | Centre line x -26.63, garden front z 326.4. `hotelSites.ts` keeps the fitted numbers and moves the whole by (-1.87, 4.01)                                                                   |
| Vacherot's garden        | Centre (-26.63, 335.79), paving at -0.458, square 16.4 across. All in `gardenSites.ts`                                                                                                      |
| Avenue lamps             | x ±12.6, z 315, 349, 383, 417, 451. 8.9 m high, lanterns 1.3 m north and south of the post. A45578S, A47058S, A46722S, A45494 and A45492 solved together                                    |
| Cour des Métiers         | Turret centres at x ±16.5 and ±24.4, z 509.4. Garden centre (0, 545.3), walls 15.3 from it. Street wall z 572.3                                                                             |
| Painted walls            | South: L’Enseignement, L’Architecture, Le Mobilier. East: Les Transports, Les Sports, La Rue. West: Le Théâtre, La Parure, Les Jardins. The north side is open                              |
| Lalique fountain         | (-0.1, 490.8), 13.3 m high, pool 12.8 across inside an iron-edged octagon of 15.7                                                                                                           |
| Mulhouse                 | (-26, 353.1), 9.7 m high before its scale of 1.05. Aerial of 24 May with A45578S and A45549S                                                                                                |
| Vacherot's garden        | (-26.63, 335.79), pergolas 7.65 m from its centre. A45514, A47055S, A47058S                                                                                                                 |
| Theatre and library      | x 27.2 to 51.6 and -50.9 to -26.9. All blocks are in `courtSites.ts`                                                                                                                        |
=======
| What | Where |
|---|---|
| Diamantaires (36) | -50.5, 267.5 |
| Iron gateways west of it | Near jambs at (-61.2, 263.4) and (-61.45, 249), on low terraces. `ironGateSites.ts` |
| Goldscheider (41) | -20, 206.3, front to the avenue |
| Copenhagen | -46, 189.3 and -46, 155.8 |
| Plot 45 | -20, 137.6 |
| French gallery (7) | Posts on x 39.14, every 6.36 m from z 306.2. Wall on 42.98. The eave reaches 1 m past the posts |
| Foreign gallery (8) | Posts on x -41.63, every 6.36 m from z 307.2. Wall on -45.47. The middle of its sculpture court lies on the axis of Vacherot's garden. The wine tower north of it stands at (-54.47, 295.3) |
| Nancy (14) | 23.49, 392. The round hall is open from front to back |
| Roubaix-Tourcoing (16) | 23.6, 351.8, an octagon 16.44 across |
| Collectionneur (19) | Centre line x -26.63, garden front z 326.4. `hotelSites.ts` keeps the fitted numbers and moves the whole by (-1.87, 4.01) |
| Vacherot's garden | Centre (-26.63, 335.79), paving at -0.458, square 16.4 across. All in `gardenSites.ts` |
| Refreshment stand by the Louvre | (-50.2, 248), roof 3.4 m square, from A45560S and A47963 |
| Avenue lamps | x ±12.6, z 316.7 to 441.9, 31.3 m apart. Mulhouse, Lyon and the beds of the air photograph fix this to about 2 m. 8.9 m high, lanterns 1.3 m north and south of the post. A45578S, A47058S, A46722S, A45494 and A45492 solved together |
| Cour des Métiers | Turret centres at x ±16.5 and ±24.4, z 509.4. Garden centre (0, 545.3), walls 15.3 from it. Street wall z 572.3 |
| Painted walls | South: L’Enseignement, L’Architecture, Le Mobilier. East: Les Transports, Les Sports, La Rue. West: Le Théâtre, La Parure, Les Jardins. The north side is open |
| Lalique fountain | (-0.1, 490.8), 13.3 m high, pool 12.8 across inside an iron-edged octagon of 15.7 |
| Mulhouse | (-26, 353.1), 9.7 m high before its scale of 1.05. Aerial of 24 May with A45578S and A45549S |
| Vacherot's garden | (-26.63, 335.79), pergolas 7.65 m from its centre. A45514, A47055S, A47058S |
| Theatre and library | x 27.2 to 51.6 and -50.9 to -26.9. All blocks are in `courtSites.ts` |
>>>>>>> 3eb74533db609ae59aa1651907f0a06c636c7df5

## Methods

- Signs hang in `src/signs/places.ts`, not in the pavilion's own file. See [signs and lettering](../../crafts/lettering.md).
- Real stone, mosaic and carving are lifted from photographs into one picture, `public/south/gallery.webp`, by `tools/gallery_marble.py`.
- `tools/esplanade_lifts.py` does the same for Roubaix, Nancy and the Diamantaires' workshop, into `public/south/lifts.webp`. Pieces are placed with `lift()` in `lifts.ts`.
- `cathedralGlass.ts` is see-through amber wire glass. Its shadow drops every other texel, so half the sun comes through.
- The Diamantaires' frieze is traced as real relief in `diamantaireFrieze.ts`, from faces squared up at 500 px a metre.
- `tools/pavilion_panels.py` squares up a wall panel through a fitted camera. `tools/plate_fit.py` solves cameras and sizes together.
- Pavilion 18 has a narrow slated arm from x 17.2 to 32.4 with its ridge on z 316, 7.5 m high at the ends and 9.8 m in the middle, crossed by the gables. A47971S and A45557S were read together.
- The free posts of the western courts stand at x -46.1, the wall of the halls at -45.47.
- After adding or moving a building run `tools/bounce.mjs`, `tools/bounce.py`, `npm run shelter` and `tools/groundZones.mjs`.
- Large Albert-Kahn scans sit behind the `data-url` on the museum's document page.
- Plan II of the official report (plate 0013, 1:400) gives true sizes at this end. Photographs taken in one closed place give shape but not size: the Cour des Métiers was fitted 10% too large until the plan was laid over it.
- `courtSites.ts` keeps the fitted numbers and two frames that carry them to true metres. Draw inside `solved()` in `court.ts`, and scale a camera the same way.

- The galleries repeat every 6.36 m, so a camera can be a whole bay out and still fit the posts. Check it against the end of the wall and a pavilion opposite.
- The polished marble mirrors the walk in its shader, `galleryPolish.ts`. If a front opposite moves or changes height, change it there too.
- The esplanade slab has a square hole for Vacherot's garden (`landscape.ts`). `groundHeight` knows the floor, steps and lawns through `courtFloor()`.
- Plan III (plate 0016) places houses west of the avenue to about half a metre. One photograph alone could not give the lens for the garden. The plan's 9.4 m from door to fountain settled it at 45 degrees.

## Open

The order to take these in is in [the record](../../critique/views/south-esplanade.md).

- Nancy: A46200 has the north-west corner about 1.3 m further south, with a wider window, than A46213S gives. The hall is darker than plate LVIII. The frieze is a photograph in a frame until the carved one is ready.
- Roubaix: the lead of the north gable is a guess. No plate shows that front.
- Martel's four concrete trees stand in `martelTrees.ts`. The lowest tier and the far sides are inferred.
- The carved panels beside the Musée d'Art contemporain's name are inferred. Only their size, frame and tone can be read on plate XLVIII.
- Differences from the air photograph, not yet built: the dome of Fontaine, Mulhouse 17 m wide.
- A45501S and A47981S show a small round domed building where plot 38 has a plain hall.
- Goldscheider's window figurines. Roofs of plots 1 to 19 against the air views.
- Collectionneur: the SORTIE door on the avenue side and the porches to the west. The flowers of the garden are named from their shape and tone.
- Vacherot's child fountain is by Max Blondat. Ours follows two photographs, front and left side. The back is inferred.
- Lyon was solved on 22 December from A45578S, A47957S, A45503S and A45488 with the air photograph: centre (-26.3, 392.6), 16.3 by 50.2 m, walls 4.96 m. It stands 2 m west of where plan III has it, as Mulhouse does. Those four plates put the avenue lamps near z 344.5, 377, 409 and 441. See [the log](../../log/2026-12-22-lyon.md).
- Plan III against ours, still to move: plot 13 (-23.9, 433.4), Fontaine (25.9, 432.2), the northeast wine tower z 295.8, long pool (-2, 294.1).
- Theatre and library: the outline, doorways and roof heights are measured, but no photograph of them from the ground is held. Bars, hoods and mouldings are inferred.
- La Douce France: four pillars carried carved figures. Ours are plain until a close photograph is found.
- Court beds have a broad band of yellow-green foliage around dark red in A47172 and A47173. Ours are too loose and too pink. The pools reflect too much sky.
- The canopy ceiling of the court is too orange. The plates show cream.
- French gallery: what A45557S and A45595S still show and the scene lacks is listed in [the log](../../log/2026-12-22-french-gallery.md).
