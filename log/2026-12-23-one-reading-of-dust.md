# The ground reads its dust once

Release 36 went out without the uneven lie of the dust (`lies` and `clods` in src/ground/dust.ts), because a Mac took 146 ms for a frame at the avenue's end with it and 29 without.

## Worked

- `mineral.ts` called `dusty` in five branches, and every call is written out in full in the shader. Now what kind of ground it is gets chosen first, and `dusty` is called once. The pictures of the gallery path and the southern avenue keep their stones, wheel lines and raked look.
- `lies` and `clods` read their pictures at a stated level instead of a bias, and the tilt from `lies` ends where a dot covers 6 cm.
- The kerb round the great lawn before La Maîtrise is laid in separate pale stones with a sloped face (A45499S). The curved tram rails at the main gate have a worn head and a groove on the inner side.
- By the Pont des Invalides the city's asphalt lay over the fair's own gravel and street stones, and ended in dead straight lines at x -240 and z -97. It is left out there (src/backdrop/city.ts), so the square is one field of stones up to a line across the avenue at z -150.

## Did not work

- A software timing of one gallery view said the uneven dust cost 1 %. It cannot show what a real card does. Ask for a timing on the Mac before handing over a change to a ground shader.

Timed on the Mac mini: 29.0 and 29.6 ms at the avenue's end looking north, where release 36 without the uneven dust takes 29.7 and 28.7. South there is no difference that can be proven. So the length of the program was the cost, not the picture reads.

## The foot of the gallery kerb

Worked: fine dust banks up in an uneven strip against the kerbs of both long galleries, over a thin dark joint, and loose stones gather there (`gravelPlace` in src/ground/loose.ts, the walk in src/renderer/mineral.ts). No plate is sharp enough to show it, so it is inferred.
