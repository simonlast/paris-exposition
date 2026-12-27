# Architecture

The site is static: TypeScript, Three.js and WebGPU, built by Vite. There is no server. Lengths are metres; x runs east, z runs south, and the bridge is near the origin.

## From the address to the picture

1. `src/app/main.ts` opens the page, reads the view from the address and runs the interface.
2. `src/app/world.ts` makes the renderer, the light, the river and the sky, and asks `src/places/district.ts` and `src/places/architecture.ts` for the fair.
3. Each place has a builder that puts meshes into a kit (`src/kit/kit.ts`), which gathers parts of one finish. Slow shapes come ready-made from the build, unpacked by the workers in `src/loading/workshop`.
4. [Marquetry](../src/marquetry/README.md) takes the finished scene over. It draws every shape from small pieces and lets the graphics card choose among them in each frame.

## Order

A folder may use those below it, never those above. `tests/tidy.test.mjs` holds the exceptions of today, and the list may only shrink.

| Layer | Folder in `src` | Holds |
|---|---|---|
| App | `app` | Page, controls, movement, and `world.ts`, which puts the scene together |
| Archive | `archive` | Comparisons, notes, sources, and the cameras of the photographs in `surveys` |
| Places | `places` | A folder for each building, garden or shop, or for a quarter of the fair. `district.ts` and `architecture.ts` place them |
| Shared parts | `kit`, `plants`, `ground` | What several places use: finishes, signs, flags, furniture, sculpture, planting, paving |
| Drawing | `renderer`, `light`, `loading`, `geometry` | Finishes, sun and sky, the order in which things come, shapes |
| Map | `world` | Where things stand and where one may walk: `places.json`, `model.ts`, `fair.ts` |
| Library | `marquetry` | Draws any scene |

`baked` holds what tools make from the whole fair.

## What is made ahead

- **Committed**: sky light, ground zones, plants and other small bakes. The list is [tools/assets.mjs](../tools/assets.mjs); `npm run bake` shows it.
- **By the build**: ready-made shapes, small pictures, and with `MARQUETRY=1` the pieces of all shapes, their shaders and what the first view needs. The pieces lie at Cloudflare R2 ([where the shapes live](publishing.md#where-the-shapes-live)).
- **On the Mac mini**: the shadow map in `tools/shade`. It goes by the names and contents of the source files, so a changed or moved file of the fair asks for a new one.
