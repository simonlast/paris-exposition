# The Cours Albert I<sup>er</sup>

The right bank from the avenue Victor-Emmanuel III to the Pont de l'Alma: the French village, the Horticulture hall and the colonial pavilions round their court. Its gate, fences and trees are on [the outline page](outline.md).

## Evidence

- Plans IX and XI of the [official report](https://cnum.cnam.fr/pgi/redir.php?ident=GDFOLXAE11&onglet=c) draw every wall, pew, grave, bed and stair at 1:400. They may be measured and linked, not published.
- Every outline is traced in [`src/places/albert/plan.ts`](../../src/places/albert/plan.ts), in metres of the plate, with `toSite` and `toPlate`. Build in the frame of the plate, whose axes run along the buildings.
- About 100 autochromes of the Musée Albert-Kahn show this bank. Ids ending in S are often one of two near-identical plates.

`python3 /mnt/project-files/outline/tools/albert_plan.py` holds `crop(plate, x0, z0, x1, z1, pixels per metre, file)`, which enlarges any part north up on a metre grid.

## Buildings, in the order a visitor notices them

| Plan | Building | Outside views, best first | Owner |
|---|---|---|---|
| A140 | Horticulture hall, 61 × 22 m. **Built** | A46205 (west end, a comparison). Inside A47150S, A47151S | Outline |
| A146 | French West and Equatorial Africa. **Built** | A45405 (west, a comparison), A45442S, A45443S, A45444S (east), A45695S, A45694S | Outline |
| A142 | Algeria, Tunisia and Morocco. **Built** | A48006S (porch), A45444S (Tunisia), A47100 and A47101S (doors), all comparisons. A45694S, A45695S, A48005S. Inside A47660 | Outline |
| A148 | Colonial Art, over the quay, and the flower court. **Built** | A46139S, A48001S, A46203S (comparisons), A46140S, A48002S, A46204S | Outline |
| A150 | Indochina. **Built** | A45449 (a comparison), A45446S, A45445S, A45447S, A48004S, A46202 | Outline |
| A120 E | Church, Jacques Droz | A47985, A47107, A45617, porch A47901SX to A47906S | French village |
| A120 F | Town hall, Hector Guimard | A47117S, A47996S, A45617, A47999 | French village |
| A120 E120 | Maison de Tous, Agache | A47987S, A47995, A45438, back A47106S | French village |
| A120 C, B | Pharmacy and bazaar | A45698S, A45651S, A45652XS | French village |
| A120 DD | Clog-maker's house. **Built** | A45700S (a comparison), A45701S | French village |
| A120 H | Bourgeois house and the fountain. **Built** | A45441, A45613S (comparisons), A45436X, A47989S, A45619S, A45620S | French village |
| A120 G | Weaver's house. **Built** | A45441, A45613S (comparisons), A45436X, A47989S, A48011 | French village |
| A120 I | Inn La Potée Lorraine. **Built** | A45619S, A47989S, A45441, A45613S (comparisons), A45440, A45620S, A47999 | French village |
| A120 J | Bakery Au Pain de France. **Built** | A47999, A45440, A48000 (comparisons), A45619S, A45610S | French village |
| A120 Q | Graveyard. **Built** | A45615S (a comparison), A45616S | French village |
| A120 A | Marble mason's house. **Built** | Notice 00159200, link only | French village |
| A120 L | Washrooms. **Built** | A47999, A45619S (comparisons) | French village |
| A132 | School, Paul Génuys. **Built** | A47054S (a comparison), A47053S | French village |
| A124 | Maison de Bretagne. **Built** | A45689S, A47993, A48000 (comparisons), A45610S | French village |
| A128 | Village restaurant over the low quay. **Built** | Air photographs A-144_0024 and A-144_0026, postcard of the barge Maréchal Joffre | Interface |
| A142bis | Souks on a deck over the low quay. **Built** | Air photograph A-144_0048 only | Interface thread |
| A150bis | Maison isotherme, on the low quay. **Built** | None known | Interface thread |

No photograph is known of the small stands: K, R and S 120, A130, A134 and the Cochu glasshouse. Keep those plain, with the outline of the plan.

## Built

- The church (E 120, `120a` in `src/world/places.json`): [measurements](../../research/atlas/eglise.md). Code in `src/places/albert/eglise*.ts`. The glass over the seats is plain and leaded, as A47107 shows it from outside. Ministry notice 00159279 shows figured windows made for the village church, but in the Pavilion of Stained Glass. Open: colours of the choir, the pictures and statues of the side chapels, the altar relief. Beyond the road before the porch the ground drops 1.28 m to the lower quay, and a camera set there sinks with it. The room's light covers nave, choir and both chapels. The shell stands open behind the chapels' arches and its inner panes are `milk`: solid ones left the nave without the day of ten windows. The rose window's tracery is wider than its opening, as sun through a ring round it drew lines on the walls.
- The town hall by Hector Guimard (`120f`): [measurements](../../research/atlas/mairie.md). Code in `src/places/albert/mairie*.ts`. Open: the two paintings by Ligeron and the frieze of vultures by Andrieux, colours inside, the ground floor.
- The Maison de Tous by Agache (`120e`): [measurements](../../research/atlas/tous.md). Code in `src/places/albert/tous*.ts`, glazed panels by `tools/tous.py`. Open: the monogram on its windows, the upper floor.
- The pharmacy (`120c`): [measurements](../../research/atlas/pharmacie.md). Code in `src/places/albert/pharmacie*.ts`. Open: the fan of street signs at the corner of the tall house, and its upper windows.
- The clog-maker's house (`120d`), with the orthopaedic shop in its slanting front: [measurements](../../research/atlas/sabotier.md). Code in `src/places/albert/sabotier*.ts`, prints by `tools/sabotier_prints.py`. Open: the carved sign by Lebeau at the corner. No picture of the shops inside is known, so their doors are shut.
- The bazaar of the Magasins réunis (`120b`): [measurements](../../research/atlas/bazar.md). Code in `src/places/albert/bazar*.ts`. Its only photograph is link only and black and white. Open: any colour, the panel over the door, the flowers round the name.
- The weaver's house (`120g`): [measurements](../../research/atlas/tisserand.md). Code in `src/places/albert/tisserand*.ts`. Open: any picture of the workshop, or a larger one of Gruber's glass in the dining room.
- The bourgeois house and the fountain (`120h`): [measurements](../../research/atlas/bourgeois.md). Code in `src/places/albert/bourgeois*.ts` and `fontaine.ts`. Its river side is in A45613S (a comparison) and A47989S. Open: the flower picture in the hall, any picture of the upper floor. `120` is the village as a whole and draws nothing.
- The inn La Potée Lorraine (`120i`): [measurements](../../research/atlas/auberge.md). Code in `src/places/albert/auberge*.ts`. The room behind the wide openings can be walked into, the rest is shut. Open: any picture of the rooms inside, the words on the menu cards.
- The bakery Au Pain de France (`120j`): [measurements](../../research/atlas/boulangerie.md). Code in `src/places/albert/boulangerie*.ts`. The hall between the pillars can be walked into. Its terrace on the river walk is `teaTerrace` in `src/places/outer/bretagneGarden.ts`. Ti Breiz stands against its west side, so move the two together. Open: the words on the price cards, any picture of the oven inside.
- The graveyard (`120q`): [measurements](../../research/atlas/cimetiere.md). Code in `src/places/albert/cimetiere*.ts`, the stone cloth by `tools/pall.mjs`. Open: the carved figures on the tombs, every inscription.
- The marble mason's house (`120a2`): [measurements](../../research/atlas/marbrier.md). Code in `src/places/albert/marbrier.ts`. Open: its door, the side to the river, any colour.
- The washrooms (`120l`): [measurements](../../research/atlas/sanitaire.md). Code in `src/places/albert/sanitaire.ts`. Open: the side to the avenue, any picture of the inside.
- The school (`132`): [measurements](../../research/atlas/ecole.md). Code in `src/places/albert/ecole*.ts`. Its two classrooms can be walked into. Open: the pictures on their walls, the upper storey, who its architect was.
- The fishmonger's kiosk (`120n`): [measurements](../../research/atlas/poissonnerie.md). Code in `src/places/albert/poissonnerie*.ts`. Open: the panel on the river side. No picture of the room is known, so the door is shut.
- The transformer tower (A136A, plate CNAM-II-42), the house A136 beside it and the lower quay behind the village: see [the outer pavilions](italy-and-outer.md#transformer-tower-and-the-lower-quay-plot-136).
- **Horticulture hall** (`src/places/albert/horticulture.ts`, numbers in `hallPlan.ts`). A46205 shows the west end from the south-west in the afternoon. Seen: that end, the roof's pitch and its roof lights. Inferred: the long sides, the east end (the same front without carving or painting), the ridge cap behind the gable.
- **Village restaurant** (`src/places/albert/restaurant.ts`, numbers in `restaurantPlan.ts`). Roofs, towers and outline come from A-144_0024, heights and the river side from the postcard. Inferred: the side towards the village, the stairs from the avenue, the colours. The two air photographs show every roof of the village, and are the best source for the rest of it.
- **French West Africa** (`src/places/albert/africa.ts`, numbers in `africaPlan.ts`). A45405 shows the west front from the road, A45442S to A45444S the east front over Tunisia's wall. Plate XI and A45405 agree on the building to 0.2 m. The beds of the terrace stood about 1.5 m further west than drawn. Rolls and sticks of the dome are placed by `tools/africaDome.ts` from marks on both plates (`africaDome.json`); change the marks there, not the numbers. No picture shows the rooms, so there are none: both doors are shut, though A45405 and A45444S have them open on the dark. The clay's colour is set beside Tunisia's white wall in A45444S and beside the gravel in A45405, which agree. The tower is open on the north side between hanging piers (A45405). Inferred: the leaves of the doors, the back of the north and south walls, and the hollows of the parapet where no plate looks.
- **North Africa** (`src/places/albert/maghreb.ts`, numbers in `maghrebPlan.ts`, tiles by `tools/maghreb.py`). Morocco's bronze door is real metal (`marocDoor.ts`), measured on A47101S laid flat; only its stains come from the plate. The arches over Tunisia's door look through to the sky (A47100): the tall wall behind them closes the terrace on the west, not at the back (A45444S). Its low walls towards the court are inferred. Seen: the whole river front, from the four comparisons. The hall of Algeria (`algeriaHall.ts`) stands as in A47660, whose camera was solved on its four piers; Cauvy's paintings, the rugs and the lantern are copied from it by `tools/algerie_hall.py`. Inferred: the other three walls, the roofs behind the parapets, the south wall of the hall and what hangs there. The passage of Tunisia and the porches of Algeria and West Africa have their own light in `src/baked/bounceGrid.json`, since the wide grid saw through their walls. Rails and cards at Tunisia's door come from A47100 (September), the palms and the full creeper from A45444S (June).
- **Low quay** (`src/places/albert/lowQuay.ts`, parapet in `quayParapet.ts`, lines and stairs in `quayPlan.ts`, the tower and the house beside it in `quay.ts`). The parapet, 66 cm high without posts, is that of plate CNAM-II-42. Plates IX and XI draw a parapet, a planted strip, its wall and a quay about 16 m wide with nine flights of stairs. The low quay lies 5.6 m below the avenue, 2.4 m over the river: a 1925 postcard of the barge Maréchal Joffre, moored here, shows it close to the water (link only, [first published here](https://dreamonnarrowboat.blogspot.com/2020/06/la-peniche-marechal-joffre-de-larmee.html)), and A-144_0048 agrees when barges and quay edge are read together. It stood 2.7 m down before. The strip is 1.28 m down, counted from the treads. The house beside the transformer tower keeps its thirteen steps and stands on a terrace of its own. Inferred: the parapet's form, the length of the flights from the strip, the two flights from that terrace, what grows on the strip apart from the hedge below Horticulture.
- **Moored boats** (`src/places/quays/boats/`, places in `plan.ts`, floors in `decks.ts`). From the east: Marshal Joffre's barge (A126 on plate IX), a landing stage, the Brémaud restaurant (A138), an exhibition barge without a name, a second landing stage. Seen: the bow and quay side of Joffre, in a [1925 postcard](https://dreamonnarrowboat.blogspot.com/2020/06/la-peniche-marechal-joffre-de-larmee.html) and press photographs of 1923, link only. From the plans and A-144_0048: hulls, rooms, roofs and gangways of the others. Inferred: their woodwork, colours and furniture. Move a rail or a table and its floor in `decks.ts` moves too.
- **Souks** (`src/places/albert/souks.ts`, numbers in `souksPlan.ts`). Seen in A-144_0048: flat pale roofs, white piers with dark stalls between them, the pale court. Read from the plan: counters, partition, windows to the river, three steps down from the avenue. Inferred: mouldings, glazing bars, the wooden boards, and the stone foot of the deck, which goes on like the river wall because neither the plan nor the air photograph shows what stood there.
- **Insulated house** (`src/places/albert/insulated.ts`). Outline, entrance bay, terrace and stairs from the plan. Two floors, flat roof and windows are inferred.
- **Indochina** (`src/places/albert/asie.ts`, numbers in `asiePlan.ts`, carvings by `tools/asie.py`, the dragons of the porch roof by `tools/dragons.py`). Seen: the east front with its porch, reliefs, roofs and vases, and part of both side wings. Inferred: the back and the rooms.
- **Colonial Art** (`src/places/albert/colonial.ts`, numbers in `colonialPlan.ts`, carvings by `tools/colonial.py`). Seen: the entrance block and what the poplars leave open of the wings. Its walls are nearly neutral (0xcfcabe, red over blue 1.21), whiter than Indochina. Its timber is nearly black, with grey rafter ends, and the lattice runs up to the eave. Inferred: the river side, the short ends and the sides of the belt.
- **Flower court** (`src/places/albert/court.ts`, `courtPlants.ts`, numbers in `courtPlan.ts`, glazes by `tools/court.py`). Seen: bed, basin, vase, two carp, nine elephants, jars, borders, benches, lamps and the north shoots. Inferred: the standing log, cut by the edge of two plates and perhaps something else, the far two carp, the piers along the walk's north side that hold nothing.

## Prints of the ministry

Records 00159187 to 00159212 and 00159267 to 00159271 on [pop.culture.gouv.fr](https://pop.culture.gouv.fr/notice/memoire/00159188) show the village in small copies: bazaar 188, pharmacy 189 and 190, clog-maker 191, bourgeois house 196 and 197, inn 198, graveyard 199 and 200, school 201 to 203. Link only: measure, do not publish.

## Large copies

`python3 /mnt/project-files/plates/museum.py "<title>" <id> …` fetches a plate at 2000 pixels from the museum's portal. Those of this bank are in `/mnt/project-files/plates/albert`. Not found there: A45694S, A45695S, A46141S.

## Settled where photographs disagree

- The oak bench with the oval label stands at x 11.5, z -10.6 on plate XI: A45405 and A45449 agree to 30 cm. Closer in, it hid the blue jar, whose spot is free in A48001S. The bench behind it on the lawn stands at x 15.2, z -6.1: on its ray in A45405 that is where the log hides it in A45449 and where A45446S no longer reaches.
- Earth beds under Tunisia's palms and the turf round the statue's block are heaped by `src/places/albert/earth.ts` (A45444S; the grass on them A47100).
- The foot of the great vase was drawn half as wide again as it is. A46203S gives 1.46 times the vase over the corner, A48001S 1.40, so 48 cm.
- The kerbs are open brickwork with a pink coping, and run into the sides of the jars' piers. No kerb passes in front of a pier (A45405, A45446S, A46139S).
- The jar by the road is blue in A48001S and green in A45446S. The scene takes the middle.

## What makes Indochina read right

- The roof is grey celadon. Rows and hanging end tiles have nearly the same tone, and the end tiles touch, so the eave reads as one scalloped line (A45446S, A45449).
- The porch panels show only masses in every plate. Birds and lotus modelled by hand were tried and dropped as invention. The casts taken from the plates stay, low, and the averaged plates give their colour (`colour` in `tools/asie.py`). That is what makes the winged lions, the crane over the dragon and the lions with their ball legible.
- The posts and beams of the porch are carved, not painted: `src/places/albert/asiePorch.ts`. All four posts carry one chain of emblems, so averaging them shows what no single plate does: flag, lobed knot, coin with five holes, scroll, tassels, pendant. The fronts are 47 cm wide; an earlier reading took the front and part of the side for the whole. The depth of the panels, 3 cm, is judged from the shadow under their upper edge.
- The strips over the wings (`asie-band`) show colour and no shadow in any plate. They stay flat, as glazed tile.
- Rolls of the roof tiles face up. Until 23 December 2026 they were wound the wrong way and read as grooves.
- The carved stone of the porch is grey, half as bright as the cream wall beside it. The doors are dark, orange-brown only where the low sun reaches them.
- The cream of the walls has to be a little darker than it looks in the plates, or the sun bleaches the key pattern and the reliefs away.

## Traps

- Village walls: every plate has them grey-white, and in the shade darker than the street and half as bright as a tablecloth. Paint them near 0.35 of white and neutral, not cream. Measured in A47999 and A48000 on 23 December 2026.
- Read ground positions only through a camera that also fits the foot of a wall (see the log of Indochina).
- Colonial Art, the flower bed and the poplars stand 0.5 to 0.75 m east of the place where plate XI draws them.
- The village lies west of the ground chart, which used to turn it into dark setts. `villageCourt` in `src/ground/layout.ts` makes it trodden sand.
- The row of trees through the court is on plan IX, but the trees were slim: `src/places/albert/egliseTrees.ts` draws those before the church on stems of their own.
- The other houses of the village are still one plain block, plot 120. Shorten it as each house is built.
- A47106S looks from the Maison de Tous to the church tower and settles both against each other. The church stands 1.2 m further from the river than plate IX draws it. Its cameras, casts and young chestnuts moved with it.
- A136 and A136A have each other's number on plate IX. The big one is the house of Carde, the small one the transformer.
- North is at the foot of plates IX and XI.
- The frames of both plates are tied to the river wall, its steps and the bridge on IGN's survey photographs, to about a metre. Plate XI turned by 2 degrees and moved 6 m when that was done, see [positions](positions.md). Cameras, trees and fences moved with their plate.
- The plates have a fold near x = -4 (IX) and x = -20 (XI). Walls bend there on paper only.
- The slanted air photograph A-144_0048 reaches as far west as the souks. `/mnt/project-files/outline/albert/air/camera_0048.py` holds its camera. In it, heights and the distance from the river trade against each other, so fix one from the plan before reading the other.
- Both plates stand about 6 m too far south and 3 m too far east by that camera. Everything here is built in the frame of its plate, so changing `frames` in `plan.ts` moves it all.
- The plan names the pavilions by their number in the report (A140), `src/world/places.json` by the number of an earlier map (123).
