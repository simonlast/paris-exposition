# Shapes out of sight come behind the first view

28 December 2026 · Open the scene faster as detail grows

- **Found:** of 26,471 meshes 18,264 neither show from the entrance nor stand within 100 m, but every visit fetched the heads and simplest pieces of all 6,585 shapes, 14 MB, and took them all in before the door.
- **Now** the first file of the library comes in two halves (`src/marquetry/halves.ts`, `tools/halfFiles.mjs`). The early one has the list of all shapes, and of those that show from the entrance, stand within 100 m or are in the list of the first view all that it had before. The late one has 5.9 of the 14 MB, counted with the shapes of the Mac. The late one fills its gaps. It is asked for once the first view is on the card.
- **Who is late** is counted, not guessed: `tools/coveredPage.js` asks the card for every mesh whether a dot of it passes behind all that hides, in all directions, and `tools/unseenPage.js` finds the shapes that only stand where nothing shows. What travels is always early. Those that throw a shadow on what shows are early as well. Every build on a Mac counts anew.
- **In the renderer** a group is made with all its things, and copies whose shape is a gap join it when the shape comes (`fillIn` in `joined.ts`, `join` in `chooser.ts`). The room on the card is found at the start, as it would otherwise be copied in the middle of a walk.
- Opened in a container with and without the second half, the whole fair had the same 28,065 pieces.
- Leaps, photographs and outlines wait until the gaps are filled. Whoever begins elsewhere than at the gate gets both halves at once.
- `npm run test:renderer -- hard "half of the shapes"` has half of a valley come later, with a house taken out meanwhile. The pictures are those of three.js alone.
