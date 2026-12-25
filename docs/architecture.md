# Architecture

The site is static: TypeScript, Three.js and WebGPU, built by Vite. There is no server. Lengths are metres; x runs east, z runs south, and the bridge is near the origin.

## From the address to the picture

1. `src/main.ts` opens the page, reads the view from the address and runs the interface.
2. `src/world.ts` makes the renderer, the light, the river and the sky, and asks `district.ts` and `architecture.ts` for the fair.
3. Each place has a builder that puts meshes into a kit (`src/kit.ts`), which gathers parts of one finish. Slow shapes come ready-made from the build, unpacked by the workers in `src/workshop`.
4. [Marquetry](../src/marquetry/README.md) takes the finished scene over. It draws every shape from small pieces and lets the graphics card choose among them in each frame.

## Order

A folder may use those below it, never those above. `tests/tidy.test.mjs` holds the exceptions of today, and the list may only shrink.

| Layer | Holds | In `src` today |
|---|---|---|
| App | Page, controls, archive, comparisons | `main.ts`, `shell.ts`, `pair.ts`, `controls.ts`, `scoring`, `sources` |
| Scene | Puts everything together | `world.ts`, `district.ts`, `architecture.ts` |
| Places | One building, garden or shop each | `cours`, `south`, `italy`, `outer`, `albert`, `gates`, …, and many files still loose |
| Shared parts | Used by several places | `kit.ts`, `signs`, `flags`, `life`, `ground`, `foliage.ts`, `bedding.ts` |
| Drawing | Light, water, finishes, order of loading | `renderer`, `workshop`, `geometry` |
| Map | Where things stand, where one may walk | `places.json`, `model.ts`, `fair.ts` |
| Library | Draws any scene | `marquetry` |

[Britain](../src/places/britain/index.ts) shows how a place looks in its folder. The other loose files follow in one step. Until then, put new files into the folder of their place.

## What is made ahead

- **Committed**: sky light, ground zones, plants and other small bakes. The list is [tools/assets.mjs](../tools/assets.mjs); `npm run bake` shows it.
- **By the build**: ready-made shapes, small pictures, and with `MARQUETRY=1` the pieces of all shapes, their shaders and what the first view needs. The pieces lie at Cloudflare R2 ([where the shapes live](publishing.md#where-the-shapes-live)).
- **On the Mac mini**: the shadow map in `tools/shade`. It goes by the names and contents of the source files, so a changed or moved file of the fair asks for a new one.
