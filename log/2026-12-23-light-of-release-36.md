# Light for release 36

23 December 2026 · Bridge shops, Ruhlmann's rooms, carved panels, contact shade · branch claude/project-thread-bp4tuu

## Worked

- The light samples of the bridge's shops now begin at the glass and end under the ceilings. In 35 their box also held the fronts on the road, which came out dark brown below a ruler-straight line where the box ended (A47154). A box of samples may only hold what stands in the same air.
- The dining room, study, bedroom and bathroom of Ruhlmann's house have samples of their own.
- Carved panels no longer show square teeth where the edge of the sun crosses them (A46160). A panel is drawn on a flat board, so each block of the shadow map stepped over its folds. The lookup now moves along the sun by the width of its soft edge, with 16 points in place of fewer.
- The shade where things meet is firmer close by, from .27 to .5. At .8 every ledge had a drawn outline.
- The painted hall of Poland is two thirds of a stop brighter in A45684S, and its beam weaker, so that the sun on the painting does not burn.

- The French gallery's floor was nearly black in A45557S. Its paving had lost the traced shade of the ground, because a check counted 17 pictures where the card reads 11: three.js names six in every shader that are never used. That check now counts what is used, and the three volumes of bounced light lie side by side in one, which frees two pictures in every finish. All ground takes the traced shade again, and the fullest finish reads 15 (`npm run check:pictures`).
- A47087S, A47066 and A47976 get a thin sun with a direction in place of a flat grey day. Judges found the grey day accurate and dead.
- `src/parisLight.ts` held nine plates twice after a merge. The second entry never counted and is gone.

## Did not work

- Finding the folds of a panel from the bend of its surface and softening only there: finer teeth stayed.
