# Bridge plaster, edges and pylons

23 December 2026 · Murals and bridge

Six walk views at 16:00 beside the plates. The walls gave the bridge away most: they were streaked like wood.

## Worked

- Measuring streaks as a number: change of tone across the wall over change along it. A47154 gives 0.97 to 1.10, ours gave 1.41. There were no rain lines on these walls in 1925. They were weeks old.
- Dividing a scan by its own wide average (`textureLod(map, uv, 4.7)`). The grains stay and the scan's clouds go. Those clouds show how a scan repeats.
- Clamping what is left. Rare dark scars in the scan come back every tile and are easier to see than anything else.
- Reading the colour from two plates. Beside the dry road the sunlit wall is brown in A45530 (0.66 of its light, a sixth more red) and nearly grey in A47154 (0.73). The finish lies between them.
- Blunt edges of 13 mm, with a chipped skin where the normal turns fast.
- The central arch has its own colour for the plain panels. They now share `soffitRed` and the finish of the beams.
- Taking the same recipe to every other building: `stoneSkin` and its twin in `facade.ts` now have a floor under the dark specks (`specks`), half the slow stain and a third of the mended patches. Each building keeps its colour and coarseness. Looked at beside the older version on the pharmacy (A45698S) and in the French gallery (A45557S).

## Failed

- Following A45530 alone. In the walk's low sun the whole street turned the colour of caramel.
- Trusting one comparison about the pylons. In A45499S they look 13% too big. The laser survey has 380 points on each coping and gives 5.8 to 6.0 m, as built. The gilded group is too big by the same share, so the camera is wrong.

## Inferred

- Where the soot lies on the pylons, apart from the face seen in A45499S: cornice, capitals and the wall between the columns.

## Open

- The seated figures at the feet of the pylons and the carved trophies. Rol 753 shows one corner very sharply.
- A pale hairline on the corner plinths, where two rounded blocks meet.
- The carving on the arch is still heavier than the fine flowers of A47154. Its blurred shadows are gone (`userData.fine`: finer than the street's shadow map, so it casts none).
- The scan's small nicks can still be seen to repeat on the flutes at arm's length.
- `CAST` keeps its rain threads. They come from the plinths in A45501S and A46215S.
