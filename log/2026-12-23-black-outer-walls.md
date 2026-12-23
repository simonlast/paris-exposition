# Black outer walls

23 December 2026 · Austria, eastern materials gallery · branches claude/project-thread-bp4tuu and hawuqn

## Worked

- The long side of Austria toward the Cours-la-Reine and the back of the eastern materials gallery were black in full day, in 36 and 37. The box of light samples of the room behind also held the outer face of the wall. `skins` in `src/renderer/bounce.ts` now says, per room and side, how deep that face lies in the box. What faces outwards in that skin belongs to the street.
- Rays shot at the box of every room from 1.2 m outside, counted where the sky is open above, found the same in eleven more rooms. Most showed only a dull patch with a level upper edge.
- One rule for every room on top of that: a point is inside only if the point 20 cm further along its normal is inside too. It cures the side walls of Algeria, the zinc of Austria and Poland, and Pomone, which had no skin.
- `node tools/roomWalls.mjs` shoots those rays and asks the shader itself what light it gives where they land, beside the light of the street there. 36 sides were wrong, 17 are left. It needs three minutes and draws nothing.
- Four rooms drawn from inside before and after: the same picture, but for two strips by the door of the village church.
- No light had to be traced again.

## Open

- Left, all deeper in their box than 20 cm: Nancy, Lalique's hall, Austria's paper room, the porch of West Africa, some ribs of Austria. The lines "above" for Lalique's dining room, the materials gallery and the bridge look through roofs that the check leaves out as glass, so look before you mend them.
- A room measured to the outer face of its walls will do this again. Measure to the inner face, or add its skin.

Later the same day: the sides of the porch of West Africa and the show front beside Austria's paper room were the last real ones, 13 m² together. `tools/roomWalls.mjs` still names Lalique's hall and dining room, but their roofs, which it does not load, cover those faces. Nancy has 6 m² above three metres.
