# The gilded front no longer flickers as one walks up to it

24 December 2026 · Marquetry and the Galerie des boutiques

Simon saw the decoration on top of the Galerie des boutiques flicker on the way towards it.

## Worked

- The new renderer was not the cause: three.js alone flickers the same. There were three causes, and each is common to fine ornament.
  - **Smaller versions of the picture took in the black between the drawings on its sheet**, so the front grew darker with distance. `tools/galerieChart.mjs` now fills the ground round each drawing with its mean tone and no slope.
  - **Small slopes average away.** From afar a surface of a thousand beads was lit as if it were flat and smooth. `meanSlopes` in `src/renderer/slopes.ts` reads from the length of the mean slope how rough the surface is, and lights it accordingly. Any finish with a slope picture can use it.
  - **Each simpler version of the carving had its own tone**, and bay by bay they changed places. Now the carving takes on tone and slopes of the drawing at its place between 14 and 34 m, before the first change at 30 m.
- `npm run check:walkup` holds fifteen distances from 90 to 12 m against the finest version drawn with 25 times the dots, and the change at a step of 5 cm against the true change. Before, the front went from 18 levels too light to 24 too dark between 76 and 62 m, and five distances failed. Now it stays within 4 levels, and the needless change is a third to two thirds smaller. All scrolls, leaves and beads are there as before: looked at 12, 24, 44, 62 and 90 m away.

## Failed

- Millions of numbers returned from a page one by one end the page, and Playwright then calls it a navigation. Pictures go over as text.

## Open

- Beyond some 60 m the shadow of a pier in that test is a solid panel instead of two bars, because the shape that casts it is simplified by how far away the visitor is. The fair keeps its sun's shadows ready-made, so it may not happen there. To check on the Mac.
- It has not been seen in the whole fair on a Mac yet.
- Other fronts with fine ornament and simpler versions: the bridge's candelabra, gilding, sculpture, the park, the Cours.
