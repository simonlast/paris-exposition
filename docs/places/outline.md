# The outline, gates and fences

The fair was a closed ring with gates in it. One file holds the ring, `src/world/fair.ts`: the outline that people walk inside, 17 entrances, and 19 lengths of fence, wall or building between them. Each has its kind, its height, what it was read from and how many metres it may be out. Change a point there and everything that reads the edge follows. The corners of the board fence are in `src/places/gates/fencePlan.ts`, and a test keeps the two together.

## Evidence

- The detail plans I to XII of the [official report](https://cnum.cnam.fr/pgi/redir.php?ident=GDFOLXAE11&onglet=c) of 1931 draw the fence as a line of dashes and dots, with every gate, turnstile and tree. They may be measured and linked, not published.
- On the esplanade they were laid over the [air photograph](positions.md) and agree with it to about half a metre. The plan is stretched by 1 to 3 per cent, so each plate has its own fit.
- West of the Pont des Invalides there is no air photograph at our scale. Those plates are tied to our own pavilions, and the doubt grows to 7 m at the Pont de l'Alma.
- The report says that visitors came in at the sides of a gate and left through the middle.

## Built

| Gate | From | Not seen, so inferred or left out |
|---|---|---|
| Université-Constantine (22) | A47114, plan III | The sides and back of the hall |
| Université-Fabert (23) | A73233X, A48046S, A48047S | The far end of the hall, where the doors of the street front are repeated |
| Saint-Dominique-Fabert (21) | A47249S, plan III | The long walls and the garden end |
| Saint-Dominique-Constantine (20) | A45673S, A45674S, plan III | The screen on the street, and the openings of the two ticket boxes on the kerb (plan III and the air photograph). Janniot's bas-relief over the entrance is left out |
| Grenelle, both | Plan II, Levard's drawing, pc-esplanade-day for the pedestals | The pattern of the iron gates, and what the slim form on each pedestal shows |
| Porte de Latour-Maubourg | A47245S, A47188S, plans V and VIII, the slanted air photographs | The board screen beyond the shop roofs, the passage under the stairs, the booths and the west side of the pylons. The words on the red boards and the notices above the parapet cannot be read, so they are left out |
| Avenue Victor-Emmanuel III, both sides and the footbridge | Plans VII and IX, the slanted air photographs A-144_0028, 0029, 0032 and 0048 | No photograph from the ground is known. The ticket booths, turnstiles, doors, lamps, railing pattern, mouldings and colours are inferred |
| Board fence, bills, gas lamps, Métro | A47114, A48046S, A47249S | The frames away from those views |
| Board fence by the Porte d'Orsay, behind the gardens as far as the Porte de la Concorde, and along the avenue Victor-Emmanuel III | Lines from plans V, VI and VII, cart gates after A45693S | The boards repeat the esplanade's. East of x 132 on the quay the line follows the trees. Behind the galleries of the Champs-Élysées, which are not built, boards stand where their back walls were |
| Porte Albert I<sup>er</sup>, the board fences on both banks as far as the Pont de l'Alma | Plans IX, X and XI | Everything above the ground. The four small pavilions with a pointed front, their turnstiles and the plank gates stand where plan XI draws them, but walls, windows and roofs are inferred. The gate at the Pont de l'Alma has plank leaves only, without its two piers |
| Trees of the Cours Albert I<sup>er</sup> | 170 trunks read from plans IX and XI | 29 more fill gaps in the rows. Heights |

The two streets outside the fence, rue de Constantine and rue Fabert, are built as far as the house fronts: kerbs traced from the photograph from the air (`FLANKS` in `tools/parisCity.py`), a smooth dark road and slab footways after A47114 and A48046S. Gas lamps go on at the 27 m of A48046S. Those rows are inferred, and so are all lamps on the house side (`src/places/gates/streetLamps.ts`).

The place at the Pont des Invalides, outside the fence, follows the slanted air photograph A-144_0024, laid flat with the camera that `tools/placeCamera.py` solves on the fins of the gate. The south kerb comes from plan IX. Its kerbs and islands are in `src/ground/layout.ts`, its tram tracks too, its lamps in `src/places/gates/streetLamps.ts` and its trees in `src/places/gates/albertTrees.ts`. The lamp patterns are inferred, and nothing that the photograph does not show was added.

The Porte d'Honneur and the Porte d'Orsay belong to [Italy and the outer pavilions](italy-and-outer.md), the enclosure of the toy village to [its own page](toy-village.md), and the Porte de la Concorde to the [Cours-la-Reine](cours-la-reine.md).

## The amusement park and the railway

West of the Pont des Invalides. The front is in `src/places/outer/parkFront.ts`, the quay and deck in `parkDeck.ts`, the coaster in `coaster.ts`, all measures in `parkPlan.ts`, the railway in `quayLine.ts`.

- Cameras of A48037S and A73796X were solved together on the 60 equal bays, and A-144_0048 gives the depth.
- The second hill of the coaster was over a metre too high. Its height now fits both photographs.
- The openings in the plaster hill are niches 2.7 m deep. The letters …HIS in the tall one are left out, because the plate cuts the word.
- The first hill behind the gateway was bare grey plaster in 1925 too (A48037S). It is not unfinished. The gateway itself is known from the air only: its sheets, seams and stains repeat the hill and the bays, and are inferred.
- A slatted screen under the platform of the stairs runs down to the quay (A73796X).
- Boards behind the slender towers are right for the finished park (A48036S and A48037S). A73796X shows the frames before they were boarded.
- **There was no long gallery on plot 59.** A-144_0048 shows the railway's own cutting there, with low roofs over its platforms. The invented hall is gone.
- Inferred: the platforms under those roofs, and the walls of the cutting where shade hides them.

## Settled

- Three autochromes captioned "la porte Grenelle-Fabert ?" (A73233X, A48046S, A48047S) show the Porte Université-Fabert.
- The red doors of the Porte Université-Fabert are shut, as in A73233X, with daylight from the garden end behind their glass. No photograph shows the hall inside, so nobody can walk in.
- The title over the Porte Université-Fabert lies level with the wall in three sunk bands. It is not raised.
- Its corner pylons have eight flat sides with sharp edges (A48046S). The buttresses between the windows are drawn alike, which is inferred.
- The banner "Passage de piétons" in A48046S was put up after the fair closed. It is missing in A73233X. The bill behind it is shown instead.
- The porch of the Porte Saint-Dominique-Fabert is a straight tunnel 2.8 m deep with a flat back. It is not splayed.
- The painted vine paper repeats every 3.09 m. Stacking the repeats recovered one clean length, see [paintings](../../research/paintings.md).
- The fence is 2.4 m high and stands 1.5 to 2 m inside the kerb.
- The rue de Constantine is 12 m wide from kerb to kerb and the rue Fabert 9 m. The ground of the city, not of the fair, draws both from kerb to kerb.
- The lamps of A47114 are 4.2 m high. Lower ones would stand in the road.
- The trees of the four groves stand at the trunks of the plans, in rows 5.33 m apart.
- The Porte de Latour-Maubourg is a footbridge, not a gate in the fence: stairs up at the toy village, an iron bridge over the avenue at 6 m, two pylons 26 m tall, and stairs down on the far side. It is in `src/places/gates/maubourg.ts`.
- The gate of the avenue Victor-Emmanuel III is two equal pavilions 32.6 m apart, with a deck at 5.45 m, fins of 8.3 m and pairs of 12 m. The heights come from the air photograph A-144_0048, solved on fifteen points of plan VII. The plan and the photograph then agree to about 0.3 m. The shape is in `src/places/gates/victor.ts`, the plan and the walls in `src/places/gates/victorPlan.ts`.
- Plates VII and IX put the two halves 34 m apart and the air photograph 32.6 m. The bridge is straight, so the west half follows the axis of plan VII. L'Art en Alsace leans against its back: move them together.
- The kerbs of the avenue come from the same plans and end at the balustrade of the Pont des Invalides. The roadway is dark in every air photograph.
- The studs on its walls are turned brass cups 0.29 m apart, with one large cup where the line dips.

- The board fence north of the river, and east of the Porte d'Orsay, stands where the plans draw it. Only the palaces interrupt it.
- Plan V carries the fence across the low quay to the river at x 186. In A-144_0029, on 24 May 1925, the quay is open there and white boards close it at x 315, so that is where the walk ends.
- The far banks repeat one 24 m stretch of boards (`reaches` in `src/places/gates/fencePlan.ts`), so a kilometre of fence costs the memory of one stretch. Corners and gates between them are runs of their own.

## Traps

- `Fence behind the club` ends at (67.3, -197.1), where plan VI and plan VII bring it together with the pale wall from the main gate (`gardenWall`, `src/places/gates/gardenWall.ts`).
- The painted ground ends at x = -288. Anything built further west needs a wider chart in `src/ground/layout.ts`, and the city's own floor cut back in `src/places/city/city.ts`.
- The outline runs beyond the fence on purpose at the Porte d'Honneur, at the Porte de la Concorde and round the two station trenches.
- The cameras of the street gates stand outside the fence, on the public pavement. The outline opens there into the rue de l'Université and the rue Saint-Dominique, between the house fronts, never through a house (it did until 22 December 2026, and from inside the corner house one saw a bare plot). Cameras A73233X and A47249S solve to a few metres inside a front, so their place is a little wrong.
- `src/world/model.ts` may not import three.js, so corners and collision live in `plan.ts` and `fencePlan.ts`, and the shapes elsewhere.

## Open

- The ring of piers at the Porte de la Concorde may be too small. Plan VI gives a radius of about 16 m and piers 3.8 m square, ours are 11.3 m and 2.45 m.
- The notices above the parapet in A47245S, of which only the ends of words show (…ARIS, …ÉE, an arrow).
- West of the avenue Victor-Emmanuel III the river side of the gate had a tall wall with upright openings (A-144_0032). Ours repeats the other side.
- Four curved bands sweep from the south fins of the east pavilion to the bridge in the air photographs. Plan VII draws them as the kerbs and tracks of the road along the river. Trees stand there in the scene, so the road is not drawn yet.
- Nobody can climb the footbridges yet.
- The two piers and the pay desk of the gate at the Pont de l'Alma (plan X, O.151), and the gates Grand Palais and Jean Goujon, are mapped but not built.
- The Porte de l'Alma on the left bank, at the end of the bridge, is mapped but not built. La Construction moderne of 2 August 1925 describes it ([worldfairs.info](https://www.worldfairs.info/expopavillondetails.php?expo_id=33&pavillon_id=2861) reprints the text): by Nathan, 17.5 m in all. Two plain eight-sided pylons of 10 m stood either side of the middle, crowned with carved and gilded flowers and leaves. Two square fluted ones of 6 m, with large plain gilded balls, framed the side doors for people on foot, and the guards sat inside them. It needs a photograph for the carving first. Read through a search engine on 25 December 2026, because the site turns our requests away.
- The four street halls were open to visitors and cannot be entered yet.
- The two small washhouses beside the Grenelle gates are missing.
