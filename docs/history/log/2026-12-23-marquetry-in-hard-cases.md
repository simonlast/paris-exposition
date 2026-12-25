# Marquetry in hard cases, on a scene that is not the fair

23 December 2026 · Interface, with the renderer

## Worked

- `examples/marquetry/`: a made-up valley with hills, houses of single stones and tiles, trees, shrubs, grass, glass, a mill that turns and a crowd that walks. It has its own page and is the same on every visit.
- `npm run check:hard` draws it with Marquetry and with three.js alone and compares the pictures: things added while others are still cut, 6,000 figures that move, objects added, moved and removed in every frame, windows of any size, a pause, a lost card. All within 0.2 % of the pixels, in software.
- `tests/marquetry/general.test.mjs` fails if the library takes anything from outside its folder or knows a name of the fair.
- The door, `joined.ts`, stands in the library now. What the fair has settled is handed over in `src/renderer/joined.ts`: the height that detail is chosen for, the visitor's camera, the layer of the sun and three names of attributes.
- `remove(object)` takes things out again and frees their room. Before, what left the scene went on being drawn. `end()` gives the whole scene back, so it can be joined again after a lost card.
- With too little room the store passed over a step that had just been freed. Mended, a view with a third of the room it needs rests after 600 frames instead of more than 900, with 2.8 instead of 3.2 % of the pixels off.

## Did not work

- Drawing the test frames as fast as the page allows. The card in software falls hundreds of frames behind and its answers come seconds late, which looks like pieces that never arrive. The test waits for the card in every frame.
- Making everything coarser by large steps when the store is full. It rests sooner, but overshoots and looks worse. The lead's smaller steps stayed, until [both were replaced](2026-12-23-marquetry-little-room.md).

## Open

- Things that move or come later are drawn whole, not in pieces.
- Nothing here is timed on a real card.
