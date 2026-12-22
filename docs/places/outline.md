# The outline, gates and fences

The fair was a closed ring with gates in it. One file holds the ring, `src/fair.ts`: the outline that people walk inside, 17 entrances, and 18 lengths of fence, wall or building between them. Each has its kind, its height, what it was read from and how many metres it may be out. Change a point there and everything that reads the edge follows. The corners of the board fence on the esplanade are in `src/gates/fencePlan.ts`, and a test keeps the two together.

## Evidence

- The detail plans I to XII of the [official report](https://cnum.cnam.fr/pgi/redir.php?ident=GDFOLXAE11&onglet=c) of 1931 draw the fence as a line of dashes and dots, with every gate, turnstile and tree. They may be measured and linked, not published.
- On the esplanade they were laid over the [air photograph](positions.md) and agree with it to about half a metre. The plan is stretched by 1 to 3 per cent, so each plate has its own fit.
- West of the Pont des Invalides there is no air photograph at our scale. Those plates are tied to our own pavilions, and the doubt grows to 7 m at the Pont de l'Alma.
- The report says that visitors came in at the sides of a gate and left through the middle.

## Built

| Gate | From | Not seen, so inferred or left out |
|---|---|---|
| Université-Constantine (22) | A47114, plan III | The sides and back of the hall |
| Université-Fabert (23) | A73233X, A48046S, A48047S | The far end of the hall |
| Saint-Dominique-Fabert (21) | A47249S, plan III | The long walls and the garden end |
| Saint-Dominique-Constantine (20) | A45673S, A45674S, plan III | The screen on the street. Janniot's bas-relief over the entrance is left out |
| Grenelle, both | Plan II, Levard's drawing | The pattern of the iron gates. The figures on the pedestals are left out |
| Porte de Latour-Maubourg | A47245S, A47188S, plans V and VIII, the slanted air photographs | The board screen beyond the shop roofs, the passage under the stairs, the booths and the west side of the pylons. The words on the red boards and the notices above the parapet cannot be read, so they are left out |
| Avenue Victor-Emmanuel III, both sides and the footbridge | Plans VII and IX, the slanted air photographs A-144_0028, 0029, 0032 and 0048 | No photograph from the ground is known. The ticket booths, turnstiles, doors, lamps, railing pattern, mouldings and colours are inferred |
| Board fence, bills, gas lamps, Métro | A47114, A48046S, A47249S | The frames away from those views |

The Porte d'Honneur and the Porte d'Orsay belong to [Italy and the outer pavilions](italy-and-outer.md), the enclosure of the toy village to [its own page](toy-village.md), and the Porte de la Concorde to the [Cours-la-Reine](cours-la-reine.md).

## Settled

- Three autochromes captioned "la porte Grenelle-Fabert ?" (A73233X, A48046S, A48047S) show the Porte Université-Fabert.
- The banner "Passage de piétons" in A48046S was put up after the fair closed. It is missing in A73233X. The bill behind it is shown instead.
- The porch of the Porte Saint-Dominique-Fabert is a straight tunnel 2.8 m deep with a flat back. It is not splayed.
- The painted vine paper repeats every 3.09 m. Stacking the repeats recovered one clean length, see [paintings](../../research/paintings.md).
- The fence is 2.4 m high and stands 1.5 to 2 m inside the kerb.
- The trees of the four groves stand at the trunks of the plans, in rows 5.33 m apart.
- The Porte de Latour-Maubourg is a footbridge, not a gate in the fence: stairs up at the toy village, an iron bridge over the avenue at 6 m, two pylons 26 m tall, and stairs down on the far side. It is in `src/gates/maubourg.ts`.
- The gate of the avenue Victor-Emmanuel III is two equal pavilions 27.6 m apart, with a deck at 5.45 m, fins of 8.3 m and pairs of 12 m. The heights come from the air photograph A-144_0048, solved on fifteen points of plan VII. The plan and the photograph then agree to about 0.3 m. The shape is in `src/gates/victor.ts`, the plan and the walls in `src/gates/victorPlan.ts`.
- Plan IX lies about 3 m too far south at this gate. The bridge is straight, so the west pavilion follows the axis of plan VII.
- The kerbs of the avenue come from the same plans and end at the balustrade of the Pont des Invalides. The roadway is dark in every air photograph.
- The studs on its walls are turned brass cups 0.29 m apart, with one large cup where the line dips.

## Traps

- The painted ground ends at x = -288. Anything built further west needs a wider chart in `src/ground/layout.ts`, and the city's own floor cut back in `src/backdrop/city.ts`.
- The outline runs beyond the fence on purpose at the Porte d'Honneur, at the Porte de la Concorde and round the two station trenches.
- The cameras of the street gates stand outside the fence, on the public pavement.
- `src/model.ts` may not import three.js, so corners and collision live in `plan.ts` and `fencePlan.ts`, and the shapes elsewhere.

## Open

- The notices above the parapet in A47245S, of which only the ends of words show (…ARIS, …ÉE, an arrow).
- West of the avenue Victor-Emmanuel III the river side of the gate had a tall wall with upright openings (A-144_0032). Ours repeats the other side.
- Four curved bands sweep from the south fins of the east pavilion to the bridge in the air photographs. Plan VII draws them as the kerbs and tracks of the road along the river. Trees stand there in the scene, so the road is not drawn yet.
- Nobody can climb the footbridges yet.
- The gates of the Pont des Invalides, the Cours Albert I<sup>er</sup> and the Pont de l'Alma, and the fences by the river are mapped but not built.
- The four street halls were open to visitors and cannot be entered yet.
- The two small washhouses beside the Grenelle gates are missing.
