# Loading and speed

How it works is in [ENGINE.md](../ENGINE.md), and the speed check in [PERF.md](../PERF.md). This page has the findings that change how you build.

## Where the wait comes from

On GitHub's virtual Mac, which is slower than a real one: about 7 s to prepare the scene, then about 9 s of one-time graphics setup for the first view. A brand-new browser adds about 22 s of shader compiling. Drawing the same view again takes 0.2 s. The goal is about 2 s in all.

## What to do when building

- Every new shader variant costs load time, about 46 ms each on that machine. Prefer attributes and uniforms to new variants.
- A new render target that draws the city should use `src/renderer/viewTarget.ts`, so that it shares the main view's setup.
- Put slow shapes inside the function given to `relief()`, so that the build makes them ahead and visitors only unpack them. Do not fetch files in there. Load them first.
- Do not read an attribute with `getX` or `fromBufferAttribute` in a loop over a whole shape. Use `boxOf` and `plainNumbers` in `src/geometry/numbers.ts`, about ten times faster with the same result.
- Load pictures through `Pictures` in `src/renderer/pictures.ts`, and other public files through `file()` in `src/files.ts`.
- A picture that arrives late must ask for another frame, or a still view stays blank.
- Changing static geometry, or how it is stored, needs `npm run shelter`.

- A thing in great numbers should be a `Crowd` of small clusters (`src/renderer/crowd.ts`), and a batch should stay compact, so that walls can hide it. See "What walls hide" in ENGINE.md.
- Share finishes. Fixed parts with one finish are drawn in one call, however many there are. See "Joined drawing" in ENGINE.md for the few things a mesh must tell the renderer.

## Limits

- 28 ms a frame as estimated by `perf:check`, for 30 frames per second.
- 600 MB of geometry. That is a guard and not a limit of the device, so do not thin visible detail to fit under it.
- Loading no more than four times as long as M95.
- The first visit downloads about 113 MB before the first picture (22 December 2026): 80 MB of pictures and data, and 33 MB of ready-made shapes. Everything new that is far from the main gate adds to that wait.

## Judging it

- Containers share four cores and hide gains from background work. Judge loading with the "Performance on a Mac GPU" workflow. A push to main cancels a run in progress there, but not one started on a branch. When starting it by hand, `measure` can be set to only the shaders, the passes of a frame or the steps of the first view.
- The browser pane in the Claude desktop app is capped near 30 frames per second, so it cannot show headroom.
- The host lets a browser keep any file for four hours. Everything in `public/` except the photographs therefore gets an address that changes with its contents (`vite.config.mjs`). Ask for it through `file()` in `src/files.ts` or through `Pictures`, never by its plain name.
- Before publishing, run `npm run test:stale <last release>` on the build. It opens the site as someone who still holds the last release's files.
- To share a new release, link it as `?v=<commit>`. Older cached copies may last a few hours.
