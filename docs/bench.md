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

## More detail than today

`node tools/proof.mjs scale` ([proof.md](proof.md)) gives everything near a place 4, 9 or 25 times the triangles. Leaves, petals and blades become more and smaller ones, because cut-up leaves would merge again and flatter the renderer.

## The history

`node tools/bench.mjs --add=.test/bench/result --note='What changed'` puts a result into [bench.json](bench.json) and rebuilds the page `bench.html`.

## What the scores can't see

- Full detail is the finest shape we have, chosen as if the eye were four times nearer, with textures two steps sharper. It is not finer than what was modelled.
- The light of the sun and the sky is the same in all three, so a fault there does not show.
- Textures read with `texture()` instead of `texture2D()` in our own shaders keep their usual sharpness.
- A hosted Mac is a slow virtual one. The two versions can be compared, its milliseconds are not Simon's.
