# Leaves are never all drawn in one picture

31 December 2026 · Rethink how leaves are drawn

The Mac mini's card keeps the room for the triangles of its fullest pass, about 53 MB a million, and doesn't give it back while one walks on. At the Cour des Métiers that pass has 17.4 million, the one that finds out which triangles show, and with it the unnamed part of the card's process was 2.1 GB, beside 1.0 at the door.

In motion that pass already draws only [the leaves that showed lately](2026-12-27-only-what-showed-lately.md), and each piece whole once in eight pictures. Two cases still drew every leaf, and one of them once is enough:

- **At rest.** One choice stayed for 30 pictures there, so it had to hold everything. Now leaves go on taking turns at rest, and as long as there are any it is chosen anew in every picture. After eight pictures each piece has had its turn, so nothing is missing.
- **Just after a jump**, when nobody knows yet which leaves show. They now begin four times rougher, and in each of the next eight pictures an eighth of the copies gets its full detail (`eased` in `chooser.ts`). A jump is 20 m or a turn by 57 degrees from one picture to the next.

Walls, and everything else that isn't many small loose parts, are whole at once as before.

| Most triangles in one picture, in millions | Before | Now  |
| ------------------------------------------ | ------ | ---- |
| Court's hedge from 3 m, after a jump       | 2.98   | 1.55 |
| The same, at rest                          | 2.03   | 1.41 |
| 600 plants from 8 to 20 m, after a jump    | 2.68   | 1.34 |
| The same, at rest                          | 1.40   | 0.46 |

**What one sees.** Before the hedge, 600 by 390, 0.33 % of the dots differ by more than 40 of 255 in the first picture after a jump, and none from the ninth on. In wind, standing still, no dot differs by that much from all leaves drawn, and as many change from one picture to the next.

**Test.** `npm run test:renderer -- motion "standing among leaves"` fails if a picture draws more than 1.1 times what the view has in all, or more than 0.6 of it at rest. A picture that draws shadows too draws all there is, but the fair draws its shadows before.

**Splitting the pass doesn't help:** 16 million triangles in four passes took as much room as in one (Mac mini).

**Not known:** the time and the memory on the Mac mini. To choose anew at rest costs time, to draw fewer leaves saves some. About 1 GB of that room is there from the opening on and has another cause.
