# East gallery shop windows

[A45530](../../public/photos/full/A45530.jpg) · [A47195](../../public/photos/full/A47195.jpg) · [A47154](../../public/photos/full/A47154.jpg) · [Rol 750](../../public/photos/full/750.jpg) · [Bridge atlas](bridge.md)

## What can be placed

Count outwards from the crossing, N towards the right bank and S towards the left. The identifiers refer to bays in the model. They do not assign a shop number in the exhibition catalogue.

The east quay in A45530 gives an arched door at N1 and divided glazing and raised sill at N2. The existing [surveyed fittings](../../src/places/bridge/shops/eastShops.ts) control those openings. At N1 two stands flank the deep door. At N2 folded samples stand on the 480 mm sill, with panels against the lining. The merchandise is conjectural. Rol 750 supports the single-bay elevation at the south end. The [Acropole study](acropole.md) and the René Herbst photograph support display furniture, layered mounts, lamp shades and turned objects as a vocabulary. The particular goods, door positions, finishes and geometric ornaments elsewhere are interpretations. At the central crossing, [Tétard](tetard.md) replaces the original textile study opposite DELZA.

| From the crossing | Inferred street and quay displays |
|---|---|
| N1, N2 | Lamps and tableware, then textile samples |
| N3 | Existing L’Acropole on the avenue pending relocation to S1, vessels in the opposite light |
| N4, N5, N6 | Luggage, mounted designs, then table and lamps |
| N7 | Two shallow windows on each side of the block, divided by the existing central pier |
| S1, S2 | Bound volumes, then ceramic shapes |
| S3 | Preserve both views through the Herbst room |
| S4 | [Dumas](dumas.md) trial through both faces. Number and bay confirmed in [Plan V](plan-v.md), station approximate |
| S5, S6, S7 | Folded and hanging samples, luggage, mounted designs |
| Seven returns | N from centre outwards after DELZA, table, mounted designs, luggage. S from centre outwards, Tétard, vessels, volumes, lamps |

The initial displays (`eastStock.ts`, since replaced) occupied 32 faces, counting each pair of shallow lights as one. The first trial repeated flat, empty mounts. The second added stepped, palm and lozenge inlays, ten off-centre glazed doors and mounted pulls. The final adjustments seat the lock plates visibly, extend the rear facing down to the floor, clear coincident strap edges and use smaller round ceramics in the unusually narrow S2 avenue display. Its main vessel had been squeezed twice, across the whole bay and again by the door. Its height divided by its installed width falls from 3.56 to 2.29.

## Check and limits

Run `node --test tests/eastStock.test.mjs`. The test checks the 32 original assemblies including the fallback textile display, mounted components by touching bounds, actual triangle hits below each vessel and shade, pull attachments, reveal clearances and 700 mm of clear aisle behind the doors. It rejects the second trial’s lock buried in the upright. These are closed cases, with no extra public access. The bounds test alone cannot prove every join in a curved object. Inspect the lamps on N1, the pair of fixed narrow N7 lights, the S2 avenue vessel and the Herbst sightline from both sides.

The original extra stock uses the existing box and three shared solids of revolution. The isolated geometry estimate is 1,149 instances, 20,964 triangles and about 94 kB of matrix, colour and mesh data. This includes the box once. The estimate excludes scene buffers and lighting. Door pulls and clearances improve legibility on the avenue. Repeated mounts, idealised fabric edges, simple carved shapes and the deep shade of the river returns still give away the provisional displays. New photographs of individual rooms should take priority over these layouts.
