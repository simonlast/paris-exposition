# Loading and speed

How it works is in [ENGINE.md](../ENGINE.md), and the speed check in [PERF.md](../PERF.md). This page has the findings that change how you build.

## Where the wait comes from

On GitHub's virtual Mac, which is slower than a real one, at 100 Mbit/s (release 17, `node tools/opening.mjs --gpu`): the word Enter appears after 93 s on a first visit and 46 to 51 s on later ones.

| Seconds | First visit | Later |
|---|---|---|
| Files | 12 | 6 |
| Shapes from the workers | 6 | 6 to 9 |
| Building the rest | 4 | 4 |
| Joining | 7 | 6 |
| Shaders | 33 | 2 |
| First picture, which sends everything to the card | 30 | 21 |

The ready-made shapes and sending in parts came after this measurement. The goal is about 2 s in all.

## What to do when building

- Every new shader variant costs load time, about 46 ms each on that machine. Prefer attributes and uniforms to new variants.
- A new render target that draws the city should use `src/renderer/viewTarget.ts`, so that it shares the main view's setup.
- Put slow shapes inside the function given to `relief()`, so that the build makes them ahead and visitors only unpack them. Do not fetch files in there. Load them first.
- Put any other slow builder through `made()` in `src/workshop/made.ts`, with a key that names all it depends on. `npm run check:ready` compares every part of the fair with and without the files. A megabyte costs a visitor 80 ms, so leave out what is large and quickly made.
- Do not read an attribute with `getX` or `fromBufferAttribute` in a loop over a whole shape. Use `boxOf` and `plainNumbers` in `src/geometry/numbers.ts`, about ten times faster with the same result.
- Load pictures through `Pictures` in `src/renderer/pictures.ts`, and other public files through `file()` in `src/files.ts`.
- A picture that arrives late must ask for another frame, or a still view stays blank.
- Draw shadows through `castShadows` in `src/renderer/cast.ts`, never by rendering the scene for a camera that sees nothing: that sends every picture to the card.
- What only shows from close by can come after opening, if a lighter version stands in until then and the change happens out of sight. Plants do this: see `openWithoutFinePlants` in `src/bedding.ts`. So do statues: see `lateStatues` in `src/sculpture.ts`. A new statue needs nothing for it.
- Changing static geometry, or how it is stored, needs `npm run shelter`.

- A thing in great numbers should be a `Crowd` of small clusters (`src/renderer/crowd.ts`), and a batch should stay compact, so that walls can hide it. See "What walls hide" in ENGINE.md.
- Share finishes. Fixed parts with one finish are drawn in one call, however many there are. See "Joined drawing" in ENGINE.md for the few things a mesh must tell the renderer.

## Limits

- 28 ms a frame as estimated by `perf:check`, for 30 frames per second.
- 600 MB of geometry. That is a guard and not a limit of the device, so do not thin visible detail to fit under it.
- Loading no more than four times as long as M95.
- The first visit downloads about 175 MB before the first picture (22 December 2026), 89 MB of them ready-made shapes. Everything new that is far from the main gate adds to that wait.

## Judging it

- Containers share four cores and hide gains from background work. Judge loading with the "Performance on a Mac GPU" workflow. A push to main cancels a run in progress there, but not one started on a branch. When starting it by hand, `measure` can be set to only the shaders, the passes of a frame or the steps of the first view.
- The browser pane in the Claude desktop app is capped near 30 frames per second, so it cannot show headroom.
- The host lets a browser keep any file for four hours. Everything in `public/` except the photographs therefore gets an address that changes with its contents (`vite.config.mjs`). Ask for it through `file()` in `src/files.ts` or through `Pictures`, never by its plain name.
- Before publishing, run `npm run test:stale <last release>` on the build. It opens the site as someone who still holds the last release's files.
- To share a new release, link it as `?v=<commit>`. Older cached copies may last a few hours.
