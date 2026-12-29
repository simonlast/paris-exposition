# The church of the French village

Jacques Droz for the Société de Saint-Jean, 1925, on the Cours Albert I<sup>er</sup>. Code in `src/places/albert/eglise*.ts`, letters in `src/kit/signs/eglise.ts`, casts in `src/kit/sculptureSites.ts`.

## Sources

| Source                                                                                                                                                                                                                                   | Shows                                                |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------- |
| [A47985](https://collections.albert-kahn.hauts-de-seine.fr/document/l-exposition-des-arts-decoratifs-l-eglise-du-village-francais-architecte-jacques-droz-construite-par-societe-de-saint-jean/617a7a42cf8b8968b337adae), September 1925 | West side, tower, court                              |
| A47107, 24 September 1925                                                                                                                                                                                                                | Tower from the south-east                            |
| A47901SX, A47902S to A47906S, 31 October 1925                                                                                                                                                                                            | The porch, straight on and from both sides           |
| [Plate II-25](https://cnum.cnam.fr/pgi/sresrech.php?4XAE94.2/0135) of the official report                                                                                                                                                | The choir, with the names of its artists             |
| Plan IX of the official report, for measuring only                                                                                                                                                                                       | Walls, pews, altar, trees                            |
| A-144_0024, 24 May 1925                                                                                                                                                                                                                  | Roofs from the air                                   |
| Ministry photo library, [notices 00159592](https://pop.culture.gouv.fr/notice/memoire/00159592), 593, 628, 629 and 630, link only                                                                                                        | The closed door, pews, both side chapels, the pulpit |

## How it was measured

The outline is traced from plan IX. A47985 and A47107 were solved together on 22 points of the tower. Most lie within 3 pixels of a picture 800 high, one corner of a cut-away edge is 28 off. That gave its heights. A47901SX is square on, at 330 pixels a metre, taken from the road 7.4 m from the door. Plate II-25 was solved on the corners of the choir. Its camera falls just outside the wall of the nave, so the plan or the lens is out by a few per cent there, and the comparison cuts that wall away.

| Part                                          | Metres                    |
| --------------------------------------------- | ------------------------- |
| Tower, wide and deep, shoulder, eaves, top    | 5.6, 1.5, 13.3, 17.05, 18 |
| Side chapels, sill, head of the lights, eaves | 5.1, 7.85, 8.45           |
| Porch, wide, deep, head                       | 3.7, 0.83, 3              |
| Door                                          | 1.8 by 2.55               |
| Choir, wide and deep, back wall top           | 4.8, 3.2, 7.94 to 8.19    |
| Lunette, radius and height of its centre      | 2.2, 5.55                 |
| Communion rail                                | 0.86 high, eight stems    |

## The glazed porch

Both splayed sides, with four angels, were carved from two photographs each: one near and square to the side, one far and straight on. Forty to sixty points marked by hand in both plates give the depth of the figures. See `tools/sculpture/splay.py`; the marks are in `tools/sculpture/sides`. The ceramist was Dhomme, the sculptors Charlier and Py, as the panel beside the door says.

## The painted choir

`tools/egliseMurals.py` reads each wall through the solved camera. The plate has one tone, so the pictures are in one warm tone too. No colour is known.

| Picture                                        | By                   | What was filled in                                                               |
| ---------------------------------------------- | -------------------- | -------------------------------------------------------------------------------- |
| End wall, Christ of the Sacred Heart           | Maurice Denis        | The right quarter, hidden by the arch: the border mirrored, sky and hills run on |
| Three panels over the altar, the Holy Face     | Georges Desvallières | Nothing                                                                          |
| Sides, burst of rays round a seated figure     | Not named            | East side mirrored, without the figure                                           |
| Angel, and Mary with the dove, beside the arch | Marret               | Nothing                                                                          |
| Ceiling, three angels                          | De Maistre           | The right third, plain ground                                                    |
| Altar front, two rows of small figures         | Dubos                | Shown as a picture, not carved                                                   |

## Which version

A47901SX looks in on the last row of pews. It has a plain closed back 0.82 m high and leaves 0.98 m between its ends. A pale bar lies across the gap at 0.55 m, and a notice of 39 by 30 cm stands on a post, its foot 1.74 m up. These hold for pews 3 m behind the front, where the plan has them. The glazed sides of the porch end 1.92 m from its middle, 7 cm over the piers.

Plate II-25 shows open floor before the rail. The pews of the plan start two rows closer. We follow the plate. The pulpit stands beside the arch in one photograph of the ministry and is absent from the plate, so it is left out.

The side chapels were first drawn about a metre too low. Their heights come from sight lines of A47985 to the corner of plan IX, 18.6 m from the camera. The same lines put a wide light in the canted wall, a narrow one in the short wall towards the tower, and the downpipe in the corner by the nave. The museum's scan is wider than the photo on the site, so cut it to the photo's frame before measuring with the photo's camera.

## Inferred

- The narrow lights of the other three short chapel walls, which repeat the one in A47985.

- The vault over the seats, and the inside of the tower wall.
- Glass: pale panes with a few lead lines, since no design can be read.
- The two side chapels: walls, ceiling ribs, altars, rails and the zigzag band follow small pictures. Which chapel lies east is inferred from the light.
- The open leaves of the door, folded into the nave.

## Left out for now

The figure paintings and statues of the side chapels, the statuettes, chasuble and hangings in the choir, and the flowered wall of the west chapel. The pictures that show them are 340 pixels wide.
