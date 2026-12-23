# River, city, sky and the view from above

Notes: [backdrop](../../research/reviews/backdrop.md) and [sky](../../research/reviews/sky.md).

## How it is made

- `tools/parisCity.py` bakes the city in `public/city/` from IGN's open survey of today, checked against the 1925 air photographs. To clear trees or streets from a plot, add its box to `keep` and `SITE` in that script. To hide a surveyed building that has its own model, add a box to `OWN`.
- Plain pavilions get a roof from the table in `src/backdrop/plainRoofs.ts`. Delete the line when the pavilion gets its own model. The shapes were read by eye.
- `tools/skyPlate.py` packs two sky scans, one for the walk and one for overcast photographs. Tell the release thread if the average sky light changes, so that it can retrace the bounce.
- Air scatters blue more than red: `blueing` in `src/renderer/air.ts` lets far things turn blue before they turn pale, as measured in A45492 and A47957S. The amount of haze already matches the plates. Don't add haze to gain depth, it only lifts the shade.
- The gilded groups of the bridge are dull khaki (`tarnished` in `src/gilding.ts`), as in every colour plate of 1925. Today's bright gold is a later gilding.
- The Eiffel Tower is in `src/backdrop/eiffel.ts`, from Eiffel's own plates of 1900. [Notes](../../research/reviews/eiffel.md).
- Beyond the fair's outline (`src/fair.ts`) haze thickens with height and distance until the far rim is only haze. It starts at 35 m and is complete at 380 m. Its strength is `fade` in `src/renderer/surroundings.ts`. Nothing changes at street level.
- Visitors walk on the low quays, their four stairs and the Poiret barges. `src/quayWalk.json` holds where one can stand and how high, read off the finished scene. After moving anything on the quays run `node tools/bounce.mjs && python3 tools/quayWalk.py`, about three minutes. `standHeight` in `src/model.ts` is the floor under a visitor; photographs still count from `groundHeight`. The passages below the ends of the bridge are a second floor under the deck: see `low` in `src/model.ts`.
- The sun's glare has no memory: `watch` in `src/renderer/contact.ts` reads every pixel of the disc each frame, and the glare is as strong as the part in sight. Never delay it, a slow fade looks false (Simon, 08:35 UTC on 22 December). Only the exposure takes time.
- The Grand Palais is built on IGN's laser survey of the standing building ([table](../../research/bridge-survey/grand-palais.md)), with details from A73794X, A46137S, A47920 and A-144_0025. Its walls stand 1.6 m higher than surveyed, because our avenue is level with the bridge.
- One level surface per place on a roof. The mouldings of the Grand Palais are swept round the whole outline and cut on the mitre at each corner (`sweep` in `src/backdrop/palaisWalls.ts`), and `tests/onePlane.test.mjs` finds level surfaces less than 12 cm apart.
- Poiret's carousel, its deck and the coaster's station are in `src/river/carrousel.ts`, measured from the report's plan V, the photograph from the air and A45420S. The painted band is drawn by `tools/carrouselPaint.py`, whose table of places must match `spots` there. Behind it stands the gabled hall of the park (60), `src/outer/parkHall.ts`, sizes through the camera of A-144_0048. The gate with twin towers and the bridge from the street is `src/gates/maubourg.ts`. The two long sheds along the cutting in that photograph are the platforms of the railway, not the fair. The white front past the Pont des Invalides, its deck, stairs and roller coaster are `src/outer/parkFront.ts`, `parkDeck.ts` and `coaster.ts`, with all sizes in `parkPlan.ts`. Its bays stand exactly 7.31 m apart, and the cameras of A48037S and A73796X were solved on them. `src/outer/park.ts` sets the copies.
- A visitor climbs onto the carousel's deck. `decks` in `tools/quayWalk.py` names raised floors that hide the quay below, and shuts their open edges.
- A45420S has a camera that fits far and near things together. Do not solve it from the barges alone. The Albert Lévy house (`src/quayHall.ts`) was solved together with it, A73764X and the photograph from the air. Its numbers are in its own frame, parallel to the quay.
- The blue barge follows June 1925 (A45420S): deck 2.6 m above the water, painted wall from the water to 1.95 m, flower boxes outside and half a metre below the deck. October (A47155S) shows planks under the flowers. Its mooring follows April (Rol 751); in June it lay 1.2 m further out.
- The flowered barge, Délices, is `src/flowerBoat.ts`, in metres from its own frame. A73765X (`mayQuay` in `src/survey.ts`), A73764X and the photograph from the air agree on it: 1.8 m from post to post, 38.5 m long, turned 1.5° from the bank. Its stern carries the green hut, `hut` in `src/river/carrousel.ts`. The white barge, Amours, is in `src/quayBoat.ts` and is fixed by its two end windows in A73764X. The deck light is one map, `tools/boatDecks.mjs`, and the light on the side of Amours another, `tools/amours.mjs`. Bake both after moving anything on them.
- By October 1925 the Albert Lévy house carried the sign of the Samaritaine, over dark walls and three awnings (a [press photograph](https://www.1stdibs.com/art/photography/black-white-photography/press-photo-paris-decorative-art-exhibition-1925-barge-on-the-seine-b-and-w-photography/id-a_16778072/), link only). The scene keeps the summer state with "Éditions Albert Lévy", as in A45420S. That photograph also confirms the river side of the blue barge: two windows, a triple one, two windows. The white grille round its stern is `src/sternGallery.ts`. The white barge stands with all ten windows open on the river side and without flowers there, as in the same photograph.
- La Tamise, its houseboat and La Corne d'Or are in `src/river/`. They stand as in June, measured from A45418 and A73765X together. Their painted cloth is one sheet from `tools/riverPaint.py`, whose table of places must match `src/river/sheet.ts`.
- The red flag above La Corne d'Or's roof in A73765X is the Soviet one behind it. The restaurant has only its two cloth strips on the quay. See [flags](../../crafts/flags.md).
- The right bank from the Pont des Invalides to x -50 is `westPlatform` in `src/landscape.ts`: a low quay with its edge at z + 0.1x = -53.7 and the street wall 24 m behind. The wall stands where the surveyed stair by the bridge fixes it. The air photograph puts both 2 to 5 m farther north, about its own error there. Both restaurants moved 3.5 m north with it. Its floor behind the edge stones is earth (A45687).
- East of the Austrian terrace, x 108 to 406, a ledge 5.7 m below the street carries the tram (Rol 100133, view 750). `farBank` in `src/model.ts` holds its edges, `src/river/tramway.ts` builds it. Counted from the line of the river edge at the bridge, plan VI has the ledge's edge at 12 to 13 m, the rails at 14 to 18 m, a row of trees on the ledge at 20.5 m and the parapet of the street at 22.5 m. Don't take the rails for the street's edge.
- Both passages under the bridge take their courses, slabs and deep light from `src/renderer/vault.ts`.
- A bluish colour given to `quayBox` asks `src/backdrop/quayStone.ts` for the pale, finely jointed stone of A45418. Any other colour gives the coarse old masonry.
- The Invalides dome takes its proportions from A45486 and A45492. The shell is 14.7 m high on a 9.3 m attic and the cross ends at 98 m. Published heights of 101 to 107 m differ; two older cameras also found the former 107 m too high.
- The first row of houses round the esplanade and the place at the Pont des Invalides has real depth (`src/backdrop/streetFront.ts`, [note](../../log/2026-12-22-house-fronts.md)). `src/backdrop/streetRow.ts` lists the fronts of the rue de Constantine as two plates from the air show them. The same table has the place at the Pont des Invalides from A-144_0024 ([note](../../log/2026-12-22-invalides-place-fronts.md)). Read another with `tools/streetFronts.py` and add it there; it replaces the common pattern by itself. A street joins with a line in `streets`.
- The north front of the Invalides is `src/backdrop/invalidesFront.ts`, its court, moat and guns `invalidesCourt.ts`, the lodges and iron gate `invalidesGate.ts`. Each opening follows Pérau's plate 13 of 1756, the great gate his plate 3, whose carving `tools/invalidesRelief.py` traces. Levels, lengths and walls come from IGN's laser survey, carried over with `settle`. [How it was measured](../../research/bridge-survey/hotel-invalides.md).
- The bank under the fair stops at z 601.5 on the axis, short of the moat, which is dug 1.85 m below the street. South of that line the streets of `tools/parisCity.py` are the only ground, so a hole there is open to the bottom.
- Ground floors of town houses (shops, street doors, flats) are drawn in the shader of `src/backdrop/houses.ts`. Which house gets what is inferred.
- The southern quay stairs, garden and lower trees are in `src/quayGarden.ts`.
- The left bank's low quay east of the bridge runs to 355 m along the bank and is in `src/eastQuay.ts`. A-144_0029 and the straight-down photograph fix the kerb, the fence, the hut and the white boards, plan V the lines inland. Nothing may stand at street level between the river and the parapet there: `hanging` in `src/landscape.ts` drops such trees.
- A house closes the end of its own roof where it meets a neighbour (`raise` in `src/backdrop/paris.ts`). A strip along the slope is not enough: the sky shows through beneath it.
- The columns of the Petit Palais and the vases of both palaces are in `src/backdrop/orders.ts`.
- The avenue front of the Grand Palais follows [Guérinet's plates](../../research/bridge-survey/grand-palais.md#the-avenue-front-from-the-plates-of-1900) of about 1900. The porch is `palaisPorch.ts`, the colonnades and the corner door `palaisWalls.ts`, all columns `palaisColumns.ts`, the carving `carved.ts` (all in `src/backdrop/`). Bosses, husks, scrolls and masks go to `m.carving`, a second shape that is drawn only within 180 m. `m.open` darkens what stands under a deep roof, because the baked sky light does not reach that far north.
- `massMaterial` cannot draw an `InstancedMesh`: joined drawing leaves out its colour with the finish, and the stone turns white. Repeat a shape as single meshes that share it, which join by themselves.
- The forecourt west of the avenue is `src/palaisGarden.ts`, read from A-144_0025 of June 1925.
- Outside the fair, only improve what shows from inside it.
- After moving buildings or roofs, check them from above too. The map is the scene itself.

- Two roof sheets in one plane flicker as you circle them. Cut them along a shared edge instead of letting them overlap.

## Open

- The dome of the Turkish pavilion still stands a little right of its place in A45418.
- Photographs of the houseboat disagree: bare on 10 June (A45418), painted blue on 22 June (A45566S). The painted state is built. Its bow and quay side are inferred.

The order to take these in is in [the record](../../critique/views/river-and-city.md).

- The low platform on the right bank, x 27 to 142 (outer edge at z + 0.1x = -60, wall at -73.5), is with the Cours-la-Reine work. A large boat lay at x -108 to -70, z -44.
- Missing on the left bank: the striped carousel of A45420S at about x -157, z 76, and the street steps into plot 55.
- What stood above the Eiffel Tower's top gallery in 1925 has not been checked.
- The esplanade's side groves were closed canopy. The Petit Palais is a half ring round a garden. Most pavilions had domes, skylights or hipped tiles.
- The railway beside the Invalides ran in a cutting in 1925. The scene has it at ground level.
- A45534 is too bright. Rooftop statues share two poses. Very wide and tall screens have not been checked from above.
