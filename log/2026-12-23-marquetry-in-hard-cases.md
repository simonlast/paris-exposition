# Marquetry in hard cases, on a scene that is not the fair

23 December 2026 · Interface, with the renderer

## Worked

- `examples/marquetry/`: a made-up valley with hills, houses of single stones and tiles, trees, shrubs, grass, glass, a mill that turns and a crowd that walks. It has its own page and is the same on every visit.
- `npm run check:hard` draws it with Marquetry and with three.js alone and compares the pictures: things added while others are still cut, 6,000 figures that move, objects added, moved and removed in every frame, windows of any size, a pause, a lost card. All within 0.2 % of the pixels, in software.
- `tests/marquetry/general.test.mjs` fails if the library takes anything from outside its folder or knows a name of the fair. It also lists the five things that still tie `joined.ts` to the fair. That list may only become shorter.
- The room that the store thought was in use left out what a drawn step stands on, so with too little room it asked for pieces for ever. Mended in the store.

## Did not work

- Drawing the test frames as fast as the page allows. The card in software falls hundreds of frames behind and its answers come seconds late, which looks like pieces that never arrive. The test waits for the card in every frame.

## Open

- Nothing can be taken out again and give back its room.
- After a lost card the scene has to be built anew before it can be joined again.
