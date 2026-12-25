# What stands there after a quick turn

24 December 2026 · Renderer, trees

The Mac mini compared turns of the next release with the live one, frame by frame, and found two steps back.

## Worked

- **The dome of the Invalides was a crumpled lump with a torn drum** until its finer steps had come. Seen again here in 20
  seconds by cutting that one shape and drawing its rough steps beside the whole. One of the ways to simplify, gathering
  corners in cells, had to keep the edge towards its neighbours, but could move the edges at which a shape is open. The dome
  is open shells laid against each other, so gaps opened between them. Now no edge may move (`sameEdge` in
  `src/marquetry/cut.ts`).
- In the Invalides, the ministry on the quay, the Eiffel Tower, the Trocadéro and the Palais Bourbon the roughest steps now
  hold their form better than those of the live version. 84 other shapes, against the live version: at 30 cm allowed error
  41,087 instead of 46,772 triangles with the light off by 41.8 instead of 46.8, at 1 m 21,955 instead of 24,259.
  Against the version that tore, 15 and 39 % more triangles at these errors, and none at fine ones.
- **The nearest tree on the Cours had no trunk for up to two seconds.** `src/treeCrown.ts` lists only trees in the picture, so
  nobody asked for the wood of one behind the visitor, and its roughest step is a mere twist. The wood of trees within 30 m is
  now listed on every side (`besideAt` in `src/foliage.ts`). The card leaves out what is out of the picture.
- `tests/roughDome.test.mjs` looks out from the axis of the dome and finds no gap in the rough steps. Before, it did.

- `tests/trunksBeside.test.mjs` asks for the wood of a tree beside the visitor before and after a turn.

## Did not work

- Telling the error of the gathered steps more strictly, from both shapes and also between their corners: the drum still tore,
  only a little later.
- Leaving that way out altogether: as good for the dome, but no better, and other shapes lose a way that suits them.
- Rings with columns made up for a test: old and new both held. Only the real monument shows the fault.
