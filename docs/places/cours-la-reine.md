# Cours-la-Reine

Poland, Sweden, Monaco, the Netherlands, Provence, Franche-Comté, Japan, Czechoslovakia, Belgium, the Concorde gate, and north of the avenue Limoges, Ringuet, Le Clos-Normand, the Alpes-Maritimes and the Pavillon de l’Élégance. Code in `src/cours/`, cameras in `src/coursSurvey.ts`, [evidence](../../research/atlas/cours-la-reine.md).

## Settled

- Everything stands on plate VI of the 1931 report, to about a metre ([positions](positions.md)). Trunks are single circles there; if one stands in front of a camera, doubt the size of the building the camera was fitted to first.
- `size` in `src/cours/plan.ts` turns the units of the Swedish and Polish models into metres: 0.84 and 0.945. The Swedish front is 9 m wide and stands 25.7 m from the Polish columns.
- Sweden is 19.7 m long under its roof, with a round bite in each long side and a dark ribbed roof. Both long walls run on flush behind the bites, each with two tall windows under round ones: A-144_0025 and D-117_0024 agree on the eaves, A73813X shows the river wall. The step towards the river that we had was a mistake. Monaco's roof is three sawtooth skylights inside a raised white rim, with the zinc of the eave outside it.
- Monaco's hall is 7.5 m deep and stands 13.8 m wide, with a flat eave cut askew, 1.1 m out at the river and flush at the avenue, and a low wing 2.2 m deep behind (A46149, A45403 and the air photographs agree). `src/cours/monacoPlan.ts` holds the measures. The 12.2 m plot depth only sets where its front stands. Its hall is lit by its side windows and its glass roof, and by nothing else; what stands in it is what the three doorways of A45403 show.
- The Dutch pavilion (plot 67, J.F. Staal) stands with its rear screen wall at the Concorde end of its plot. `src/cours/netherlandsPlan.ts` holds the measures, solved from five photographs and Staal’s plan and elevations to about 10 cm. [How](../../log/2026-12-22-dutch-pavilion.md).
- Beside the Dutch pavilion the chestnuts stand 9.7 m from its middle on both sides (A45414S, A45546), so the river row steps in there.
- The Provence house (plot 69) runs along the avenue in one line: court, passage with six steps, gallery of salons, house with its tower, porch and well. `src/cours/provencePlan.ts` holds the measures, solved from seven photographs. [How](../../log/2026-12-22-provence-pavilion.md). Its chestnuts are `provence.trees`. The gallery floor falls 48 cm towards the avenue (A45649S).
- The house of Franche-Comté (plot 70, Boutterin and Landes) stands 10 m west of the Provence court, under one great shingled roof. `src/cours/franchePlan.ts` holds the measures, from one photograph, plan VI and the air view. [Measurements](../../research/atlas/franche-comte.md), [how](../../log/2026-12-22-franche-comte.md). Berry stands 8 m further west by the same plan.
- The chestnuts in front of Monaco stand where two photographs cross. They are named in `src/coursTrees.ts`, so don't scatter them again.
- The ring of piers at the Concorde gate is centred on (338, -147.1), with a radius of 15.4 m. Plan VI and the slanted air photograph A-144_0025 agree on it within 0.4 m. `gateRing` and `gateEntrance` keep the sizes first fitted, and `gateGrowth` enlarges both. The photo cameras grew with it about the middle, so their eyes now stand 2.1 and 2.3 m above the ground of the ring: the square probably lay a little higher.
- `src/cours/roof.ts` makes zinc roofs with sheets, rolls, gutters and copings. Use it elsewhere too.
- `src/cours/glazing.ts` draws hand-set glass, in leads or in casements. Use it elsewhere too.
- The front frieze of Belgium is the older set of nine robed figures ([how](../../log/2026-12-23-cours-photographed.md)). A cut in five pieces from A48040S and A48041S, which show it square on with more bare bodies, lost to it when judged. Its [method](../../tools/belgium/README.md) and files are kept. The side openings hold figures made from plate 85.
- The Polish hall has its own glass dome inside the tower, on a white faceted frieze: plate 154 of La Construction moderne, 28 June 1925 ([log](../../log/2026-12-23-polish-dome.md)). The ceiling of the hall is 4.86 above its floor in units of the model, solved on three photographs together ([log](../../log/2026-12-23-polish-hall-height.md)).
- The Polish court follows the section's own plan (`polishWalk` in `src/cours/plan.ts`), with A45681S and A45678S fitted to it within a few centimetres: walks 1.8 m wide on both sides and across the gate end, posts 2.35 m apart, Kuna's block in the middle, gravel 23 cm above the street. Panels: [paintings](../../research/paintings.md).
- The eight pillars of the Polish hall are bog oak raised from the Vistula, by the section's own catalogue. They stand 3.65 m from the middle, from both photographs, within 0.16 m. The panelling under the paintings is 1.18 m high. They are straight octagons with twelve sunk pyramids up each face (A73293, A45684S, A45685S). The benches are by Karol Stryjeński, 2.4 m long, with an arch behind every post.
- The hall floor is parquet by Rudolf frères. Its pattern was recovered by straightening A73293 and A45684S, which agree when one is mirrored. A grey runner covered the middle in July 1925 (A45684S, A45685S); plate 154 of La Construction moderne, printed in June, shows none that can be made out. We keep the runner.
- The double doors to the court stand open into the hall. One leaf 90 cm wide at 97 degrees fits both photographs, so the opening was about 1.9 m wide.
- A pale oak table stands under the March painting (A73293) and another across from it (A45684S). Only one end shows, so their length and depth are inferred.
- Belgium was cast plaster plates on a timber frame, not stone. See [pale walls](../pale-walls.md). Its upper crown was solved from plate 85 and A47136S together; the plate alone puts it a metre too low.
- No photograph shows a door leaf in the Belgian openings, only darkness.
- The stand for visits of Paris, with T C R P up its mast, stands south of Belgium (`src/cours/visitStand.ts`, [how](../../log/2026-12-23-visits-of-paris-stand.md)). It follows Belgium's frame.
- The Place de la Concorde is `src/backdrop/concordeSquare.ts`. Its lamps, balustrades and columns are placed from A-144_0005, its pavilions and towns from Blancard's photographs of about 1890. It is made to be seen from the gate, not walked round ([how](../../log/2026-12-22-concorde-square.md)).
- Belgium's size is settled: 15.5 m across the wings, the tower 12.3 m wide with its front 29.3 m behind the portal, right against the block before it. A47136S, plates 85 and 86 of La Construction moderne, A-144_0025 and plan VII were solved together ([log](../../log/2026-12-23-belgium-true-size.md)). It is drawn in the units of A47136S and set to metres by `inMetres` in `belgium.ts`. Do not size it from one photograph again.
- The end of the Japanese house towards the Concorde comes from plate XCIII of the report's garden volume (measure and link only), taken from about (54.8, -99.3), 1.45 m up, looking 276.9 degrees. Its veranda turns the corner of the long side.
- The garden wing of the Japanese house was sized on 23 December with house and wing solved together in A45712S. It is drawn in the older, smaller units and enlarged by `japan.size` (1.07). Its veranda turns the corner along the court, and the room at its east end is open to both sides. Don't put a wall there: A47063S looks straight through ([log](../../log/2026-12-23-japanese-house-size.md)).
- The Japanese fence, chairs and the pole in its corner follow A46150S: planks 13 to 25 cm wide, five rails, posts 1.45 m apart on the entrance side and 1.57 m along the avenue.
- The roofs of the Japanese house are solved on A46150S and plate LXXXII together, the porch on A46150S, and the garden fence with its gate on A45712S (`paling` in `src/cours/plan.ts`). [How](../../log/2026-12-23-japanese-roofs.md).
- The roofs, walls and gate of the Provence court are measured on A46192S, A46145S and A46128S together. [How](../../log/2026-12-23-provence-court.md).
- The Japanese house stands within half a metre of plan VII (fence, gate, walls), so it need not move 10 m north, as an earlier note said. Open: in A46150S the Belgian tower shows 40 pixels of 960 too far left. A fit with the tower as a mark wants a lens of 31 to 33 degrees instead of 28.6, and the house 1.7 m behind its fence instead of 5 m. That contradicts the plan, so it needs a third view before anything moves.
- The low hall behind the tower is on plan VII and in A46130S and A73770X, solved together. The plan draws it 12 m wide; both photographs give 9 m. Code in `src/belgianGarden.ts`. The kneeling statue and the carving on the well are left out. Its planting follows both and plate XCI of the garden report ([how](../../log/2026-12-23-belgium-well-garden.md)), which also shows the carving well enough to try.
- The five pavilions north of the avenue (plots 72, 73, 74, 101, 103) replaced invented halls on 22 December. Their measures are in `limogesPlan.ts`, `alpesPlan.ts`, `elegancePlan.ts` and `northPlan.ts`. [How, and what is inferred](../../log/2026-12-22-five-invented-halls.md).
- Élégance: the west side follows the ministry's photograph 00159555. Its camera was solved from the round kiosk in front and plan VII. The kiosk hides the southern half, which repeats the northern as the plan does. The east side and the back are inferred.
- Limoges: A45563S and A47895S were solved together and agree within 5 cm. The Alpes-Maritimes: A45538 and A45539 were solved together from their sixteen pillars, the kerb and the fountain, and A46198 on plan VI.
- The tiled kiosk north of Limoges is R 42b on plan VI. A45563S puts it 7.8 m east and 4 m south of the plan, between the trunks at (93.2, -143.1) and (100.3, -143.8).

## Traps

- Staal’s plan shows a free-standing entrance wall with a mast west of the Dutch pools. A45411S looks across that spot and shows nothing, so it is left out. The red mast in that plate belongs to the Polish gate.
- A46196 and A46197 show the Dutch rooms in the galleries by Wijdeveld, not this pavilion.
- Provence, Franche-Comté and Berry stand on plan VI within half a metre. Our Provence is 2.8 m longer than the plan draws it, mostly in the gallery (25.7 m against 24.2), so its court lies 1 m too far west and its house 2 m too far east. See [positions](positions.md).
- Signs hang in `src/signs/places.ts`, not in the pavilion's own file. See [signs and lettering](../../crafts/lettering.md).
- Flags of Belgium, Poland, Spain and the Soviet Union are hung outside the worker-built shapes, by `within` in `src/cours/index.ts` and in `src/flags/stray.ts`. See [flags](../../crafts/flags.md).
- Each pavilion has its own frame. Changing the frame moves its photo cameras.
- No two surfaces of the Polish lantern may share a plane: the glass lets both show and they flicker.
- A wall with the sun behind it needs a lining. Bevelled edges on its shaded side otherwise catch the sun in bright hairlines, because the street's shadow falls from the outer face itself. A second thin wall inside cures it (`westSide` in `elegance.ts`).

## Open

The order to take these in is in [the record](../../critique/views/cours-la-reine.md).

- Élégance: the winged figures on the patterned walls are missing. Only a 340 px picture of them is known (00159571).
- Le Clos-Normand: no photograph from the ground has been found, so the walls are plain, the doors are shut and there is no name on them. Its high roof is measured from A-144_0025 and D-117_0024 together (`src/cours/closRoof.ts`): eave at 3.75 m, ridge at 10.9 m, dormers with flat tops. The covering is inferred. Ringuet is the cream café behind Sweden in A45691; A73813X, taken during the demolition through bare trees, shows both windows of the south front, the oval over the veranda and the name E. RINGUET ET Cie on the south and east parapets. The west and north fronts are inferred. Two chestnuts before it stand where the lines of sight of A45691 and A73813X cross, up to 1.7 m from their circles on the plan.
- Sweden's basin has no hole in the ground. The water is a window: `sunk` in `src/cours/pool.ts` finds the stained walls along the line of sight. It is 13 cm since 23 December 2026, between what the plates show: A45677 and A45691 show a thin rim, A45526 one of about 15 cm. How the water mirrors: [pools](../water.md).
- Sweden's green triton rests until it passes from every side, and its block is gone with it: a bare block read as a mistake. It stood where A45526, A45691 and A46147S cross, at (7.75, 1.83) in the pavilion's frame, turned -10 degrees: 0.6 by 0.44 units and 0.92 high, stone 0xd3c9b6. Bring both back together.
- A stall with a green name board stood behind Limoges in A47895S, by the north wall of Austria. One view does not place it, so it is left out.
- Air photographs of October 1925: `tools/airCast.mjs` draws our pavilions as D-117_0024 or D-117_0035 sees them, without trees, in 15 seconds. Use it before you change a roof, a size or an unseen side.
- Alpes-Maritimes, Limoges: every inside is shut. No photograph shows one.
- Polish court: only five of its panels are known, from A45681S and A45678S. The other bays stay plain and dark.
- Monaco's fountain needs its crouching figure, about half a metre high (A46149). Its west side mirrors the east, and its river side is inferred.
- Sweden's iron cauldrons by the avenue door are empty, as in A46148S, and stand on the middle step. The heads at the ends of their handles are left smooth: no plate shows what they are. The bench there is placed along its line in A46147S, its distance is inferred.
- The Swedish door is shut (A45526). A45691 shows it open on a hall that cannot be seen.
- Sweden's river side has a pale landing one step above the lawn, with a lamp in the hollow and iron hoops at its foot, measured from the left edge of A45691. How far the landing reaches is inferred (`riverLanding`). The same edge shows the right half of an iron seat with a stepped openwork back before the hall. Its other half, its depth and its legs cannot be seen, so it is left out.
- The ceiling of the Swedish porch is blue like its wall (A45691).
- A second mast is missing beside the Swedish pool (A45526).
- The Dutch hall: which of Roland Holst’s windows hung where, and the floor pattern are inferred. Tapestry and carpets are plain, and Raedecker's head and the bronze St Anne are left out, until a picture shows them clearly. The drawings A to D and I, J are not used yet. The figures and the arms outside follow blurred plates and need the statue method.
- Provence, inferred: the north side, and the walls beside the fireplace. No plate shows them. Four of the five salons stand empty; A45649S shows the table in the last.
- Provence, missing: the faun and nymph by Sartorio at the west end of the court (A46145S). Its place is left open among the evergreens. It needs the statue method.
- The library of Reims behind the well (`src/cours/reims.ts`) is right to about 5% in size. Its sides and back are inferred. The yellow board of the Lyon fair and all lettering are in `src/signs/reims.ts`. The bronze goat on its plinth (A45402) is missing.
- A45671S and A45672S show a gravel drive east of the Provence house. The city's ground picture has a lawn there.
- Franche-Comté, inferred: the timbers of both long fronts, the doors of the hall and the screens of the terrace. No picture shows the inside, so the doors are shut and the terrace has no tables. A photograph of the front would settle them.
- How the side leaves of the Polish garden gate branch is inferred. A45411S shows only the stem, ears, scrolls and squares.
- The painted panels in the Polish hall, by Zofia Stryjeńska (A73293, A45684S).
- Polish hall: GARVEST-1925 shows carved black doors at the court end, too oblique to copy, and a floor by the garden door 20 cm lower than ours.
- Belgium has its true size in metres (`inMetres` in `belgium.ts`). Three air photographs from three sides agree with it to about a metre, and show its north side. The visits stand has its true place and size too; its mast top falls on the mast of A-144_0025.
- The second stand on plan VII, 2 m east of the visits stand, has no photograph and is left out.
- Belgium: the statue that stood at the entrance, and the carving in the small openings below the frieze, which A48040S and A48041S show about 100 pixels wide.
- Kuna’s marble in the Polish court is cast from A45678S since 22 December 2026; her back is inferred ([log](../../log/2026-12-22-kuna-rytm.md)). The triton by the Swedish basin is cast from three plates since 22 December 2026; his back is inferred ([log](../../log/2026-12-22-sweden-triton.md)). The figures over the Swedish door are stand-ins.
