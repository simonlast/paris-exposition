# The renderer's benchmark

Simon, 22 December 2026: pick a number of places in the simulation, and draw them "very fast and also high quality, as close as possible to if you were rendering everything in full detail all the time." The scene in them may change as it gets better, which tests the renderer by itself. So every run draws the same scene twice, as today and with Marquetry, the new renderer core (`?core=new`), and holds both against full detail of that same scene.

    node tools/bench.mjs                  the current commit, without a Mac
    node tools/bench.mjs 2afa05e1 --gpu   everything, on a Mac

On a hosted Mac: the workflow "Performance on a Mac GPU" with `proof` set to `bench` and `new` to a commit. It keeps two jobs apart, `--part=looks` and `--part=speed`, because both together do not fit.

## The two scores

Climb on both. They are never mixed into one, so a gain in one can't hide a loss in the other.

- **Speed**: the usual frame, as the typical ratio over all places, and the slow frames while moving. The longest single frame shows freezes, which neither of them does. Frames in a row are what a visitor gets: our own code and the card then work side by side. `--part=scale` measures the usual frame again with nine times the triangles.
- **Closeness**: how far the worst patch of a picture is from full detail, as the mean over all places. Beside it, flicker.

Opening time, memory, triangles and our own code are shown so that they can't get worse unseen. An attempt is better when one score improves and nothing else gets worse than its noise.

## The places

`places` in [views.mjs](../tools/proof/views.mjs): trees over the Cours-la-Reine, thin chairs in the garden, planting on the esplanade, a flower bed at arm's length and from the road, a pergola with climbers, the crossing, a relief up close, shop glass, a room in the Italian pavilion, the river and the map. Three walks and three flights join them.

Four more change with every commit: three cameras of photographs and one spot in the air. Nobody can tune for them.

## The quick version

Five places, small pictures, no Mac. It says how close the pictures are, how many triangles and draws a frame takes, and how long our own code runs, but nothing about the time on a graphics card. The first run for a scene also draws full detail, which is most of the wait. It stays in `.test/proof/bench-<scene>` until something other than `src/renderer` changes. Its numbers cannot be compared with those of a Mac run.

## The short one, to climb on

`--part=short` on a Mac: esplanade, garden, Cours-la-Reine and the map, and the flight that rises to it. First the speed of both, ten minutes, then today's pictures beside the new ones. The full benchmark still decides what ships.

Every run on a Mac hands out what it has after about 6, 9, 12, 16 and 21 minutes, and then less often, as artifacts `so-far-1` and on. The log in them has a line for each place as soon as it is timed.

## More detail than today

`node tools/proof.mjs scale` ([proof.md](proof.md)) gives everything near a place 4, 9 or 25 times the triangles. Leaves, petals and blades become more and smaller ones, because cut-up leaves would merge again and flatter the renderer.

## Tries on their own

Not a run over the places, so not in the history.

**The card chooses the pieces (WebGPU), 22 December 2026.** `node tools/cardTrial.mjs`, a field of plants on a hosted Mac (macos-26, run 51174765041). Both ways draw the same picture but for 0.39 % of the pixels, counted in software.

| Plants                 | Way    | Our own code, ms | Whole frame, ms | Slowest, ms |
| ---------------------- | ------ | ---------------- | --------------- | ----------- |
| 7,120, moving          | WebGL  | 3.3              | 14.4            | 374.8       |
|                        | WebGPU | 0.1              | 7.1             | 8.0         |
| 7,120, standing still  | WebGL  | 1.2              | 10.2            | 14.7        |
|                        | WebGPU | 0.1              | 6.7             | 7.3         |
| 28,480, moving         | WebGL  | 12.7             | 40.5            | 84.2        |
|                        | WebGPU | 0.1              | 18.3            | 45.2        |
| 28,480, standing still | WebGL  | 4.2              | 25.7            | 53.2        |
|                        | WebGPU | 0.1              | 18.5            | 36.7        |

Once more on another Mac (macos-15, run 51182044919), with room for ten times the plants:

| Plants                              | Way    | Our own code, ms | Whole frame, ms | Slowest, ms |
| ----------------------------------- | ------ | ---------------- | --------------- | ----------- |
| 7,120, moving                       | WebGL  | 4.4              | 17.0            | 79.7        |
|                                     | WebGPU | 0.1              | 7.1             | 14.6        |
| 7,120, standing still               | WebGL  |                  | 10.9            |             |
|                                     | WebGPU |                  | 7.3             |             |
| 28,480, moving                      | WebGL  | 13.4             | 41.8            | 75.6        |
|                                     | WebGPU | 0.2              | 19.4            | 64.9        |
| 28,480, standing still              | WebGL  |                  | 25.9            |             |
|                                     | WebGPU |                  | 18.7            |             |
| Ten times the first, moving         | WebGL  | 30.6             | 96.6            | 175.8       |
|                                     | WebGPU | 0.1              | 46.5            | 82.8        |
| Ten times the first, standing still | WebGL  | 16.8             | 71.8            |             |
|                                     | WebGPU | 0.2              | 42.9            |             |

At ten times the plants both draw 27 to 28 million triangles. So the card's own time still grows with the triangles, and the next gains are fewer of them: those behind others, and those in shadows. A run on macos-15 at the first commit failed, and its log is gone. One Mac and one run each, so the ratio counts and not the milliseconds.

## When Marquetry becomes the default

Simon, 23 December 2026: "Once the render is shown to fully work and it's clearly faster than the old one, we should go ahead and ship it. But then we should keep hill climbing." These bars were written before the first real numbers of the version where the card chooses the pieces. Loosen one only in writing, with the reason. All of them have to hold for the same commit.

**Fully works**

1. Closeness to full detail, at all 20 places: no worst patch more than 0.01 further off than today's, and the mean over all places no worse.
2. Movement: on all six walks and flights no more flicker than today, and no shape that visibly jumps where today's does not. A fast rise from the ground leaves no trace of earlier frames: Simon noticed smearing there on 23 December. Each frame has to be clean by itself, and blending in earlier ones is only a light finish that nobody can notice.
3. Every comparison photograph drawn both ways (`proof.mjs twins --photos=`), each view settled first. Every sheet where a patch differs by more than 0.02 goes to a blind judge, who may not find a loss in any. The set has to include foliage, water and its mirror, shop glass, stained glass, interiors, statues, lettering and the view straight down.
4. No warning from the card at any of them. One refused pipeline blackens the whole frame.
5. The checks of a release pass with it switched on: walking, the archive, resizing, a hidden page that comes back.
6. When the card is lost, Marquetry starts again by itself where the visitor stood. A browser without WebGPU shows a short, plain message. There is no fallback to today's renderer, since old devices don't matter here.

**Clearly faster**, from at least eight visits a side on two hosted Macs

7. The usual frame, frames in a row: at most 0.8 of today's as the typical ratio over all places, with the whole 95 % range below 0.9.
8. No single place slower: no ratio above 1.05, unless its range includes 1 and a second run brings it below.
9. No new hitches: on each walk and flight the slow frames and the longest frame are no longer than today's.
10. Opening time and memory, the page and the card together: no more than 1.05 of today's.

A bar that is missed is named with its number.

Then the old renderer goes. Simon, 23 December 2026: "once it's fully validated, we could just drop the old renderer completely and just focus on making the new one the single path." Two things have to stay possible without it:

- **Time against the old one.** The last commit that holds both gets the tag line `last with both` in [bench.json](bench.json). Milliseconds of hosted Macs can't be carried from one machine to another, so later runs draw that commit beside the new one, on the same Mac. Its timings and pictures are kept as well.
- **Full detail.** Today the slow reference is drawn by the old renderer. Before it goes, Marquetry needs a way to draw everything at its finest, nothing left out or simplified, and that has to match the old reference at every place.

After it ships, [the log](history/log/2026-12-22-proof-of-the-renderer.md) keeps a ranked list of what costs most, from `proof.mjs cost`, and the next attempt takes the first line.

## The history

`node tools/bench.mjs --add=.test/bench/result --note='What changed'` puts a result into [bench.json](bench.json) and rebuilds the page `bench.html`.

## What the scores can't see

- Full detail is the finest shape we have, chosen as if the eye were four times nearer, with textures two steps sharper. It is not finer than what was modelled.
- The light of the sun and the sky is the same in all three, so a fault there does not show.
- Textures read with `texture()` instead of `texture2D()` in our own shaders keep their usual sharpness.
- A hosted Mac is a slow virtual one. The two versions can be compared, its milliseconds are not Simon's.
