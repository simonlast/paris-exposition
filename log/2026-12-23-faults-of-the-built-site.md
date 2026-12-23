# Faults that only the built site shows

New renderer, seen on the Mac mini in e49ca8510 and never on a development page. The built site
gets its shapes from files and without their numbers, and a development page makes them itself.

## Worked

- **Blurred pictures.** Sèvres' mosaic stayed blurred for ever. A large picture first comes small, and
  `stretches` in `src/renderer/keep.ts` finds out from a shape how finely the picture lies on it. A
  shape without its numbers gave an empty answer, which meant "nobody can see it". The proof thread
  found the same at the same time. Now the answer is worked out when the shapes are cut and travels
  with them (`laid` in `src/workshop/pack.ts`). If it is missing, the picture comes in full.
- **Shaders for a first visit.** `src/shaders.json` was meant to hold all translated shaders and was
  empty, so every visitor's browser translated them all. The page that draws the large shadow map
  when the site is built opens the whole fair anyway, so `tools/makeShade.mjs` now keeps its shaders too.
  They are made again when a shape or the translator changes.

- **Dark water, lily pads and panes.** The water's finish has a list of four single numbers
  (`mirrorLevel`), added with the true mirrors of the pools. In WGSL such a list lies close, 4 bytes
  each, and in a block of WebGL each takes 16. `src/marquetry/glsl.ts` counted as WebGL does, so
  everything behind the list was read from the wrong place: the strength of the sky, gloss and
  colour. A struct whose size is no multiple of 16 did the same. Now it counts as WGSL does, and
  `npm run check:webgpu` draws a finish with such lists. The proof thread found it by painting each
  number onto the picture, with the old and the new renderer side by side.
- That way to lay out numbers needs `uniform_buffer_standard_layout`. A browser with WebGPU but without it
  gets the old renderer while that is there, and the plain message afterwards.

- **The large shadow map was missing in every site built anew.** Since it asks for nothing while its
  files come (6ac246614), the step that draws it at build found no view for it and ended at once, with
  "0 squares". Older sites had kept theirs. So each visitor drew the map from the shapes of the whole
  fair. Now `partOf` tells that a view is still to come, and a build without a square fails.

- **All black after equal layouts were shared.** `againOn` kept one group of numbers for each layout. Once
  programs with blocks of other sizes shared one, the card refused the whole pass. Groups are kept by
  program again, and `npm run check:webgpu` draws two such finishes. The map of the sun made meanwhile
  was wrong too, without a word, so `tools/makeShade.mjs` now stops when the card refuses anything
  (`wrong` of `glOver`).

## Did not work

- The late shader of the sky's light (log/2026-12-23-light-of-the-sky.md) was a real fault, but not the
  cause of the dark water. A tower that was right in a small scene was taken for proof.

## Good to know

- `npm run shaders` and `src/shaders.json` are gone.

## The large shadow map on Linux

- **Worked.** Without a graphics card the map asked for a list of over a gigabyte in one piece and got none. Long
  lists now grow by a quarter and stay below that. Squares in the middle of the fair were also drawn after eight tries,
  whether or not their shapes had come, which is right for a visitor and wrong for a file that all of them get.
  At build each square now waits for all it lacks, and says so if something is still missing.
- To compare two maps, compare the sizes of their squares: on another card they differ by 1 or 2 %, and a square
  that lacks shapes by 5 to 40 %.
