# The shade of a room on landing

27 December 2026 · Stop surfaces changing shade while walking

Seen on the Mac mini, release 55.36: in the painted hall of Poland (GARVEST-1925), the hall of A47127S and the Japanese house at (32, -94.8) the picture is too bright on landing, and darkens between 1 and 3 seconds.

## Found

Until the fine cells of the soft light stand around the visitor, the coarsest ones answer, 8 m wide. Those hold the day outside a room as well. Worked out from the stored light, the mean over the middle of each room, with the coarsest cells alone against all of them:

| Room                   | Too bright by |
| ---------------------- | ------------- |
| Painted hall of Poland | 2.6 stops     |
| Japanese house         | 1.7 stops     |
| Hall of A47127S        | 0.5 stops     |

After landing only two blocks of 75 went to the card in a frame, and then each level came in over 4 seconds. That is right for somebody who walks, not for somebody who has just come.

## Mended

`paceOf` in `src/light/air.ts`: in the first two seconds after a flight twelve blocks go to the card in a frame and a level comes in over a quarter of a second. A leap in one frame has at once all that has come. Walking is as before.

`airWalk` run with a clock of its own over a jump of 1.6 s into the painted hall: with the file there 0.6 s after setting off, all of it stands 0.02 s after landing (0.17 before). With the file there after 2.2 s it stands 1.3 s after landing, 5.3 before.

What is left is the time until the file has come.
