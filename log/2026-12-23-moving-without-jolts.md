# Moving without jolts: walks, fast flights, low flight over the quay

23 December 2026 · Interface

## Worked
- Eight routes walked at 60 frames a second in the code of the scene: entrance to the bridge, bridge to the esplanade, through the Cour des Métiers and out, along the Cours-la-Reine to both ends, the river stairs, the south quay, the Petit Palais. The eye never moves by more than 3 cm in a frame or changes pace by more than 1.2 cm, on steps or off.
- On a fast flight the exposure jumped. `elapsed` in `src/renderer/contact.ts` took more than 4 m in a frame for a cut to another place, and a click on the map flies at up to 900 m a second. A cut is now measured against the time between frames.
- Low flight over the edge of the village quay. In the same test flights, sudden changes of more than 5 cm between two frames fell from 678 to 40, the largest 20 cm.
  - `quayDepth` runs in curves through its grid, not in straight pieces. Its corners tipped the eye.
  - The rolling ground is read from squares of 2 m, blended, so a wall no longer passes the points one by one.
  - Over a wall the height that keeps the eye on its course is searched for outwards. The old loop did not settle where the eye sinks as the height grows. The search costs under 1 ms, because `footing` keeps its last answer.

## Did not work
- Holding the eye at the level of the frame before. It stopped for one frame in the middle of a slope.

## Open
- Coming back over the village quay at about 4 m, some places have no height that fits, and up to 20 cm remains in one frame.
