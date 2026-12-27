# The place at the Pont des Invalides has kerbs, islands, lamps, rails and trees

22 December 2026 · Outside the fence, view 6 of the views out of the fair · branch claude/project-thread-vrdir4

## Worked
- Solving the camera of the slanted air photograph A-144_0024 with `tools/placeCamera.py` on the fins of our own gate, to 5 pixels. Laid flat, the photograph shows every kerb, island, lamp, tram track and crown of the square.
- Plan IX for the south kerb and the seven trees on the low quay, the air photograph for everything north of them.
- Drawing the tram tracks in the ground itself (`squareRailsGLSL` in `src/ground/layout.ts`), so they cost no shapes.

## Did not work
- One tree stood on the cobbles. Laid beside the slanted photograph, the crowns end one tree earlier, so it is out.
- A thin dark wedge lay in the road: the low quay follows its plate, the bank follows the river, and a gap opened between them. A sheet below closes it (`src/albert/lowQuay.ts`).
- Rows of trees read from the middle of the crowns. They landed too far north, over the footway of the houses. The gaps between the crowns, where the ground shows, gave the true rows.
- The south kerb from the air photograph alone, which was 4 to 6 m off under the trees.

## Open
- Nothing at eye level is photographed. The lamps are the city's own patterns, scaled to the lengths of their shadows. Tram stops, kiosks and signs are left out.
- Rails and kerbs stop at the edge of the ground chart, x -310.
