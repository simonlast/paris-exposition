# Draws that can't show anything are left out

The card alone decides what of each group of shapes is drawn, so the page made one draw for every group in every picture, two where small triangles go by their corners, and two more for the step before. Most of them turn out empty: at Moser's garden 1,236 of 1,430 draws of the main picture.

An empty draw isn't free. The Mac mini's replays of three places in two ways (one colour, eight rows, so nothing but corners and draws) fit one line: 0.5 ms, 0.34 ms for a million triangles and 0.74 ms for a thousand draws, within 0.1 ms at all six.

Half of the 623 groups the eye can see reach no farther than 6 m. So `reach.ts` keeps a box around the copies of each group, and what lies outside the edges of a view isn't written into the kept draws (`play` in `again.ts`). By count that leaves out 583 of 623 groups at the Cour des Métiers, 410 in flight, 318 at Moser, 224 in the glide and 142 at the entrance.

- When a group comes into view, only the few that share its part are written down again, in that very picture. Nothing is ever late.
- What went out of view stays written down until its part has its turn, so an eye that looks back and forth costs nothing.
- Mirrors and shadow maps go by the edges of their own views. Near and far don't count, as shadows are thrown from there.
- `renderProbe.empties = true` draws all of them again, to compare.

Still drawn for nothing: groups in view that stand behind something.
