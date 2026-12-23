# What Marquetry costs on the card and in our own code

23 December 2026 · Renderer · no pull request yet

Guides: [docs/proof.md](../docs/proof.md), [docs/bench.md](../docs/bench.md). Times are from a Mac mini with an M4 Pro, one visit each, in ms a frame. Each version is in [docs/bench/mini.json](../docs/bench/mini.json).

| Attempt | Expected | Happened |
|---|---|---|
| The search for the piece unused for longest stops once it was in vain (daa4a850) | The Cours loses most of its 47 ms of our own code | 158 to 44 ms a frame there, elsewhere no change |
| Bindings and pipelines found by number instead of by a joined text (89982cce) | Half of our own code for each draw | 28.6 to 14.6 ms for 3,000 draws alone. In the scene Cours 44 to 39 ms, map 62 to 58 |
| A mirror that stands still keeps its list (d1c7fe3d) | Less choosing at the Cours and on the map | No difference that one visit can show |
| 37 % fewer pixels, to see what pixels cost | A third off the card's time | Only 6 to 9 % off. Shapes cost the most, not pixels |
| About half the pixels in a frame, the picture built up from the last ones (3bc4c024, `?gpu&share=0.7`) | Large gain at the garden and esplanade | By the line above about 2 ms, so it stays a switch for measuring. Its looks were not judged |

## Worked

- `proof.mjs profile` times every pass on the card and names our slowest functions. The main view takes 14 to 21 ms of the card everywhere. On the map the river's mirror takes another 17, whatever its size in pixels.

- Release 31 costs today's renderer 5 to 10 % more than release 30, at all four places. About half a millisecond at the esplanade was the warning about 18 texture units, written for every draw. Three counts both stages together there, so its limit is now that of both.

## Did not work

- The name of a sampler in WebGL's list of uniform kinds: 0x8dc6 to 0x8dc8 are whole numbers, not pictures. A range counted too many.

## Open

- Which part of the main view is slow: corners, tiny triangles, or four samples a pixel.
- Coming to rest at the Cours keeps our own code busy for 6 seconds.
- Pictures of `?gpu&core=new` against today's on the Mac.
