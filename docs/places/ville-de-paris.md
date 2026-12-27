# Ville de Paris

Plot 94, R38 on plan VI of the official report: a long white pavilion with a portal three storeys high, east of the club of the architects. Behind its forecourt with the fountain R40 comes, at the east end, the Jardin des Oiseaux (R36 bis) with the portico of the marble works of Saint-Pons (R36), plot 94b here.

`src/places/outer/villePlan.ts` holds the measures, `ville.ts` the building, `villeIron.ts` the ironwork by Baguès, `villeMarble.ts` the garden, `saintPons.ts` the portico, `tools/ville.py` the marble.

## Evidence

- **Place and walls.** Plan VI in the frame of [positions](positions.md). The middle of the portal is at x 208.9, z -214.55 and the building is turned 22.1 degrees. Our old plain hall stood 47 m further east, on the garden.
- **Portal, vases, fountain.** A47657S and A47658S, solved on the portal, the two vases, four trees and the fountain. The ministry's 00159085 shows the portal with the right wing, 00159086 the west end, 00159518 the door (link only).
- **East end, cages, wall, portico.** A45409S and A45410S, solved on the corners of the end wall and two cages. The four openings, the grilles, the gilt tiles and the marble band are all in even shade there.
- **Marble.** The pictures are the stone itself, from the plates (`tools/ville.py`). Over the door it gives back 0.97, 0.93 and 0.82 (red, green, blue) of the light of the white wall beside it.
- **Portal, close up.** The frames of the door step back from the face of the wall, 16 cm wide each: every one has a shadow under the one outside it. The arms lie in a sunk square, with a full shield, a crown that widens upwards and a scroll at each shoulder. The two great vases have a pier of blocks up each side that becomes the handle and curls into a shell. Their stone is a neutral grey beside the wall, not blue.

- **Cages.** 1.24 m square, floor 0.61 m and rim 1.73 m above the beds, from A45409S and plate LXXX solved together. Plan VI draws squares of 1.2 m.
- **Kiosks of the wine office**, R34 bis: `src/places/outer/vin.ts`, measures as `vin` in `villePlan.ts`. Plan VI has every post of the row: two eight-sided pavilions, two galleries and a middle one open to the garden. Plate LXXX through its solved camera gives the frieze at 3.4 to 3.9 m, the tent roofs up to 5.6 m, the names OFFICE NATIONAL DU VIN, VOUVRAY and SAUMUR, the dark back wall with its openings and the hooped chairs. The southern half repeats the northern one. A45606S gives the colours and the near end: slate blue posts, trellis on roof, friezes and parapets, sawn brackets, flowers hung under the friezes, the name RABELAIS on the gallery, cut by the edge of the plate after an M, and a low paved terrace with the hooped chairs in front.
- **Portico, close by.** A45606S, solved on its eight columns and the kiosks (about 3 of 2,000 pixels). Platform .95 m, ledge 1.46 m, capitals 3.12 m, underside of the roof 5.1 m. The columns are blue grey turquin, the ledge is rose, the planters are pale with veins, the back wall is ochre. The heads of the capitals at 3.12 m also fit A45409S; an earlier 2.76 m was wrong. `src/places/outer/saintPons.ts`, marbles from `tools/saint_pons.py`.
- **Kerbs.** On the side of the pavilion the outer kerb is set with white and dark tiles by turns, on plate LXXX. The caption names the garden's makers: composed by Albert Laprade, tiles by the Carreleurs de Paris, cages by the Charpentiers de Paris and Baudet-Donon. By then the beds had grown full, and the daisies of A45409S were over.
- **Portico, long view.** Plate LXXX of the report's volume XI ([Cnum](https://cnum.cnam.fr/pgi/fpage.php?4XAE94.11), link only) looks along it from the west end of the cages: seven slightly pointed arches on marble columns, stepped blocks over the capitals, pots on a low wall 0.5 m above the platform, shrubs before it, slabs of dark marble on the back wall. The camera was solved on two cages and the six columns. At the far end stand the timber kiosks of the wines, R34 bis: OFFICE NATIONAL DU VIN, and VOUVRAY and SAUMUR on their friezes.

## Settled

- The survey's lawns of today lie over the forecourt and the garden. `villeCourt` in `villePlan.ts` lays raked gravel there. It is part of `walks`, which the city's ground, the fair's ground and the travelling grass all read.
- The dancers carved round the fountain, the four tall figures on the wings and the reliefs of the ends are left out until our figures are good enough. Their panels are plain.
- The sign over the marble works is whole in A45606S: MARBRES DE Sᵗ PONS, with (HÉRAULT) under it.

- **The avenue behind.** Plan VI has two rows of street trees along the back wall, one every five metres (`avenue` in `villePlan.ts`). They are the dark wall of leaves in A45409S and A45410S.
- **The light of A45409S** is an even pale sky: nothing throws a shadow, on this plate or its twin. It is cream on everything: red is one and a half times blue on walls and gravel alike, in linear light. Its own `warm` in `parisLight.ts` gives that.
- **The old trees at the garden of the birds.** Plan VI draws three thick round trunks on the landings of the flight into the garden (`elms` in `villePlan.ts`). The first hangs into A45409S and A45410S. It is grown limb by limb from the plate in `tools/plants/hangingElm.mjs`, whose rims say where leaves may be seen. Change the camera of A45409S and it has to be grown again.
- **The forecourt.** Plan VI draws two small beds and a paved strip where A47657S has two large ones, close to the fountain, with a chestnut at the inner corner of each, big-leaved shrubs and a row of folding chairs. The photograph gives these (`near`). The plan keeps the rest.

## The fountain by Roux-Spitz

R48 on plan VI, plot 95 here, with reliefs by Delamarre. `src/places/outer/rouxSpitz.ts`, measures in `rouxSpitzPlan.ts`. It stands on the axis of [Moser's garden](club.md), 61 m from the camera of A45406S.

- **Evidence.** Plate LXXVIII of the report's volume XI shows it close by, A45406S from afar and in colour, plan VI its place and its eight sides. The heights of the three steps agree between plate and photograph to about 1 %: 2.8, 4.4 and 6.1 m.
- **The relief.** The print shows leaves and stems with deep cuts between them on the upper part and the outline of a figure lower down, about 40 pixels wide. Only the cuts that can be seen are cut. The figure is left out. The other three faces repeat this one.
- **The trellis** stands 6 m behind, with an opening and a small shelf in every bay. Its colour is that of A45406S. The dark shrubs behind it and the flowers in pots are on both, their kind is not known.
- **Level.** A45406S has the foot of the pillar higher than a level ground gives, because [Moser's garden](club.md) in front was sunk by about 55 cm. That leaves some 35 cm that ours still lacks.

## Inferred

- On the arms of the city: the ship, the lilies and the sprays. The plate shows light and dark masses there; the city's arms are always these.
- The back, which no photograph shows: plain, with the plinth and cornice of the front.
- The foot of the great door. Colour plates show only its head and its scrolled border.
- East end of the marble portico as a mirror of the west end. The last two of the four slabs on its back wall.
- Behind the glass is only a dark curtain. No room was photographed through these doors well enough to build.
- Did the garden of the birds lie above the forecourt? Plan VI has two levels: a flight about 11 m long, in three bays between x 243 and 249, leads from the forecourt to a small square south of the garden, and two short flights, near (246.5, -197.5) and (269.7, -188.5), lead from there through the planted edge. The height is not settled. An earlier reading of 0.7 m came mostly from cages that were drawn a fifth too small. With A45409S and plate LXXX solved together the garden lies anywhere from level to half a metre up, and level fits nearly as well. Ours stays level.
- The paved gardens between the beds and the avenue, on plan VI.
- The mosaic drinking fountain in the ministry's 00159489, a bowl about 2.5 m high before an end of the pavilion. Its place is not known: it is not R48.
- Two more fountains of this garden survive in Boulogne-Billancourt, and [one page](https://vestiges-expositions.fr.gd/VESTIGES-1925.htm) shows each in 1925 and today: the *Fontaine du Rire* by Paul Moreau-Vauthier in glazed stoneware by Gentil and Bourdet (square Léon Blum), and the bronze *Fontaine des Cygnes* by Marcel Loyau (place Denfert-Rochereau; also plate LXXXI of the report's volume XI). The 1925 view of the swans has a basin, a trellis and white posts behind, which fits the round basin R46 (plot 95b); not proved. Where the *Fontaine du Rire* stood is not known. Both are figures, for the statue threads.
- The dancers round the vase of R40. A47657S shows arms, backs and hanging cloth, but the heads are under the ivy and the bodies run into each other at 7 mm to the pixel. No name and no closer photograph turned up on 23 December.
- A second fountain by Roux-Spitz, with bronze figures by Martial (plate LIX of the report's volume XI). Its place is not known.
- Three benches before each wing are on the plan only, and their form is not known.
- The hall of the Office national du vin, R34 on plan VI, east of its kiosks: an outline 10 by 15 m and no photograph, so it is left out. The words on the oval board of the kiosks cannot be read and are left blank. What follows RABELAIS after its M is not known.

## The zinc pavilion of the Asturienne des Mines (R 42b)

Plot 42r here, behind the drive and north of Limoges, by an unnamed architect. Code in `src/places/outer/asturienne.ts`, measures in `src/world/asturienne.ts`. [Why it looks so](../../notes/A47889.md).

- **Evidence:** plan VI for the outline, the side windows, the fountains and the trees; A47889, the only photograph, for everything on the front and the rim of the canopy on the right side. Its camera was solved to about 3 of 2,000 pixels.
- Plan VI prints R 42b twice. The other one is the tiled kiosk nearer to Limoges ([Cours-la-Reine](cours-la-reine.md)).
- Two trees of the plan were missing in `northTrees.json` and are added.
- **Open:** the room, the monument R 45c behind it.

## The mausoleum of Champagne (R 42a)

Plot 42a, shown by Reims on a mound of lawns between two flights of steps. Code in `src/places/outer/reims.ts`, measures and the shape of the mound in `src/world/reims.ts`. [Why it looks so](../../notes/A47891.md).

- **Evidence:** plan VI for the steps, the columns, the outline of the lawns, the southern flight, shrubs and trees; A47891, the only photograph, for all heights and the whole front.
- The flight before the door is narrower and has five steps on the plate, eight wide ones on the plan. The plate wins.
- Lantern and tent stand 0.6 m behind the middle of the plan's octagon.
- Five trees of the plan were missing in `northTrees.json` and are added. The bare one before the mound has its own stem (`tall` in `src/world/reims.ts`), with a grown crown on it.
- Plan VI knows every tree between here and the zinc pavilion, so no estimated ones grow there.
- The lawn over the walk follows the plan, its near edge the plate.
- **Open:** the room behind the pillar, with a small window at the back right, and the back.

