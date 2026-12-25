# Contact shading without the woven dots

22 December 2026 · Light

Four critics who walked release 9 all named the same fault: a fine woven pattern of dots on shaded walls, plinths and statues, in about 45 of 155 views.

## Worked

- Cause: each pixel turned its few contact samples by a fixed noise pattern, and the result went straight into the picture.
- Now contact is drawn to its own target. The final pass averages each block of four by four, in which all 16 turns occur once. A pixel off the plane of this one stays out of the average, so leaves, ironwork and wall edges get no halo.
- The plane test uses one over the depth, which is linear across the screen on any flat face. A plain depth test would fail on ground seen at a low angle.
- Samples per pixel went from 26 to 16, because the average makes up for them.
- Checked: seven views before and after, and one 4 cm step sideways. The mean brightness changes by less than 0.1%. In software the contact pass took 119 ms before and 112 ms after, on average over three views timed twice.
- `npm run perf:check` against the commit before: +0.3 ms on the esplanade, between -0.3 and +0.4 ms on the avenue, river, garden, Cours and Delza views.

## Open

- A very thin dotted line at the foot of the river wall is a different fault. It comes from two sheets of ground that meet there.
