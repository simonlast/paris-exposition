# At rest leaves are not all drawn in one picture

31 December 2026 · Rethink how leaves are drawn

The Mac mini's card keeps the room for the triangles of its fullest pass, about 53 MB a million, and doesn't give it back while one walks on. At the Cour des Métiers that pass has 17.4 million, the one that finds out which triangles show, and with it the unnamed part of the card's process was 2.1 GB, beside 1.0 at the door.

In motion that pass already draws only [the leaves that showed lately](2026-12-27-only-what-showed-lately.md), and each piece whole once in eight pictures. At rest one choice stayed for 30 pictures, so it had to hold every leaf. Now leaves go on taking turns at rest, and as long as there are any it is chosen anew in every picture. After eight pictures each piece has had its turn, so nothing is missing. Walls, and all that isn't many small loose parts, are whole at once as before.

| At rest, triangles in millions | Before | Now  |
| ------------------------------ | ------ | ---- |
| Court's hedge from 3 m         | 2.03   | 1.41 |
| 600 plants from 8 to 20 m      | 1.40   | 0.46 |

**On the Mac mini**, at rest: court 38 to 42 ms before, 35 to 37 now; Moser 33 to 37 before, 31 to 32 now. In motion level. Standing still in wind no dot differs by more than 40 of 255 from all leaves drawn.

**Dropped: rougher leaves just after a jump.** Leaves began four times rougher and an eighth of the copies got its full detail in each of the next eight pictures, to halve what a jump draws. But a blade of grass or a far flower that is four times rougher is gone. In films lawns stood bare and Moser's flowers were missing for four pictures, then grew in one by one. So a jump still draws every leaf once, and the card keeps the room for that.

**Test.** `npm run test:renderer -- motion "standing among leaves"` fails if a picture at rest draws more than 0.6 of what the view has in all, or if any picture after the jump has more than twice as many dots off as at rest. With the rougher leaves it was 7.5 times, now it is 1.5 until finer steps are there. A picture that draws shadows too draws all there is, but the fair draws its shadows before.

**Splitting the pass doesn't help:** 16 million triangles in four passes took as much room as in one (Mac mini).
