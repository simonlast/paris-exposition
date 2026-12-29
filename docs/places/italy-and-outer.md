# Italy and the outer pavilions

What to take next, with the Porte d'Honneur, Tourisme and Britain, is in [the record](../critique/views/italy-and-the-outer-pavilions.md).

The main gate is kept by the thread for the outline and gates since 23 December 2026. Tourisme, Britain, Alsace, Bretagne, Berry-Nivernais, the CGE tower, the Soviet and the Spanish pavilion belong to "Build the missing pavilions".

## Main gate (plot H)

Code in `src/places/honour/honour.ts` and `src/places/honour/honour/`, cameras in `src/archive/surveys/northSurvey.ts`, [measurements](../../research/atlas/honour.md).

- Position and sizes were solved from three plates together. Do not move it to suit 696 or the air view.
- The pair of banded masts stands beside the gate, on the detailed plan too. Tall double-armed street lamps, 7.8 m high, stand on the paved island and by the west kerb (A45523S, A45525, 696). One photograph alone put the first 5 m too far west; always sight from two.
- Postcard RP-F-2012-96-155, from the roof of the Petit Palais, solves on eighteen points of the gate to about 3 pixels of 1800: x 41.4, y 19.3, z -212.2, looking to the south-west (bearing 231.4), focal length 1621 pixels. The horses of the Grand Palais and the Eiffel Tower fall within 12 and 5 pixels. The clock tower falls 25 pixels, 1.5 m, too far right and so hides the Eiffel Tower. A46137S asks for the same.
- The trees behind the western screen (`clockGrove` in `src/world/model.ts`) are five upright, dense heads, each on its line of sight on that postcard and as high as it shows. A46137S and 696 agree. Flat, layered chestnuts are wrong here: one hid the quadriga and the columns.
- That postcard shows a tall flagpole with a draped flag on a carved foot at about x -17, z -141, before Italy. A45523S and A45525 of June look at that spot and show none, and A47919S of November neither. It is left out.
- The gate's plaster has clouds, stains and runs of its own, read from Brandt's print 361422 (`skin==COAT` with the gate's place in `src/renderer/facade.ts`). They stay faint: from A47920's distance the towers must still read as white.
- Strings of small flags run from the masts to the ground, uneven in size, spacing and dye (A47920). All flags: [docs/crafts/flags.md](../crafts/flags.md).
- CNAM-III-5 is the last gateway of the east side, from the north. The last gateway of each side is wider and has a recess behind it.
- East of the last gateway a pale wall 2.3 m high ran to the Petit Palais: plan VII gives its line, CNAM-III-5 its coping and the slots under it (`src/places/gates/gardenWall.ts`). The two bills on it cannot be read and are left out. The small building with six cells behind it on the plan is in no photograph and is left out too.
- The low fence before the last gateway is cut short to leave a way in, which the photograph does not show.
- The ground before the gate is laid with setts (A46338S).
- Read the gate from Edgar Brandt's prints first, `cca-porte` and `cca-porte-2` in `research/sources/articles.json` (link only, copies to measure in the project files, `outline/gate-prints`). They are far sharper than the colour plates. They gave the ribs and foam of the crowns, the flat bands of the shafts, the stacks of cups beside the doorways, the fields under the hoods, the dark panels of the last gateway and the carved craftsmen.
- The gate is a matt, neutral pale grey: on A46137S and A47920 it has the colour of the sky, beside a brown palace. No source names its paint, and the plates show no metal shine. Do not warm it. Floors of slots and grooves are drawn apart, darker (`floors` in `src/places/honour/shape.ts`), because the traced light is too coarse for them. What still gives the entrance away: `finds/entrance-realism.md` in the project files.
- The carvings are by Navarre: craftsmen, then men hauling and women with bundles, then seven figures. How they were read from the plates is in `tools/honour/panels.sh`.
- Open: the subject over the third gateways, and the statue groups behind.
- The ground behind the gate is in the next section. The lamp and seated group seen from `pc-esplanade-gate` are the tall lamp at the end of the taxi bay and Convers' or Ferrary's group beside the steps.

## L'Intransigeant's tower (66i, plan VII G. 66)

Code in `src/places/intransigeant/`, carvings from [the maker's prints](../../tools/intransigeant/README.md), camera of A46208 in `src/archive/surveys/northSurvey.ts`.

- Width and outline come from plan VII, heights from print PH1985:0164. A46208 was solved on its own afterwards, and the body fits it to two pixels.
- **Plan VII draws the tower 5 m too far south-east.** At the plan's place the kerb lay 2.5 m wrong in both photographs, the tree 5 m wrong, and the columns of the palace a fifth too small. Moved by (-4.5, -2.4) all three fall in place, and the tree and the kerb are where the same plan has them. Do not move it back.
- Door and steps are the best fit of three photographs. Taken alone, the print puts the relief 0.2 m too low.
- Silvery grey, the porch a warmer grey. The architect was Henry Favier, after the plates on the porch. The rest of their text cannot be read, so they are blank.
- Its inside is shut behind dark glass, though A46208 shows the door open: nobody photographed the room.
- Between the newspapers on the walls stand a man running with a sheet and a man reading, traced from the print of the door. The telegraph men over the door are true in outline and pose but soft up close: [what was tried and what to mend](../history/log/2026-12-23-intransigeant-tower.md).
- Inferred: the back and the north side repeat the wall of newspapers, the low room at the back is the plan's outline with plain walls, and the bed north of the steps repeats the southern one.
- The end of the Grand Palais behind it is built since 23 December 2026: [evidence](../../research/bridge-survey/grand-palais.md#the-river-end). Also the small kiosks to the west (G. 66a to c) and the seated figure on the pedestal by the steps of the palace.

## The kiosk of the Nacrolaque (54n, plan VII R. 54)

Code in `src/places/nacrolaque/`. By Pierre Patout for Jean Paisseau, who made an acetate that looks like mother of pearl. [Ministry photograph 00159555](https://pop.culture.gouv.fr/notice/memoire/00159555) shows it from the west in spring, [a printed one](https://www.worldfairs.info/expopavillondetails.php?expo_id=33&pavillon_id=2813) from closer by in full leaf.

- Place, octagon and disc are those of plan VII. The disc, 8.4 m across, gives 00159555 its scale. The side with the name faces south-west there, 25 degrees off the wall of the Élégance behind, while the plan draws the octagon square to it: the photograph counts.
- Two rings of eight ovals, each of fifteen sheets, hang in front of a glazed cabin whose sides have an oval window each. The kiosk was built round a tree. The name is known on the west side only.
- Both photographs are black and white: the clouds in the sheets and the differences between them are from the print, the tint of pearl is inferred. So are the plain timber behind the ovals and the flat roof.
- On the table stand only things that the photographs show, the clock and two small lamps. The rest is too blurred to name.
- Plan VII draws every tree here. Four guessed trunks are gone, and the scene plants none of its own (`surveyed` in `src/ground/landscape.ts`).

## The pavilion of L'Illustration (60i, plan VII R. 60)

Code in `src/places/illustration/`, tracing of its frieze in `tools/illustration/`. By Lambert, Saacké and Bailly, doors by Edgar Brandt.

- Plan VII gives the platform, the eight-sided body with a column on every corner, the doors to the north and south and the window with three sides to the west. The door is [print PH1985:0165](https://www.cca.qc.ca/en/search/details/collection/object/361424), the only photograph found. The rest is the [colour plate of the weekly itself](https://www.worldfairs.info/expopavillondetails.php?expo_id=33&pavillon_id=2816), a painting of the pavilion by night.
- The painter turned the two doors towards each other to show both. The plan puts them on opposite sides, and it wins.
- Heights are scaled on the door, 2.02 m from sill to lintel by the width of the plan: glass to 2.94, band to 3.68, ceiling 3.85, frieze 2 m high.
- **The plate is a night picture.** Its red roof and blue posts may have looked different by day. We took them a little back from the glow of the lamps.
- The holes of the frieze follow the plate on one side, which it shows almost whole. The other three sides repeat it.
- The two reading women on the doors are a relief of their own (`illustration-medallion`), 2 of 5 with a fresh critic. Mend next: faces, hands, the finer folds.
- Left out: a gilt ornament over the lattice at the corners, too small to read, and four of the five lines of text on the glass over the door.

## The plaza behind the gate and the Petit Palais

Front in `src/places/petit/`, outlines of the plaza in `src/ground/plazaPlan.ts`, planting in `src/ground/plaza.ts`, kerbs in `src/ground/layout.ts`. [Sources, methods and what is inferred](../../research/petit-palais.md). The Grand Palais side, west of the west kerb, is in `src/ground/palaisGarden.ts` and belongs to the thread for the views out of the fair.

- Positions come from the air photograph of 24 May 1925 laid flat on the ground. It beats today's plans and trees.
- The bed behind the last eastern gateway holds roses, not a band of white flowers: a mown rim, low bushes, a lawn in the middle and young standards (pc-esplanade-gate, `rosePlot`). [How it was read](../history/log/2026-12-23-rose-bed-behind-the-gate.md).
- The front stands on Girault's plan at x 55.9, z -268. Heights are a compromise between the laser and his photographs. Do not move it by one of them alone.
- The sides, the round corners and the back are in `src/places/petit/sides.ts`, from the same album. `src/places/city/petitPalais.ts` keeps the roofs and the chimney stacks.
- The garden court is `src/places/petit/court.ts`, read off Girault's plan (page 17) and pages 48 to 63 of his album ([measures](../../research/petit-palais.md#garden-court)). It is seen from the air only. Left out: the winged figures on the porch, the boys over the arches, the busts on the piers and the mosaics and painted vaults of the ring.
- The entrance steps have no side walls. They run into the foot of the porch.
- `src/places/city/city.ts` leaves out the city's own streets here, so the fair's ground shows.
- The avenue goes on to the Champs-Élysées as two photographs from the air show it. Kerbs, islands and trees there are in `tools/parisCity.py` (`BEHIND_PALACES`, `GROWN`): change them there and run `--streets`, which takes 20 seconds. The survey's own trees are not used between x -100 and 110, z -512 and -343.
- The ground floor of the front has seven channels, in `channels` of `src/places/petit/basement.ts`. Every wall that touches it takes them from there.
- Open: the two winged groups beside the arch, the two groups by the steps. A small round kiosk near (46, -393) that no picture shows well enough.

## Porte d'Orsay

Code in `src/places/outer/porteOrsay.ts`, camera in `src/places/outer/survey.ts`, [evidence](../../research/atlas/outer.md).

- Position along the quay is good to about 2 m. The canvas is a copy of two autochromes, made by `tools/voguet.py`.
- The town's ground from x 150 lies 3 cm above the bank. Setts and rails step up there.
- The city survey plants trees of today. Look for them in the 1925 roads: three hid the canvas until December 2026.
- Two booths stand on the north pavement (`stall` in `porteOrsay.ts`). Open: the kerb and signs beside them, and the back of the canvas, which no photograph shows.

## Italy (plot 83)

Sizes in `src/places/italy/plan.ts`, cameras in `src/places/italy/survey.ts`, [evidence and the ranked list of gaps](../../research/atlas/italy.md).

- It stands at x -27.37, z -126.6. The plan, A45536 and A45525 agree. The two views from the river alone would put it 4.5 m further south. Do not move it back to suit them.
- Its stone is a pale, nearly neutral grey, measured in linear light on A45523S and A47919S. Do not warm the paint in `tones` (`src/places/italy/parts.ts`) to suit a warm sky. [What still gives it away](../../research/atlas/italy.md).
- Inferred on the front: the form of the leaves on the marble round the door. The relief on the bronze above it cannot be read and is left plain.
- Each capital has a lettered drum. ITA and SAC can be read in A47919S; the rest of the words, ITALIA and SACRA, is a guess.
- The best scans of the front are A47919S and A45523S, in `public/photos/full`. Brasini's drawings and the photographs of Lombardy may only be linked.
- The entrance hall is in `src/places/italy/hall.ts`, its light in `src/places/italy/hallLight.ts`. Sizes were solved from A47910 and the front's plan together. The doors swing open as you come up the steps, and the hall is drawn only then. Walking limits are `hallOpen` in `plan.ts`.
- The silver frieze is copied from A47910 by `tools/italyFrieze.py`. The upper square holds the walls that the plate shows, the lower part an endless sheet of loose foliage for all the others.
- The hall has its own light, traced from its windows. The sun map does not reach in. A tree crown or a piece of the front that enters the room shows up black.
- Inferred in the hall: the side with the door, the vases by Chini, the loose foliage over the vaults, the width of the arched windows and the colours of the leaded glass.
- Missing: the figures and garlands on the side panels, the four bronzes by Cataldi on the hall's columns, the commissioner's office (A47911), the octagonal hall and the rear porch.

## Porte d'Honneur from inside

- From inside (CNAM-II-10) the Grand Palais dome seems to float, with sky under it.

## Tourisme (plot 106)

Code in `src/places/outer/tourism.ts`, [measurements](../../research/atlas/tourism.md).

- The tower is 29.1 m high at x -33.9, z -162. Three photographs from three sides rule out the published 35 m, but a sharp print of the porch asks for it. Read [the conflict](../../research/atlas/tourism.md#open-how-tall-is-it) before you touch the height.
- The words on the board are those of the plate. The architect's drawing has other ones.
- The booking hall is open: walk in under the tower, between the counters. The walls you meet are in `outerHit` in `src/places/outer/plan.ts`.
- The hall and porch follow four sharp prints of 1925. Code in `src/places/outer/tourismHall.ts`. The west doors stay shut.
- Open: the two Martel reliefs in the hall, left blank until they are real carving, the row of curved iron seats before the entrance (CNAM-II-6), the lamp post in front of the coach stand, and the big tree right of the porch: its trunk stands near x -20, z -140.5 in the plate.

## Britain (plot 76)

Plaster in `src/places/britain/body.ts`, rooms in `src/places/britain/rooms.ts` and `src/places/britain/plan.ts`, the older arch, crest, lantern and flags in the other `src/british*.ts`. [Measurements](../../research/atlas/britain.md).

- Walk in through the street door, past the pottery columns and down the gallery between its bays. Walls and furniture you meet are in `britishHit`, floors in `britishHeight`.
- Every thin cloth and the small roof over the gallery (`britishRidge`) carry `userData.sheer`. The light bakes skip them, and the roof still casts its sun shadow. Without this the gallery bakes black. After any change there, run `node tools/bounce.mjs && python3 tools/bounce.py 160`.
- The curtains and the tent use the finish `cloth`, one picture of eight fabrics taken from A47908 by `tools/britain_cloth.py`.
- A47908 stands against the street wall inside the hall. If a wall moves there, its orb can no longer be reached.
- The cotton ceiling and the blinds are marked `sheer`, so the light bakes treat them as open. Without that the rooms go black.
- Draw a wall with several windows in bands and piers, not as one outline with holes: the triangulation left a wedge across the fourth window.
- The arms of Elizabeth I over the way to the gallery are a cast, up to 4.5 cm deep, from A47908 at 2000 pixels (`tools/britain_arms.py`). How far each layer stands out is inferred.
- Open: the hall of religious art at the end of the gallery (A47909), the wall fountain (A46321S), the bronze on the table.

## Alsace (plots 118 and 119)

Code in `src/places/outer/alsace.ts` and `src/places/outer/artAlsace.ts`. [Measurements](../../research/atlas/alsace.md).

- The two fronts are parallel and 10.05 m apart. Four plates and the plan agree, so do not move one alone.
- Both can be entered: through the gateway into the court, its stairs and the ground floor; under the hall by the passage, and up either front stair to the gallery. Floors and walls are in `src/places/outer/plan.ts`.
- The rooms, the porch and the passage have traced light of their own since December 2026. They were painted darker by hand before that, and for a while they were dark twice. Keep their paint plain.
- The young chestnut before the great window stands where the rays of two plates cross, 4.2 m before the front. Its crown is narrow, or it hides the house.
- Clipped shrubs are `src/places/outer/shrub.ts`: single leaves on a lumpy body, for any bed that needs an evergreen seen from close by. The loose leaves cover less than half of the face, so a closer layer lies behind them, sized to cover it nearly twice whatever `leaf` is. Without it a bare core showed from arm's length (Austria, Turkey, Spain).
- The front of the house is planted by `alsaceGarden`: Virginia creeper (`woodbineWall`), clipped blocks (`clippedBlock`), loose shrubs, geraniums, two edgings and a rim of long grass (`shaggyRim`), from four plates. [Log](../history/log/2026-12-22-alsace-planting.md).
- A48013 was made near 10:15 by the sun, not at noon: the shadow of the eaves ends 0.7 m down the creeper.
- Open: the market with its brass lamps and carpets, the show inside the hall. The two green columns before the hall still have square flakes for leaves up close.
- Open: the market with its brass lamps and carpets, and the rooms of the hall, which ministry notices 00159178 to 00159182 show.

## Bretagne (plot 128)

Ti Breiz, by Lucien Vaugeois. Code in `src/places/outer/bretagne.ts`, `src/places/outer/bretagneGarden.ts` and `src/places/outer/slates.ts`. [Measurements](../../research/atlas/bretagne.md).

- Four cameras were solved on the house. All its slopes meet as planes, so change a ridge or an eave in `bretagne.ts` only together with the slope functions at its head.
- The timber porch is measured through the cameras of A47993 and A45689S, both within a few centimetres. Do not lower its ties: the name shows under them.
- Walls, windows, steps, stones and dormer were measured on 29 December on CNAM-II-60, A45689S and A47993, each straightened to the plane of the wall. A thing seen from both sides gives its depth as well as its place. The ground falls 0.3 m towards the north-west corner on the plate; ours is level, so the porch steps are 0.126 high instead of 0.2.
- `slates()` lays single slates on any flat outline, also a concave one. Use it for the other slate roofs of the village.
- Granite is `rubble()` from `src/places/outer/masonry.ts`, set almost flush. Pots and climbers of the terrace are drawn leaf by leaf in `bretagneGarden.ts`, thin as in A45611S.
- The new trace of plan IX (`A124` in `src/places/albert/plan.ts`) puts the house about 4 m to the north-west of ours. Move house, terrace and cameras together when the village is built.
- The house is 15% larger than plan IX draws it. Chairs, doors and steps in the photographs agree on that.
- On 23 December the house, its terrace and its cameras moved 1.3 m to the north-west, onto the places solved with the bakery next door. The terrace belongs to that bakery.
- Open: rooms, which no photograph shows; the painting by Caribaux; the brick house beyond the terrace; the village post office at the north-west.

## Berry-Nivernais (plot 71)

A modern farm by Gauchery and Dreyer. Code in `src/places/outer/berry.ts` and `src/places/outer/berryCourt.ts`. [Measurements](../../research/atlas/berry.md).

- Three cameras were solved on the farmhouse, and plan VI of the report agrees to 20 cm. The roofs are planes that meet, so change them together at the head of `berry.ts`.
- The place comes from that plan, measured from Franche-Comté and Provence next door. It stood 12 m further east until 22 December, inside the plot of Franche-Comté. The whole row moved 10 m south with the north bank, and the farm's walls now cover those of plan VI.
- Both photographers stood on the avenue at about x 196, z -134. Keep that ground open (`outerClearing`).
- `rubble()`, `quoins()` and `footing()` make rough stones for corners and wall feet. `roughcast` is now thrown mortar with clots of three sizes, damp patches and earth at the foot. All pavilions that use it changed with it.
- Rope and dark rooms: visitors looked in from the door, so nobody enters.
- Open: the walls of the house across the court, which no photograph shows. The neighbour to the west, Le Clos-Normand, is on [the page of the Cours-la-Reine](cours-la-reine.md).

## Transformer tower and the lower quay (plot 136)

By Pierre Patout for the Compagnie générale d'électricité. Code in `src/places/outer/transformer.ts`, `src/places/albert/quay.ts`, `src/places/albert/quayParapet.ts` and `src/places/albert/carde.ts`. [Measurements](../../research/atlas/transformer.md).

- The tower and the house stand on the low quay that runs along the whole Cours Albert I<sup>er</sup>, see [the Cours Albert Ier](cours-albert.md). `src/places/albert/quay.ts` holds the tower, the house and the thirteen steps beside it. The quay lies 2.72 m below the Cours, from an air photograph; the steps alone had suggested 2.3 m.
- The young trees beside the tower have their own heights in `src/places/gates/albertTrees.ts`. Full-grown ones hide it.
- `gasLamp` is the street lamp of the Cours. Use it for the rest of the village.
- Open: what stood on the lower quay besides the houses, and the rest of the steps on the plan.

## The Soviet pavilion (plot 84)

By Konstantin Melnikov. Code in `src/places/outer/ussr.ts`, measures in `src/places/outer/ussrPlan.ts`, the sign in `src/places/outer/ussrSign.ts`. [Measurements](../../research/atlas/ussr.md).

- Two timber halls with a stair up, across and down between them, under five pairs of crossed boards. The plan is the same turned half round, so one half is modelled and turned.
- Two of its photographs were taken before the hall of plot 85 stood in front of it. The fair of May 1925 has that hall, so we keep it, and `near` cuts it out of those two views.
- The vertical air photograph sets its place. The slanted one is about 4 m off here and only serves for shapes.
- Open: the east end repeats the west end. The long outer walls, the rooms and the goods on the racks are inferred.

## The Spanish pavilion (plot 87)

By Pascual Bravo. Code in `src/places/outer/espagne.ts` and its neighbours, measures in `src/places/outer/espagnePlan.ts`. [Measurements](../../research/atlas/espagne.md).

- A white house round a patio, with a wing either side of the porch, terraces under beams and four towers. The printed plan is the wrong way round: the side door is to the west.
- `cityLamp` is the great cast iron lamp of the avenues, measured on the Rijksmuseum print. Use it wherever a photograph shows that kind.
- The young tree in its guard and the one on the axis of the porch are fixed by plates. The architect complained of the second.
- ESPAÑA and the architect's painted signature are in `src/kit/signs/espana.ts`, measured on the museum's large copy of A45542S.
- Open: the stone animals on the lawns, the upper storey, and the hedged garden behind. The porch columns seem to stand about 15 cm too far from the wall in A45542S.

## Bernheim-Jeune and the Maison des Artistes (plots 85 and 85b)

Two white houses side by side by the quay, G94 and G94 bis on plan VII. Code in `src/places/outer/bernheim.ts`, measures in `bernheimPlan.ts`.

- **Which is which.** The western house is Bernheim-Jeune, plot 85b. The report has the two names the other way round, but the ministry's 00159163 shows the sign of the art publishers on the house with the rounded niche, and that niche is on the western plan.
- **Bernheim-Jeune.** Front, sign, niche and steps after 00159163 and 00159568 (link only). The bronze in the niche is left out and its block stands empty.
- **Maison des Artistes.** No photograph from the ground is known. The footprint is from plan VII. Its heights, the dark upper floor, the white frame and the roof are from the air photographs A-144_0025 and D-117_0024. The frame is the head of the upper walls, not a pergola standing on the roof: in May the dark upper floor reaches right up to it. The roof lies lower inside, with a sharp ridge along the house, and two beams cross over it. The court behind has a gate at its far end, drawn double on the plan.
- **Inferred.** Sashes, mouldings, roof covering and railings of the Maison des Artistes, and the backs of both. All doors are shut.

## Rose garden of Luxembourg (plot 88)

Code in `src/places/outer/roseraie.ts`, measures in `roseraiePlan.ts`. [Measurements](../../research/atlas/roseraie.md).

- One porch, over the east way. Plate VII draws two others that were never built, so do not add them.
- Its place hangs together with the post office and Spain, on plate VII.
- The photographs may only be linked, so there is no comparison.
- Open: the lion on the name panel, for which a sharper print is needed.

## Commissariat général (plot 114)

Code in `src/places/outer/commissariat*.ts`, measures in `commissariatPlan.ts`. [Measurements](../../research/atlas/commissariat.md).

- Walls and garden come from plate VII, heights from two solved cameras. Everything agrees within 30 cm, so do not move one part alone.
- Its place comes from plate VII in the frame of [positions.md](positions.md).
- The survey of the city lays today's lawns over this spot. `officeCourtGLSL` in `src/ground/layout.ts` cuts them out down to the gravel of the fair.
- The photographs may only be linked, so there is no comparison.
- The day comes in by the clear roof light and the milky glass under it, and by the open door. Both rooms have their own probes.
- Open: the Martel brothers' tall group in the basin, Burkalter's fountain, the painting round the great door, the swallows on the glass ceiling.

## Post office (plot 89)

Code in `src/places/outer/postes*.ts`, measures in `postesPlan.ts`. [Measurements](../../research/atlas/postes.md).

- Three cameras solved together on plate VII. Do not move one height alone, they are shared between the photographs.
- The clock tower stands over the south-east door, not over the middle of the hall.
- The photographs may only be linked, so there is no comparison.
- Open: the picture in Gruber's windows, the sign on the shield and the words over the way to the writing room. A sharper print would settle all three.

## Telephone exchange (plot 82)

Code in `src/places/outer/central.ts`, measures in `centralPlan.ts`. [Measurements](../../research/atlas/central.md).

- Only the plan and the roofs are known: a low hip with deep eaves over the switch room and a flat roof 1.2 m lower to the east (IGN D-117_0024, October 1925). The walls are the plainest guess. Do not add detail without a photograph.
- Open: any photograph of it.

## The pavilion of the Serbs, Croats and Slovenes (plot 86)

By Stjepan Hribar. Code in `src/places/outer/yougoslavie.ts`, measures in `src/places/outer/yougoslaviePlan.ts`. [Measurements](../../research/atlas/yugoslavia.md).

- Built from the architect's own drawings of the door, the front and the sides, which carry sizes. Do not move it to suit a tree.
- Placed on 23 December from A47916S, which shows Spain's arches and window behind it. Plan VII had it 2 m too far to the north-east. A47915S and the vertical air photograph agree on the distance to the avenue.
- Built by "Map the fair's exact outline", which also built Greece, Denmark, Austria, Switzerland and Turkey.
- The painting over the door is cut to the figures, with no background of its own. `tools/yugoslavia.py` makes it.
- A47916S was taken in November through bare trees. Four crowns are set high so that the painting shows.
- The west side is in A45637, through the garden of Spain: five leaded pictures in wooden frames without a sill, about 0.2 m lower than drawn, two of them ajar. `tools/yugoslavia_glass.py` copies them. The east side has the same frames before dark rooms, which is inferred.
- In that plate the cornice looks 0.8 m lower than on the drawings, or the wall 2 m farther away. The front stands as A47916S has it.
- Open: the inside, which is on plan VII.

## The Home du Jour and its sunken garden (plots 78g and 80g)

By an unnamed architect for the Société pour toutes constructions d'art moderne et pratique. Code in `src/places/outer/homeDuJour.ts`, garden in `valley.ts`, measures of both in `src/world/sunkenGarden.ts`. [Why it looks so](../../notes/A45450.md).

- The garden still exists as the Jardin de la Nouvelle France. Today's ground levels (IGN, RGE Alti) put its lowest water 2.4 m below the street and agree with the banks of plan VII, so walk, stairs and three waters stand on measured levels.
- `valleyHeight()` is the ground there. The street mesh is cut open round it in `landscape.ts`, and grass and gravel follow. Whoever moves an outline moves all four.
- The camera of A45450 fits the house, the terrace, the gangway and two columns of the Grand Palais to 0.5 percent. For that the house stands 1 m east of plan VII, and the garden with it.
- The glass of the dome is copied from the plate by `tools/home_glass.py`.
- Inferred: the kinds of shrubs away from the plate, the back of the house and the rocks of the far bank.
- Open: the crypt G84 and the stairs at the south-east.
- The Alsatian oratory G80 stands above it on the west: `src/places/outer/oratoire.ts`, measures in `src/world/oratory.ts`. [Why it looks so](../../notes/A47139.md). The camera of A47139 was solved on 12 posts of plan VII. A scan larger than 593 pixels would give the painted boards.

## The Greek house (plot 80)

By C. Skyrianos. Code in `src/places/outer/grece.ts`, measures in `src/places/outer/grecePlan.ts`. [Measurements](../../research/atlas/greece.md). The climbers, the bed and the pots are in `src/places/outer/greceCreeper.ts`, on stems traced from A45553 in `greceTraced.ts` ([how](../history/log/2026-12-23-greek-climbers.md)). The garden on the south and west side is in `src/places/outer/greceSouth.ts`, from A47119S.

- Three photographs (A45553, A47119S, II-79) show all but the west side, which D-117_0024 shows from the air. The roof is of red pan tiles, as A45553 shows in colour, though it looks like slate in that plate. The creepers, the irises and the clematis are traced from A45553.
- Walls are drawn in one tone and stained as a whole at the end (`src/places/outer/greceStain.ts`): nearly plain above, ochre and blotched near the ground, bare cement on the curved wall and the pier across from it. Curtains fill the windows. The relief (`src/places/outer/greceRelief.ts`) is one carved surface traced from the plate laid flat, not limbs put together.
- The photographer of A45553 stood close to the corner of Denmark. Moving either house puts a wall in that view.
- The rose canes by the south door stand where A47119S shows them, traced in upright planes a hand before the wall. The plum yew, the thuja, the climber behind the fountain and the round leaves by the pool are placed from the same plate. The foot of the climber, hidden by the figure, is inferred, and so are the far sides of the evergreens.
- Open: the figure of the fountain by Caracos and the carving of its block. They need the method of the statues.

## The Danish pavilion (plot 79)

By Kay Fisker. Code in `src/places/outer/danemark.ts`, measures in `src/places/outer/danemarkPlan.ts`. [Measurements](../../research/atlas/denmark.md).

- Everything is counted in courses of 0.19 m: bricks on edge, then white stone. The house is the same after a half turn.
- The bricks use the shader of the Dutch pavilion turned a quarter, so a course is one quad.
- Open: the bronze warrior at the south-east corner, seen in A47119S, and the inside.

## The house of Swiss tourism (plot 81)

Code in `src/places/outer/suisse.ts`, measures in `src/places/outer/suissePlan.ts`. [Measurements](../../research/atlas/switzerland.md).

- A ministry photograph, which we may only link, fits plan V to about 5 cm. A45553 shows the east side in colour behind the Greek house.
- Plan V fits the air photograph well at the bridge but drifts to the west. Here it is tied to the two trees in the photograph, to the Greek house and to the vertical air photograph. Those three agree on a place 2 m east of the plan.
- Open: the pictures above the white beam, which cannot be read.
- The doors are shut and the windows look on dark, because no picture shows the rooms.

## The Turkish pavilion (plot 78b)

By Maurice Fildier. Code in `src/places/outer/turquie.ts` and `src/places/outer/turquieTiles.ts`, measures in `src/places/outer/turquiePlan.ts`. [Measurements](../../research/atlas/turkey.md).

- One postcard, which we may only link, shows the front to the garden. Its arches, tiles and flowers are traced from it. The other three fronts are inferred from the plan.
- The dome is cream. A45418 shows it in colour, with the mast and the flag. Do not make it grey as on the postcard.
- Shares its plan number with La Corne d'Or, which keeps `78`.
- The doors are shut, because no picture shows the hall or its tiled fountain.
- Open: a photograph of any other front.

## The Austrian pavilion (plot 63)

By Josef Hoffmann, with Oskar Strnad's organ tower and Peter Behrens's glass house. Code in `src/places/outer/autriche.ts` and its neighbours, measures in `src/places/outer/autrichePlan.ts`. [Measurements](../../research/atlas/austria.md).

- Every wall is one section, `section` in `src/places/outer/swell.ts`. Change it there and the whole building follows.
- The garden room is a cross with stepped corners. Plate II-69 puts it 0.9 m north of plan VI, solved on its corners and fillets, so leave it there.
- Three photographs with solved cameras agree with plan VI to a few centimetres. Do not move the pavilion.
- Its terrace and that of the Japanese restaurant stand on piles over the low quay. `underTerraces` in `src/world/model.ts` holds the ends of that stretch.
- The door AUSTRIA is open. Steps lead to the reception room (`autricheRoom.ts`) and on to the long hall (`autricheHall.ts`), both from photographs of the museum in Vienna. A ramp goes down to the two show halls and the room of papers (`autricheShow.ts`), and the covered way leads out. What stands in the cases is in `autricheGoods.ts` and `autricheWares.ts`. It is one form of its own, drawn only within 26 m.
- Anton Hanak's bronze, the Burning Man, is measured and cast but rests, with its block left out, until statues meet the new standard (`hanak` in `autrichePlan.ts`, [how it was made](../../research/sculpture.md)).
- The white ceilings of the long hall and the room of papers shine with the daylight that falls on them (`dayCloth` in `src/places/cours/index.ts`). There is no lamp in these rooms.
- The roof over the long hall and the white velum under it are marked `sheer`, so the baked light treats them as open sky. The flat roof has a hole there. Without either the hall goes black.
- Ten of the café's tables and the striped mast by the river come from D-117_0024, an air photograph of 9 October 1925. It shows about 36 table tops. Those that would stand in the bed, the porch or the glass wall of the ground photographs, or on the bare court of plate II-69, are left out, and the parasols stay as in May. The red of the mast is inferred, the plate shows only dark and pale bands.
- East of the terrace lies the low quay, six metres down, not a raised terrace. See [river and city](river-and-city.md).
- Open: the rooms by the river, from the organ tower and the tapestry room to the café, which the museum has photographed one by one; the small figures in the cases; the standing figure in a tub (plate 69 of the report shows her pose but no face or hands, so the place stays empty until a better picture turns up), the bronze and the reclining figure over the court; the name below the flutes.

## The Japanese restaurant (plot 62b)

Code in `src/places/outer/japonRestaurant.ts`, measures in `src/places/outer/japonPlan.ts`. Walls from plan V, roofs and parasols from A-144_0025. No view from the ground is known, so the rest follows the Japanese house.

## Plans from the official report

The report's plans show the walls of every pavilion. They are for measuring and are not published here. On plan VII, turned 180 degrees, one metre is 12.74 pixels and north leans 6.5 degrees. The two north pylons of the bridge tie it to the scene to about 1.5 m.

## The outer pavilions

Code in `src/places/outer`, positions in `src/places/outer/plan.ts` and the garden around L'Esprit Nouveau in `src/places/outer/espritGarden.ts`.

- L'Esprit Nouveau faces south, with the diorama hall to the west and the lettered wall to the east. Plumet's plan draws it the other way round, and the photographs and air view overrule it.
- Its position is good to about 1 m: the air view D-117.24 shows the east wall at x -159.7 and the north edge at z -215. Do not move it back east. The photographer of the lettered wall would then stand inside the Grand Palais.
- Colours of walls and rail panels follow Le Corbusier's own caption to the front view: burnt sienna, white, light grey, pale ochre, blue on the inside. The two big letters follow the copy in Bologna.
- Open to visitors on foot. Floor, furniture limits and the way in are `rooms`, `furniture` and `passages` in `src/places/outer/plan.ts`, checked by `tests/interiors.test.mjs`. The steps by the west door are inferred.
- No trunk stands before the front. The photographs show it bare from the oval hall to the south-east corner, where two trees flank the walk. Keep new planting out of that view.
- Photographs of the Fondation Le Corbusier are for study and links only.
- The diorama hall has straight sides and shallow curved ends, 10.9 by 18 m (`hall` in `src/places/outer/plan.ts`), after plate VII. It was an oval of 16.4 m before, which cut into the palace.
- Kahn's museum serves 2000 pixel scans of most plates. Copies are in the project files under `kahn-full`.
- The Porte d'Orsay stands about x 107, z 79.5, across the Quai d'Orsay (A45692S, A45693S, CNAM-II-49).
- The Halte-relais is plot 110, just south of it and turned about 45 degrees (plate CNAM-II-51). It stands on plate VII, origin (-158.83, -171). Chairs are in `src/kit/furniture/sites.ts`, plants in `src/places/outer/haltePlants.ts`, and the white octagon G.74 behind it in `src/places/outer/ronde.ts`. No tree stands at (-147.5, -145.1), though the plan rings one: three colour plates look through that spot.
- Its signs are drawn letter by letter in `src/kit/signs/relais.ts`. A surface that ends in the plane of a wall flickers there, so roof floors and side walls stop 2 to 5 cm short.
