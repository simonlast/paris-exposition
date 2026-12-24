# The fair is put together in two thirds of the time

24 December 2026 · Open the scene faster as detail grows

- **Asked.** Simon, 24 December: "its taking a very very long time to load initially. we should optimize that too". The
  Mac mini showed one standstill of about 19 s while the page puts the fair together.
- **Now.** In a cloud container the page's own thread works 27.6 s instead of 40.1 s, with the same scene. About 8 s of
  both are shaders, which a published page has ready.

## Worked

- Profile first, by function and by the stage it stands under. No single place was to blame: most was the same small
  thing done thousands of times.
- Each shader text is taken apart once. 2,448 questions were about 198 different texts: 7.5 s became 0.7 s
  (`src/marquetry/blend.ts`, `reads.ts`).
- The limbs of trees grow in workers while the pictures come (`src/limbs.ts`).
- Boxes, facings and stretches of pictures are read from plain arrays, not through a new vector for each corner.
- Which trees stand deep in a grove is asked of the neighbours in squares of 13 m, not of all trees. One field of pebbles
  serves the three plasters that show it, where it was drawn twice.
- To show that a scene is the same, write down each joined group: its shapes, boxes, counts, lists and shader text. Two
  runs are then compared as text. It found three groups whose empty boxes had changed.

## Did not work

- Changing `src` while a page with cut shapes opens: the shapes no longer fit, and the page starts to cut them all.
- A handed over tool that had never been run: `tools/makeLibrary.mjs` had one name twice. After a change to it, run it.

## Open

- The rest is a long tail: joining 3.4 s, pavilions 6 s, the promenade 2 s in a container. The way out may be to keep the finished lists
  from the build instead of building in the page.
