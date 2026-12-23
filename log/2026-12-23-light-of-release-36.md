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

- Shade is bluer. Three threads measured it on their own: in A45557S the road in shade has a red of .80 of its blue and ours had 1.12, on the bridge (A45530) a shaded wall is neutral beside the road and ours was 1.15. The light of the sky keeps 85 percent of its colour, not 60, and light thrown back loses three quarters of its warmth out of doors. Covered walks and porches count as outdoors.
- Edges of shadows on the ground ran in steps of two dots, because each block of four dots shared the mean of its samples. Every dot now takes its own 16, all in one pattern. Leaves, with 5, still share. Sixteen dots in one pattern broke a patch of sun the size of a hand, under the trees of the esplanade, into a rosette. In the soft rim a dot now takes 48; in plain sun or shade the first 16 agree and it stops there.
- `smoke` in `src/parisLight.ts` thickens the air of one photograph. In pc-esplanade-day the far palace sinks back and the sky stays blue. More `haze` had turned the sky grey.
- A47066: the hall stands with its back to the sun and is still nearly as light as the paving on the plate, so its sky is strong and its sun weak.

## Did not work

- Finding the folds of a panel from the bend of its surface and softening only there: finer teeth stayed.
