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

The main view split up (3bc4c024, ms of the card for the scene pass alone):

| | Cours | Garden | Esplanade | Map |
|---|---:|---:|---:|---:|
| As it is | 14.2 | 17.3 | 19.8 | 21.1 |
| 1 % of the pixels, the same pieces | 9.9 | 12.3 | 14.0 | 16.4 |
| One sample a pixel instead of four | 12.5 | 14.9 | 16.8 | 17.7 |
| Pieces up to 1 pixel off instead of half | 13.5 | 12.5 | 13.7 | 20.4 |
| Pieces up to 2 pixels off | 13.1 | 10.0 | 10.8 | 19.9 |

So 70 to 80 % is geometry. At the garden and esplanade a whole pixel saves 6 to 7 ms a frame; whether anybody sees it is not measured yet. At the Cours and on the map hardly anything gets simpler with it, because much there is not cut in pieces.

**All times of `core=new` on this page are a little too good.** From abf6c25d to 0577266c, of small shapes that stand in runs only the first copy of up to 64 was drawn: boards, kerbs and boxes were missing. The renderer's owner found it, not our timings, because we had put off comparing the pictures. Compare pictures before believing a time.

## Worked

- `proof.mjs profile` times every pass on the card and names our slowest functions. The main view takes 14 to 21 ms of the card everywhere. On the map the river's mirror takes another 17, whatever its size in pixels.

- Release 31 costs today's renderer 5 to 10 % more than release 30, at all four places. About half a millisecond at the esplanade was the warning about 18 texture units, written for every draw. Three counts both stages together there, so its limit is now that of both.

## Did not work

- The name of a sampler in WebGL's list of uniform kinds: 0x8dc6 to 0x8dc8 are whole numbers, not pictures. A range counted too many.

## Open

- Coming to rest at the Cours keeps our own code busy for 6 seconds.
- Pictures of `?gpu&core=new` against today's on the Mac.

## The first true times, 07:12 UTC

ef4790a6 with every shape in its picture, beside 39b41ab4, two runs: garden 43 to 36 ms, esplanade 53 to 50, Cours 68 to 61, map 104 to 53. The scene pass alone takes 17 to 29 ms of the card. At the esplanade 10.1 of its 16.4 million triangles are flower beds. At the Cours pieces load in every frame and it never comes to rest.

On the way four faults were found only by looking at pictures before timing: missing copies of small shapes, a joined function with two returns, a pass closed while the river still asked the card a question, and walls missing from the sun's shadow. The third blackened every far surface with two lines in the console and nothing else.
