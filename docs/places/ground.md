# Ground

Roads, kerbs, paving and lawns. Code in `src/ground/ground.ts` and `src/ground/ground/`. Layout in `src/ground/layout.ts`.

## Settled

- Dry roads were pale dust, about as bright as the walls beside them (A47154, A45534, A45486, A45494, A47967S). A45525, A47136S and A47957S were taken in the wet.
- Everything is dry, as if it had not rained for days (Simon, 22 December). No damp, puddles or shine on any paving, even where a plate was taken in the wet or after the hose. Simon again on 23 December, on the ground before Belgium: nothing wet "other than ie. fountains or the river, that's a rule". Look towards the sun at a low angle before you hand over, because that is where a road starts to shine.
- Both Lambert lawns have double kerbs at z 159 to 186, the eastern one from x 10.8 to 37.65. The Clichy court is paved over x 29 to 52, z 143 to 206.
- Ground is one even, dusty surface from the bridge to the pavilions north and south (aerial of 24 May 1925, A46151S, A45525, A46138S). Real edges are kerbs and lamp islands only. Do not add bands of setts, gutters or gravel margins without a photograph. Loose grit is right on the arcade path (A45594S) and under the Japanese house (A46323).
- Even in tone from afar does not mean smooth. From 5 cm to 3 m the gravel of A45557S varies by 7 to 10 % at every size. `uneven` in `src/ground/dust.ts` sets it: 1.5 along the long galleries and in the courts of `looseGravel` (`src/ground/layout.ts`), where the plates show single chips, .7 on other walks, .5 on roads. The floor of both long arcades is drawn slab by slab in `src/ground/porch.ts`. [How](../history/log/2026-12-23-gallery-ground.md). The gravel paths before both arcades have loose stones of their own, as real shapes ([how](../history/log/2026-12-23-path-gravel.md)). The gravel rises 4.5 cm to their kerbs and is kicked into short dark hollows ([how](../history/log/2026-12-23-gravel-banked-at-the-gallery.md)).
- Inside the main gate: grey granite with single pale stones (A46338S), one tramway to Italy's steps (A45523S) and two that bend round before the gate (A47920). Before the gate: smooth tar (A46137S). [How](../history/log/2026-12-23-gate-setts.md).
- The square is one floor of street stones from the main gate to the bridge, under dust that slowly thickens to the south, from about z -120. Before Italy the stones lie bare and even, a mid grey about half as bright as the sunlit wall (A45523S in June, A47919S in November). It has no edge between stones and gravel, on foot or from the air (A45523S, air photograph of 24 May 1925). Don't end the stones anywhere on it. [How](../history/log/2026-12-23-one-square-of-stones.md).
- The kerb south-west of the square passes behind the lamp's island before Britain, with a strip of road between them (A45534). The street before the Invalides is even asphalt: no clouds a few paces wide. [How](../history/log/2026-12-23-ground-after-walk-40.md).
- The square before Belgium and Britain is pale and speckled, as A45534 shows it dry in June. It is dark in A47136S because it had rained: don't darken it after that plate.
- The bridge's kerb is about 14 cm tall in A47154: don't lower it. Wear on that road is long and soft; short crisp patches look damp. The village street is grey with a little warmth (A47995), as light as gravel elsewhere in July (A45617) and never lighter than the cement beside it. [How](../history/log/2026-12-23-bridge-village-ground.md).
- No visible repeats from the air (Simon, 22 December). Look down from 60, 120 and 300 m before handing over. Mix two layers of unlike size and direction, and give marks a real cause: wheels, worn edges, patches.
- Dark, close wheel lines follow both kerbs of the avenue and curve round the basin (air photograph of 24 May 1925; A47957S). `wheelLines` in `src/ground/tiling.ts` draws them from the distance to the kerb.
- The square inside the main gate is worn granite, paler in patches (`settBed` in `src/ground/settStones.ts`). A45523S shows bare and worn stones three to one in tone, stone by stone at the edges. Copied at two to one, it read as camouflage to two blind judges (27 December), because A47919S is nearly even. Now a third of that, and the wear runs across the stones.
- From about ten metres on a dry road is even and pale, and long tyre lines are all one sees on it (A45522S, A45486). So the dust strays less there (`strew` in `src/ground/pebbles.ts`), and `tyreTracks` in `src/renderer/mineral.ts` draws the lines. Most other road plates were taken in the wet: don't copy their patches.
- Shade of the city's trees is painted into `public/city/ground.webp`. A tree dropped in `src/places/city/greenery.ts` must be dropped in `tools/treeShade.py` too.
- The city's ground ends along z = -196 - 0.1x, inside the palace gardens. `Palace lawns` in `src/places/city/city.ts` carries the turf and shaded earth on from there. Look at grass from both sides of that line.
- The Place de la Concorde follows the air photographs of 1925, not today's roads: `SQUARE` and `ISLANDS` in `tools/parisCity.py`. Its street comes in over the site to the kerb of the gate. At other joins with the city, `worn` in `src/places/city/city.ts` lets the footway fray into the gravel. A straight line between two grounds is always wrong ([log](../history/log/2026-12-22-place-de-la-concorde.md)).
- Street stones: `settBed` in `src/ground/settStones.ts`, one grid for shape, joints, tone and dust. They lie before the main gate (A45523S, A46338S), at the Porte d'Orsay (A45693S) and on the two lanes of the Cour des Métiers, whose stones are nearly square with wide dark joints (A45561S). Inside the gate whole stones differ, in short runs along a row, and the joints stay quiet: dark joints drew a net, even stones looked like concrete blocks. `patchy` is for the worn patches alone. Between those lanes and the steps the ground is smooth and pale ([log](../history/log/2026-12-22-street-stones.md)).
- The rue Fabert and the rue de Constantine have small dark blocks, hardly to be seen (A48046S). They belong to the outline owner.
- The chart ends at z 576, at the gates behind the theatre and the library. The lanes there are read from the air photograph of 24 May 1925.
- Call `dusty`, or any long function, once in a ground shader and choose what goes in beforehand. Every call is written out in full, and five of them made a frame on a Mac five times as slow, which no check in a container sees ([log](../history/log/2026-12-23-one-reading-of-dust.md)).
- Raked courts and the village street: `gravelled` in `src/renderer/pebbles.ts`, whose stones are drawn one by one. `looseGravel` in `src/ground/layout.ts` lists the courts.
- Roads and gravel walks: `dusty` in `src/ground/dust.ts`, two real scans that meet by the height of the stones. Change how much stone lies where, never lay a flat colour over the scans or paint marks on them ([why](../history/log/2026-12-22-real-dust-and-stones.md)). Plate 753 laid flat is the measure for a road close up.
- North of the river the walks are packed, scuffed sand (A46151S, A46147S, A45534), with a paved strip of about 4 m behind the kerb (A45525, A46138S). `footway` in `src/ground/layout.ts` holds the strip ([log](../history/log/2026-12-23-north-walks.md)).
- Lawns: `grassPlot` for ground and blades together, `turfed` for blades on an outline, `roughGrass` for uncut grass (A45691). Never shade grass by tile or swap whole plots with distance ([why](../history/log/2026-12-22-grass-stone-and-even-ground.md)). Paving in separate stones: `flagstone` and `moulding`.
- Lawn edges are worn and round at the corners. `grassPlot` and `lawn` do it themselves, so give them the true outline. Banks and rough grass keep their line ([log](../history/log/2026-12-23-north-walks.md)).
- Seen from above, roads are a shade darker than the walks beside them, about 0.92 of their tone (vertical air photograph of 24 May 1925). Behind the kerb of the southern avenue lies pale sand, not paving (A45506, A45578S).
- Lawns are among the darker, quieter things in a sunny plate: lightness about 48, green -5, yellow 10 over 12 plates. Their tone is `muted` in `src/plants/bedding.ts`, for turf, blades and city alike.
- Nothing on the ground may look damp. Dark, soft-edged patches beside pale dust read as wet, even when the finish is matt. Keep bare street stones nearly as pale as dusty ones (`src/ground/settStones.ts`).
- The city's ground (`src/places/city/city.ts`) reads 16 pictures, the most a Mac allows, and the ground of the fair 15. Put anything new into a free channel or a layer of an existing one.
- No painted green sheet under `turfed`: it stands above the short blades. `grassPlot` brings its own ground. The gain on the grass's sky light belongs after `aomap_fragment` in `bedding.ts` and `gardens.ts`; earlier it is overwritten ([log](../history/log/2026-12-22-lawns-in-shade.md)).
- The lawns before the Studium Louvre stand 1.5 m behind the kerb, with gravel between (A45551). The road there is even and dusty. The crisp dark patches in A45486 are damp from the hose: leave them out.
- The road round the Sèvres garden follows `circus` in `src/ground/layout.ts`, traced from the air photograph and confirmed by A46334S ([log](../history/log/2026-12-22-circus-kerb.md)).
- Walks beside the avenue south of the river are fine gravel, as pale and grey as the road (A45504S): `gravelled` in `src/renderer/pebbles.ts` with smaller stones. In brown a judge preferred the plain sheet.
- The drive east of the house of Provence is fine trodden sand, about 0.45 of the paint of other gravel, with dark earth along the grass (A45671S): `drive_` in `src/renderer/mineral.ts`. Carts packed it, so no single stones lie on it. With `gravelled` two of four judges called it woven.
- Kerbstones are square, 0.9 to 2.1 m long, grey and darker than the road, with joints that show as dark ticks and sand at the foot (A45551). `treeLight` shades them with the gravel; a ground material left out of it glows under trees. The Lambert edging stands 21 cm above the walk: `kerbSection` in `src/places/lambert/lambert.ts` ([log](../history/log/2026-12-22-square-kerbs.md)).
- The paving before Place Clichy lies 18 cm below the avenue. Take the foot of anything there from `clichyFloor(x, z)` in `src/ground/clichyFloor.ts` ([log](../history/log/2026-12-23-clichy-court-lower.md)).
- Street kerbs beside the Lambert gardens are at x 9.26 and -9.96 (A47096S, A46194S). Elsewhere on the avenue they are at 8.9 and -10.7, and south of the basin at 9.2 and -10.9 (A45582).
- Inside the site this owner sets road edges, kerbs, paving and tone. The same shader and pictures draw the streets outside, from `tools/parisCity.py`. The river owner places what stands on them.

## Kerbs measured from photographs, not built yet

- Island tip (0, 483.7). Front kerb from (11.5, 484.6) to (-9.4, 482.7).
- Outer kerbs (9.3, 471.5) and (-9.3, 471.0).
- Basin kerb centred on (0.30, 288.57), radius 7.15, with half-round steps of radius 1.95 on the diagonals.
- Studium Louvre kerb at x -21, z 221 to 234.

## Open

- From the air view: three dark lawns with cut corners and oval beds on each side, x 13 to 38 and -13 to -40, z 122 to 218. Hedge strips on the south avenue at x 11 and -13. A tram loop near (-5, 90). A clean oval with a pale kerb round the Sèvres garden.
- The north square's road reaches 0.73 of the brightness of the wall beside it, against 1.01 in A45534. The tone curve limits it.
- Baked shop reflections still show the old pavement.
