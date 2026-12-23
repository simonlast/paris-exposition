# South esplanade

Pavilions, galleries and wine towers south of z 120. Code in `src/south/`.

## Settled positions (x, z), from the air photograph

| What | Where |
|---|---|
| Diamantaires (36) | -49.3, 267.3, 8.3 m across the corners and 11.3 m high. A45560S and A47963 fitted together, median 1 px |
| Iron gateways by the Diamantaires | -60.1, near jambs at z 268.4 and 258.7. `ironGateSites.ts` |
| Balustrade before the brick pavilion | z 251.3, x -65.5 to -58.9 |
| Lamp at the Studium Louvre's door | -16.25, 221.3 |
| Concrete post north of the lawn | -41, 255.6 |
| Goldscheider (41) | -19.85, 206.3, front to the avenue. North side and lean-to from A45591S. Porch pattern, glass door and slates from A47970, in `src/south/goldscheiderPorch.ts` |
| Copenhagen (43) | Backs on x -52.07, front corners on x -42.33, middles on z 155.75 and 189.41, terrace between them at 1.12 m. Two plates solved together to 2 pixels. All in `copenhagenSites.ts` |
| Georges Crès, bookshop (42) | Middle of the front on z 205.55, noses on x 11 and 11.4, wall between them on 14.4. Plan IV and the solved camera of the ministry's photograph 00158918, which is printed **mirrored** (A46181X has the door on the right). The stepped wall and the walled lawn behind: A45532S, plan IV and the vertical photograph. `src/outer/cresPlan.ts` |
| Christofle and Baccarat (45) | Front wall on x -14.65, middle z 138.02. Postcard NGV 80193 solved with the air photograph, all corners within 3 px of 1280. `christofleSites.ts` |
| Shaft and trellis south of 45 | Shaft (-22.9, 147.5), 8 m high, trellis on z 148. They mirror the ones behind the glove pavilion |
| French gallery (7) | Posts on x 39.14, every 6.36 m from z 306.2. Wall on 43.37, free posts of the courts on 43.56, post heads at 5.37 m. The eave reaches 0.9 m past the posts. Section solved from three plates at once, `east` in `src/south/towerSites.ts`. First court: fences on z 332.1 and 337, fronts on 325.63 and 344.01 (A46158S and the air photograph) |
| Foreign gallery (8) | Posts on x -41.63, every 6.36 m from z 307.2. Wall on -45.47. The middle of its sculpture court lies on the axis of Vacherot's garden. The wine tower north of it stands at (-54.47, 295.3) |
| Nancy (14) | 22.94, 392, 0.55 m farther west since 23 December (see the walk below). The round hall is open from front to back |
| Roubaix-Tourcoing (16) | 23.05, 351.8, moved likewise, an octagon 16.44 across |
| Collectionneur (19) | Centre line x -26.26, garden front z 326.6, 18.5 m wide, tiers at 5.13, 6.87, 8.6 and 10.36 m. A45522S, A45494 and A45579S solved together with the lamps, Mulhouse, the wine tower and the air photograph. `hotelSites.ts` keeps the fitted numbers; `ground()` turns them into metres (1.04 in plan, 1.025 in height). See [the log](../../log/2026-12-23-collectionneur-in-place.md) |
| Restaurant and club of the press (33) | One building round the trunks of the trees, x -122 to -87, z 243 to 278. Outline plan IV (I 109), walls and windows A73233X, roofs over the gate A48046S. `src/outer/pressePlan.ts` |
| Restaurant de l'Écureuil (28) | I 45 on plan II, x 90.9 to 119, z 531 to 553. Only the plan shows it. Bend round the large floor at (108.9, 543.6). `src/outer/ecureuilPlan.ts` |
| Offices of the station (34) | Low row, x -115 to -73, z 225 to 234. Plan IV and the edge of A73233X. `src/outer/officesPlan.ts` |
| Domed pavilion (38) | (47.6, 266.1), octagon of 8.2 m, 11.1 m high. A45501S and A47981S |
| Lily basin | Middle (-1.08, 295.26), from the air photograph. A45494 and A47981S agree |
| Vacherot's garden | Centre (-26.15, 336.15), on the axis of the house, from the air photograph; paving at -0.458, square 16.4 across. All in `gardenSites.ts` |
| Two flag masts of the Sèvres garden | (29.2, 296.3), 15 m, and (10, 259.4), 10.45 m. No flag stands on the roof by the Martel trees, see [flags](../../crafts/flags.md) |
| Avenue lamps | Two rows that are not mirrored. West: x -12.6 to -12.3, z 316.7 to 440.8, about 31.1 m apart. East: (10.2, 316.1), (10.3, 347.2), (10.5, 377.7), then x 11, z 407.2 and 438.4 (A45492, A45582, A46722S, A45504S, air photograph). The last pair stands at (-13.3, 469.8) and (10.4, 469.5) (A45486, pc-fountain-avenue), and one alone before the east doorway of the court at (29.55, 494.82), `courtPost` (A45561S). 8.7 to 8.9 m high, lanterns 1.3 m north and south of the post. `lampLine` in `avenueLamps.ts` |
| Cour des Métiers | Walk 0.70 m, strip round the hedges 0.17 m, four steps between them at 9.9 to 11.3 m from the middle. Hall 0.36 m. Turret centres at x ±16.5 and ±24.4, z 509.4. Garden centre (0, 545.3), walls 15.3 from it. Street wall z 572.3 |
| Covered walks beside the court | Plan II, 1.7 m north like the turrets: posts in pairs on rings of 11.7 and 16.2 m about (±28.05 from the axis, 497.9), at 0, 23.2, 31.4, 55.8, 63.7 and 90 degrees, and a last pair at the wall. 0.87 of the height of the long galleries (A45561S). `curve` and `walkPosts` in `courtSites.ts` |
| Painted walls | South: L’Enseignement, L’Architecture, Le Mobilier. East: Les Transports, Les Sports, La Rue. West: Le Théâtre, La Parure, Les Jardins. The north side is open |
| Lalique fountain | (-1.15, 491.4), 13.7 m high, sixteen tiers and 128 figures. Pool 15 m across its flats, grass out to 19.5 m inside a thin iron edging (17.8 toward the avenue), round pavement with its kerb 10.6 m from the centre |
| Axis of the court | x -1.15, the middle between the kerbs of the avenue. Everything round the fountain is mirrored about it (`axis` in courtSites.ts) |
| Mulhouse | (-26, 353.1), 9.7 m high before its scale of 1.05. Aerial of 24 May with A45578S and A45549S. Its west half and roof pattern follow pc-esplanade-night |
| Pavillon Lalique (10) | 19.9, 470.8, turned 43 degrees, floor 0.449. Hall 8.95 square inside, 5.9 high; dining room behind it, 8.6 by 5.8. From the plan of the report (sheet 13), A46182S and plate EAL 22, solved apart and agreeing. `gardenPavilionSites.ts` |
| Vacherot's garden | (-25.4, 336.3), pergolas 7.9 m from its centre. A45549S, A45578S, A45514, A47055S, A47058S |
| Theatre and library | x 27.2 to 51.6 and -50.9 to -26.9. All blocks are in `courtSites.ts` |
| Museum (13), Fontaine (12), Art et Décoration (11) | Middles (-26, 432.1), (23.65, 431.8) and (-26.2, 467.1), three octagons 16.1 m across. Vertical air photograph less the lean of their height, and pc-esplanade-night |
| Gardens I.97 bis and I.55 bis | South of the museum and of Fontaine, in `jardinSites.ts`. Plans II and III and A-144_0047. No plate shows flowers there, so the beds are plain grass |
| Seen from the wine tower | pc-esplanade-night, pc-bridge-end-night and pc-esplanade-night-2 look south, north and north east from the terrace of the north west tower. They fix roofs over the whole esplanade. [What they show](../../log/2026-12-22-from-the-wine-tower.md) |
| Seen from the Invalides | pc-esplanade-day shows every south face. Its camera was solved again on 20 corners after the court moved. Between the two houses runs a plain cement wall, 5.5 m high, with three windows. The roofs behind it rise toward the court |

## Methods

- To place a building between known ones, lay outlines on `plan-1925.jpg` and push each point away from (62, 353) by its height / 2200 of its distance. Mulhouse, Lyon and the museum meet it within 30 cm.
- Signs hang in `src/signs/places.ts`, not in the pavilion's own file. See [signs and lettering](../../crafts/lettering.md).
- The names on Nancy and Roubaix (`src/signs/provinces.ts`) and the lines over the class 7 door (`src/signs/classe.ts`) stay with their buildings, each letter between measured edges.
- Real stone, mosaic and carving are lifted from photographs into one picture, `public/south/gallery.webp`, by `tools/gallery_marble.py`.
- `tools/esplanade_lifts.py` does the same for Roubaix, Nancy and the Diamantaires' workshop, into `public/south/lifts.webp`. Pieces are placed with `lift()` in `lifts.ts`.
- The marble of the Jardin des Nymphéas (37b) is traced from A45501S by `tools/sevres_marble.py` into `public/south/sevres.webp`. `sevresMarble.ts` lays it on the arches and the low wall, and also makes their kerb, steps and chain. Wall 44 cm high, slabs 4.5 cm thick with a dark beaded channel between them. See [the log](../../log/2026-12-22-sevres-marble.md).
- `cathedralGlass.ts` is see-through amber wire glass. Its shadow drops every other texel, so half the sun comes through.
- The Diamantaires' frieze is traced as real relief in `diamantaireFrieze.ts`, from faces squared up at 500 px a metre.
- `tools/pavilion_panels.py` squares up a wall panel through a fitted camera. `tools/plate_fit.py` solves cameras and sizes together.
- Pavilion 18 has four narrow slated arms about a hub at x 25.1, z 314.2: 7.5 m high at the ends and 9.5 m in the middle. The west and east gables stand 8.4 m from the hub, the north face 9.2 m behind the plot's middle. A47971S, A46722S and the air photograph were read together. The north and east walls are inferred.
- The first eastern court ends in a plain gable with a door between two niches (`plainEnd` in `longGallery.ts`). The eave balls are white on both sides.
- The southern eastern court is the decorators' (`classSeven.ts`, places in `decorators` in `towerSites.ts`). Its plan is on the air photograph, its front in A47983 and A47965S. To measure there, redraw the plates square on or from above; in A47983 take the lawn 17 cm higher than it is built. The two carved slabs beside its door are casts, `classe-seven-left` and `-right` ([how](../../log/2026-12-23-class-seven-slabs.md)); the wall across the court keeps plain ones, because no plate shows it.
- The southern western court is that of Joseph Bernard's dancers (`bernardCourt.ts`, places in `bernard` in `towerSites.ts`). A46160 gives its front and porch, the air photograph the four hedges. The dancers are casts on both fronts (`tools/bernard`, from the surviving plasters), the two small pictures come from `tools/bernard_court.py`. Its porch edge has round tiles and no roses.
- The gallery's walk passes through framed doorways beside each wine tower's porch (A46163S). They are the wings in `wineTower.ts`.
- The free posts of the western courts stand at x -46.1, the wall of the halls at -45.47.
- After adding or moving a building run `tools/bounce.mjs`, `tools/bounce.py`, `npm run shelter` and `tools/groundZones.mjs`.
- Large Albert-Kahn scans sit behind the `data-url` on the museum's document page.
- Plan II of the official report (plate 0013, 1:400) gives true sizes at this end. Photographs taken in one closed place give shape but not size: the Cour des Métiers was fitted 10% too large until the plan was laid over it.
- `courtSites.ts` keeps the fitted numbers and two frames that carry them to true metres. Draw inside `solved()` in `court.ts`, and scale a camera the same way.

- The grey posts of the western gallery carry stone lifted from A45489 by `tools/gallery_posts.py`. Posts 6 and 5 and the court post behind 6 show their own slabs on the south face, so keep their numbering. The red posts of the eastern one come from `tools/gallery_east_posts.py`.
- The galleries repeat every 6.36 m, so a camera can be a whole bay out and still fit the posts. Check it against the end of the wall and a pavilion opposite.
- The polished marble mirrors the walk in its shader, `galleryPolish.ts`. If a front opposite moves or changes height, change it there too.
- The esplanade slab has a square hole for Vacherot's garden (`landscape.ts`). `groundHeight` knows the floor, steps and lawns through `courtFloor()`.
- Plan III (plate 0016) places houses west of the avenue to about half a metre. One photograph alone could not give the lens for the garden. The plan's 9.4 m from door to fountain settled it at 45 degrees.

## Sèvres and its two gardens

- Everything is 1.19 times the size of the first fit. The wine tower in A46215S and the vertical air photograph agree on it within half a metre. `fit` in `src/south/sevresSites.ts` turns the first fit's numbers into metres.
- Middle of the court (-1.08, 267.33). Rows of urns 23.2 m apart, urns 10.47 m apart. Middle of the round basin (-1.08, 295.26).
- Basin roses: `roseClump`, three rows of young roses, each tied to its own stick, in stone frames with real soil. A45492.
- The halls are eight-sided, 19.9 by 15.8 m, their short ends bowed, middles 19.9 m either side of the garden's middle. The fascia with its ledge runs from 4.4 to 5.6 m, no windows. Each has a mouth 3 m wide between reeded walls, an oval relief 4.2 m either side and a blue vase before it. `src/south/sevresHalls.ts`.
- Inside (`src/south/sevresGarden.ts`, sizes in `sevresSites.ts`), from A45505, A47065X, A47066, A47087S and A47088S: floor 0.62 m up; rows of ribbed piers 9.14 m either side of the middle, 2.09 m apart, with stud-link chains; four L-shaped pools with blue tiled rims, each round a cone of box; the rims are laid tile by tile (flower tiles between round-topped ones, two blues) and water lilies float in square trays (A47088S, CNAM-II-12); low seats with stepped ends, each end with a small pointed head; raised walks beside them. The whole garden is the same on both sides of one middle, 0.17 m south of that of the urns. The vertical air photograph shows this to about 10 cm, and four cameras (A45505, A47066, A47087S, A47088S) agree with it. The sign in the middle gap reads "Manufacture nationale de Sèvres, entrée par le pavillon de droite".
- Bouchard's fountain: a cross 4.12 m across, in a round bed of the same size, five rounded steps on every arm, a bowl of 1 m. The figures on the tiles are drawn, not carved. Three drawings are traced by `tools/sevres_figures.py` and serve the eight faces.
- The floor is one picture of a quarter of the mosaic (`tools/sevres_floor.py`), laid four times. It took the place of 200,000 triangles.
- Fronts of the halls: mouth 2.95 m wide and as high as the wall, reeded fields of 1.76 m that turn into it, then a smooth wall with a round relief, 1.5 by 2.16 m, 4.08 m either side of the mouth. Max Blondat's children: fire and water in the east, air and earth in the west (`src/south/blondat.ts`). The west mouth lies 0.43 m to one side. A blue vase stands on a post before each relief.
- Animals on the bases by the walks (`src/south/sevresAnimals.ts`): the ram in the south-west (A47088S) and a curled animal in the north-east (A47066, A47087S). The other two repeat them.
- Tricolours at (10, 259.4), 11 m high, and at (29.2, 296.3), 15 m high. Avenue lamps at (27.3, 287.5) and (-30.2, 288.2).
- The northeast wine tower stands at z 295.7. The porch of the gallery runs on to it over the last 2 m.
- Wikimedia Commons serves the plates marked S at 1920 pixels, twice the size we had: change `960px` to `1920px` in the address.

## Open

The order to take these in is in [the record](../../critique/views/south-esplanade.md).

- The painting in the north gable of the long western hall. Only its upper left part is known, from pc-esplanade-night.
- Copenhagen's roofs, the height of the bridge arcade and the place of Lalique against the views from the wine tower.
- Nancy: A46200 has the north-west corner about 1.3 m further south, with a wider window, than A46213S gives. The hall is darker than plate LVIII. The frieze is a photograph in a frame until the carved one is ready.
- Pavillon Lalique: the child statue on each marble table and the four white reliefs over the doors of the dining room wait for the statue threads; plain panels stand in their place. The plaster of the glass ceiling is one body baked by `tools/lalique/ceiling.py` from lines read off A46182S; correct a line there and bake again. Inferred: the ceiling within 2.2 m of its middle, the rose where the ribs meet, the roof light, the dining room from outside, the backs of the wings. The showcases stand empty, because no plate shows what they held. The great vase shows the room through its own material, `src/south/laliqueGlass.ts`: it holds the brightness of the hall as fixed numbers in `behind()`, to be scaled when the light there changes.
- Roubaix: the lead of the north gable is a guess. No plate shows that front.
- Martel's four concrete trees stand in `martelTrees.ts`. The lowest tier and the far sides are inferred.
- Christofle and Baccarat: the north end, the back, the walled bed behind it and the rooms are inferred or missing. The hall had a fountain chandelier by Baccarat under the dome; it can't be entered yet. Most lines of the two craftsmen's lists can't be read.
- The carved panels beside the Musée d'Art contemporain's name are inferred. Only their size, frame and tone can be read on plate XLVIII.
- Crès: the north half repeats the south one, as on the plan. The marks on the dark plaques, the curls at the top of the door grille and the titles in the windows cannot be read. The lawn on its south side ran to the kerb by summer, though not yet in the air photograph of May. Folding chairs stand along it in A46181X and are missing. In that comparison the bookshop comes out 17 percent too narrow and 30 px of 800 too far left, the obelisks 10 percent, while the Louvre fits: its camera should be fitted again with the bookshop's corners as marks.
- Plot 31 is cleared: plan II draws nothing there.
- Wine towers: A45522S, A45504S and A47957S each want them 1.5 to 4 % taller, more toward the top. Ours are still 29.7 m to the top of a cap.
- The walk before the French gallery: since the porch grew by a tenth, A45557S puts Roubaix 0.6 m farther west and A45594S puts Nancy 0.35 to 0.5 m farther west; the photographer of A46158S had no room behind them either. Both moved by 0.55 m with their hedges and cameras.
- Nancy's low wing toward the avenue stands about 1.5 m too far west in A45504S, 1 m before that move. So the wing may be shallower than it was fitted.
- Northeast wine tower in A45557S: its cap stands 52 px of 2000 higher and 7 % wider than ours. A46158S does not ask for that. Not explained.
- The domed pavilion (38): its name, the north and east fronts and the room behind the glass. The hut with a flat roof at (47.6, 277) in A47981S and A45501S.
- Garden of Sèvres (A45505): the statue in the porch of the west hall; the near seat in A47065X is longer than ours. The south-west corner is mirrored.
- Sèvres, from the three plates of September: not built: the brown border round each cone, the sign in its place.
- Sèvres, street fronts: built from A47976, which shows the northern half of the west hall's. The drawing in the oval can't be read (it matches none of Blondat's other four), so the disc is plain. The other half and the east hall repeat it, inferred. No plate shows a room behind, so the doors are shut.
- Not placed yet, seen in A47976 and A47065X with cameras solved on Sèvres alone: the canopy of the diamond pavilion starts 5 degrees further left than ours, La Maîtrise stands about 1 m further left, and the northwest wine tower about 3 m to the right and 2.5 m higher.
- Lily pool with the marble arches: settled. A45501S, A46215S, A46334S and A47208 fix it to the garden, A45494 and A47981S fix it to the ground, and the vertical air photograph shows both. The whole garden, its halls and ten of its cameras moved 0.28 m west and 1.23 m south together. The garden's floor lies 25 cm below the road (A45492). The planting is that of 18 June (A45492, A45494, A45501S): slender roses on canes. By September and October (A46334S, A47208) they were full, round mounds.
- Sèvres: the rooms are still closed (A47071, A47072). The tiled relief on the cut corner of the east hall (A45583S) is not built. The porch doors are inferred.
- Copenhagen: the robed statue and the king's bust follow outlines only, the plates are too coarse for faces. The name on the north pavilion, its goods and the way from the terrace to the shops are inferred. The beds and pots hold cinerarias, seen in plates 137 and 138 of La Construction moderne. Their dark colours are inferred. In the southern bed the edge is read from the tops of the plants, 0.45 m up.
- Goldscheider's front windows (`goldscheiderWindow.ts`): the two domed lamps and the round jar follow A47970. The pale figure beside them, about 73 cm high with one arm raised, cannot be identified and is too coarse to copy, so its place is empty. A surviving piece by another sculptor stood there until 22 December and was taken out, because nothing puts it in this window. The dark shapes at both ends of the left window are left out, and the room behind is inferred.
- Roofs of plots 1 to 19 against the air views.
- Collectionneur, Ruhlmann's boudoir: `boudoir.ts`, in the south-east corner of the house, behind the window on the avenue. Sizes from A46733S (camera solved to 3 px) and the plan in La Construction moderne; its own sizes come out a tenth too large for the house, so it is placed at 0.9. The half of the room behind the photographer mirrors the other half, inferred. Left out: the bronze dancers and the portrait on the mantel, the child by the window. Its north doorway is open toward the passage of the SORTIE door, so that door can be joined to it.
- Collectionneur, round grand salon and gallery: `grandSalon.ts` and `salonFurniture.ts`, all sizes in `hotelSites.ts` (`grand`). Six photographs of the Musée des Arts décoratifs were solved together for cameras and room. The two colour plates A47059S and A47060S settle grey silk, blue carpet and blue bench; the coloured plates of 1926 show rose instead and are not followed. Inferred: every colour outside those two plates, the backs of the furniture, two of the four quarters of the carpet. The pictures of the marble, the seats' silk and the carpet are remade with `tools/salon/`. Judged on 22 December before the last pass: gap 3 from both solved cameras, mostly for the flat light, which waits for the next trace; then weakest are the table tops that do not mirror, the hard blocks of the flowered sofa and the daylight curtain without a view behind it. See [the log](../../log/2026-12-22-round-salon-again.md). Of the names on the gallery wall only the letters that can be read are painted. Left out, for the statue threads: Bourdelle's group on the lacquer cabinet, the busts, the bronzes on pedestals beside the windows and piers, the animals on the round table and the gueridon.
- Collectionneur: the porches to the west. The flowers of the garden are named from their shape and tone.
- Janniot's group is a scan of the original, placed in `src/sculptureSites.ts` on the block that `collectionneur.ts` builds. Its size is the museum's, so move the block, not the scale.
- Vacherot's planting follows A45514: a table of rose masses per pier (`roses` in `vacherot.ts`), one drift at the tip of each lawn by the avenue, white flowers in the pots on the steps. See [the log](../../log/2026-12-22-pergola-garden-planting.md).
- Vacherot's child fountain is by Max Blondat. Ours follows two photographs, front and left side. The back is inferred.
- Diamond pavilion: its canvas blinds are rolled up (A47092S, September). A45560S has them out.
- Studium Louvre (A45506, A45551, A46181X): the porch is 3 m deep, chairs are drawn at their own size inside the scaled group, and the clipped balls were placed through their middles, because their feet give other places in each photograph. The dining room on the terrace is fitted to all three: glazing at 5.65 from the middle, broad posts at 1.46 and corner posts at 2.3, eight piers at 3.3 with arches. The white shapes in its side windows are half curtains, not openings.
- Beds of the Cour des Métiers (A47172, A47173): the golden band runs all the way round, and the dark red inside is about twice as high. Avenue beds by Mulhouse (A45549S, A45578S): heads crowd towards the hedge, lobelia between the leaves. See [the log](../../log/2026-12-22-avenue-and-court-beds.md).
- Lyon was solved on 22 December from A45578S, A47957S, A45503S and A45488 with the air photograph: centre (-26.3, 392.6), 16.3 by 50.2 m, walls 4.96 m. It stands 2 m west of where plan III has it, as Mulhouse does. Those four plates put the avenue lamps near z 344.5, 377, 409 and 441. See [the log](../../log/2026-12-22-lyon.md).
- Plan III against ours, still to move: the northeast wine tower z 295.8, long pool (-2, 294.1).
- Theatre and library: only the faces toward the street are photographed (pc-esplanade-day). The doors on the other sides, their hoods and mouldings are inferred. A tall round arch stands beside the library there and is missing here.
- La Douce France: four pillars carried carved figures. Ours are plain until a close photograph is found.
- Court beds have a broad band of yellow-green foliage around dark red in A47172 and A47173. Ours are too loose and too pink. The pools reflect too much sky.
- French gallery: what A45557S and A45595S still show and the scene lacks is listed in [the log](../../log/2026-12-22-french-gallery.md).
- French gallery, trough over the porch: A46158S (31 August) shows it full of flowers, the June plates nearly bare. The scene follows August. What is inferred in the first court is in [the log](../../log/2026-12-23-french-porch-and-first-court.md).
- Cour des Métiers: five plates solved together (A46166S, A46172S, A47122S, A47125S, A47172) agree to 3 px at 2000 on paintings, jars and pylon. In court units above the street: garden and strip 0.09, water -0.2 (the esplanade is cut open for it), jar stands 0.09 to 0.74, jar lip 1.70, pylon 2.87, walk 0.79. Jars at 10.5 on the diagonal. All five lenses then stand 1.39 to 1.5 m above their floor. The painting frames beside the middle bay may be 8 cm wider. See [the log](../../log/2026-12-22-court-ceiling-and-steps.md).
- Lyon: urns 3.08 m apart from z 386.45 northwards, panels 2.97 m apart, camera of A47957S 1.91 m up. See [the log](../../log/2026-12-22-lyon-front-close-up.md).
- Mulhouse, the room behind the front: only what A47222 shows, which is panelling, a far window, a pale curtain and a pile of striped cloth.
- To check, from the plates of Sèvres solved on 22 December (`2a714951`): in A47976 the glass canopy of the Diamond pavilion begins about 5 degrees further left than ours, its octagonal lamp hangs lower and further left, and La Maîtrise stands about 1 m further left. In A47065X the northwest wine tower stands about 3 m further right and 2.5 m taller, unless that camera is at fault.
- Collectionneur, Joseph Bernard's frieze: the State ordered it for the fair as an enlargement of his marble of 1913 (Musée d'Orsay RF 3514, [Joconde](https://pop.culture.gouv.fr/notice/joconde/000SC010061)). The salon's three panels are carved from his plaster in Nantes (`tools/rotunda_frieze.py`, places in `frieze` in `hotelSites.ts`). A46723S and A45579S, unrolled from the wall, fix the dancers of all three panels and the crouching children. Inferred: the musicians at both outer ends, from the order of the plaster, and which two women stand in the left panel. A veil or branch over the children in the middle can be seen but not read, so it is left out. A cast of 1925 in the Musée d'Art moderne de Paris is [photographed under CC0](https://commons.wikimedia.org/wiki/File:Paris_8e_-_Petit_Palais_-_Exposition_Le_Paris_de_la_modernit%C3%A9_-_La_Danse_(Joseph_Bernard).jpg).
