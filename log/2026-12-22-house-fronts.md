# Real depth on the houses that face the fair

22 December 2026 · Rue de Constantine, rue Fabert, place at the Pont des Invalides · branch claude/project-thread-5a204p

## Worked
- A-144_0046 and A-144_0047 look down on the rue de Constantine from the south west. Solved together and laid flat on the building line (`python3 tools/streetFronts.py`), they show every window, balcony, dormer, door and summer blind of thirteen buildings. Both plates agree to about half a metre. The table is `src/backdrop/streetRow.ts`.
- They also show what today's survey gets wrong for 1925: a walled garden with tall trees at z 487 to 540, and three low white houses at z 573 to 618 where tall ones stand now.
- One builder for all fronts (`src/backdrop/streetFront.ts`): openings with real reveals, sills, frames, balconies on brackets, cornices, blinds, dormers. Every point carries its depth in the opening and its distance below the next ledge, so the material works out sun and sky exactly. No shadow map is that fine at 30 m.
- Mouldings and balconies meet on the mitre where a house turns a corner.
- Railings are one flat sheet cut by the material, so a balcony costs eight triangles.
- Cost: 434,000 triangles in three pieces, 0.3 s more in the worker that builds the city. In software the three streets draw 9 to 12% slower, the esplanade and the view from above the same within the noise. Typed arrays in `FrontPack` made the building four times faster than lists of numbers.
- Three pockets of the walkable edge in the rue de l'Université and the rue Saint-Dominique ran into corner houses, where a visitor stood behind faces that cannot be seen from inside. That was the "broken plot" at (142, 304). `tests/streetFront.test.mjs` now looks for a visitor inside any house of the city.

## Did not work
- Made-up shops on the rue Fabert. No photograph shows those fronts, so they carry on the common pattern of the street without shops.
- Deep, near black joints on the ground floor: they read as painted lines. A 3.4 cm channel at 40% of the light of the stone looks cut.
- A chimney colour as orange as today's. In May 1925 most stacks were pale render.

## Open
- Mouldings, glazing bars and the pattern of the ironwork are too fine for the plates and follow the usual ones. Inferred.
- Sides of these houses along the cross streets repeat the floors of the front. Inferred.
- The camera of A73233X stands four metres inside a house of the rue de l'Université. Its orb stays out of the scene until that is fitted again; A48046S and A48047S show the same gate.
- In A-144_0047 tall trees stand where the survey has the house at x -140 to -169, z 242 to 282, and the block south of the rue de l'Université seems to reach further north than today. The rue Fabert wants a second round from that plate.
