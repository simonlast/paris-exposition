# A morning sun and photographic depth

22 December 2026 · Light

Simon: "everything looks flat and glowy vs naturally lit from the sun", and later "nice photographic quality with deep shadows ... we don't want to go too far".

## Worked

- The walk moved from six on a June evening to ten on a morning in late August. From the places of 177 photographs, 31% of the walls in sight now stand in the sun, against 17%.
- The clear sky gave nearly twice its real share. On level ground the sun was one and a half times the sky; on a clear day it is about three and a half times. The sky now has 0.57 of its old strength, more under haze.
- The eye opened three times in the shade of the Polish court, so that shaded white walls came out as white as the page. It now makes up for about half of the light that is missing.
- One film for the walk and the photographs, `look` in `src/renderer/contact.ts`. Simon chose C, the rich film, from five recipes on the same places. The former curve lifted the dark parts, and a second step opened them further, as a printer does.
- The far end of L'Esprit Nouveau's living room was dark because its low window onto the terrace was walled up.
- Lalique's painted glass ceiling was drawn some seven times brighter than the daylight that reaches it in the trace, so its walls looked black beside it. Ceiling, plaster and vase now share one number, `loftLight`.
- A plate's `ev` is now whole stops on top of the eye. Before, the eye took most of it back.
- Rooms under a sheer ceiling lost light in the second pass, which asked the dim probes below for the light above the glass. The trace now follows the ray through the sheet: Lalique's hall goes from .052 to .096 in a test cut out of the scene.
- A strip of sun ran down a corner of L'Esprit Nouveau's living room. The shadow map only holds the first thing the sun meets, a tree 13 m away, and a shadow spread for that tree reached past the thin wall. In rooms shadows now spread a quarter as far; a thinner strip is left where the wall is thinnest.
- Leaves in the shade were two to four times darker than in the plates (A45607S, A46166S, A46145S, A47058S). A leaf lets through nearly as much of the sky behind it as it sends back, and only the second half was counted. With both, crowns and hedges show single leaves in the shade.
- Two plates had the wrong exposure. A45501S was made in hazy sun, not under a hard one, and both it and A46166S are exposed for the shade.
- Photographs under a veiled sky, or with the sun on another side than on the walk, had shade one to two stops too dark while their sunlit stone was right (A45530, A45492). Their sky kept the strength that suited the old, flat light. `parisLight` now fills it to what a sky of that haze gives beside its sun, and the bounce counts the walls that a low sun lights as well as the ground. The walk is not affected.
- `greyDay` opens a plate without an `ev` of its own by up to a stop when little light falls on its walls, as a photographer does.

## Did not work

- Contrast by colour alone turned deep shade gaudy, and by brightness alone left it grey. Half of each looks like a plate.

## Open

- At ten in the morning a wine tower shades the roof of Lalique's hall. The plate was taken with the sun on the glass.
- Porches, arches and the undersides of leaves still take too much soft light (`/mnt/project-files/light/outdoor/findings.md`).
- A photograph taken at another hour gets the bounce of the walk, scaled up by as much as exact light was brighter in such views. Where that light falls is still the walk's.
