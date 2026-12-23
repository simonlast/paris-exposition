# Moving without jolts, and hedges that stop a visitor

23 December 2026 · Interface

## Worked

- Eight routes walked at 60 frames a second in the code of the scene: entrance to the bridge, bridge to the esplanade, through the Cour des Métiers and out, along the Cours-la-Reine to both ends, the river stairs, the south quay, the Petit Palais. The eye never moves by more than 3 cm in a frame or changes pace by more than 1.2 cm, on steps or off.
- On a fast flight the exposure jumped. `elapsed` in `src/renderer/contact.ts` took more than 4 m in a frame for a cut to another place, and a click on the map flies at up to 900 m a second. A cut is now measured against the time between frames.
- Low flight over the edge of the village quay. In the same test flights, sudden changes of more than 5 cm between two frames fell from 678 to 40, the largest 20 cm.
  - `quayDepth` runs in curves through its grid, not in straight pieces. Its corners tipped the eye.
  - The rolling ground is read from squares of 2 m, blended, so a wall no longer passes the points one by one.
  - Over a wall the height that keeps the eye on its course is searched for outwards. The old loop did not settle where the eye sinks as the height grows. The search costs under 1 ms, because `footing` keeps its last answer.
- Hedges and shrubs off the lawns stop a visitor. `shrubs` in `tools/solidMap.mjs` takes every sown plant that stands higher than a hip and closes the inner half of its spread. Heights come from the drawn patterns, so a new species needs no entry. About 1,730 m² of the map closed, 410 m² of which one could walk on before, as on the low quay, where one stood inside the bushes.
  - A walk over the whole fair on squares of 25 cm shows one part cut off: the yard behind the screen of shrubs at the far western end.
  - A click on the low quay walks round what stands there. `lowerWay` had not asked about solid things.
- Looked at: about 70 frames along the routes, and a rise from the entrance and a landing, every tenth of a second. The light follows the view, and nothing comes in late.

## Did not work

- Holding the eye at the level of the frame before. It stopped for one frame in the middle of a slope.

## Open

- Coming back over the village quay at about 4 m, some places have no height that fits, and up to 20 cm remains in one frame.
- Branches at eye level over the main walks, sent to the trees thread: (182, -99), (270, -108), (224, -104) and (-264, -43).
