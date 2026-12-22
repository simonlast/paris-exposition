# Dense geometry: notes for later

Paused on 21 December 2026, before any code was written. Nothing here has been measured or prototyped. It comes from reading main at 8af708a and Three 0.187.

## What the code shows

- All geometry is resident. `world.ts` awaits the assets, builds the district and the street on the main thread, waits for the bridge iron worker, then compiles every material before the first frame.
- Only the bridge iron and lamps are built in a worker (`cast.worker.ts`).
- The 63 MB upload and 64 MB allocation limits are assertions in `tools/geometry.mjs`. They are not hardware limits.
- Existing detail switching covers carved grids and small bulbs (`renderer/detail.ts`). Both densities stay in memory.
- `kit.ts` already groups city parts in 100 m regions, which is a natural unit if building in pieces is ever needed.

## Measure first

`probe` in `world.ts` already times assets, city, street, iron wait, light data and shader preparation. On the combined scene, record those stages, the `assembled` row from `npm run test:geometry`, texture bytes, and whole-frame GPU time. Choose from the result:

- Main-thread construction dominates load: move more builders into workers.
- Shader preparation dominates load: reduce material variants. Streaming geometry would not help.
- Triangles or memory limit the frame: consider the design below.

## Candidate if geometry is the limit

Bake very dense meshes offline into clusters of about 128 triangles with a simplification hierarchy (meshoptimizer). Keep a version accurate to about 1 cm resident, stream finer pages into one fixed-size GPU pool, and draw the clusters whose error is under about a pixel.

- A custom draw can keep existing materials unchanged: leave an `InstancedMesh` at count 0, so Three binds the program and buffers but skips its draw, then issue the multi-draw in `onAfterRender` and `onAfterShadow`. This follows from Three's source and is untested.
- `GLBufferAttribute` lets the pool live only on the GPU, without a second copy in JavaScript memory.
- `BatchedMesh` fits less well. The material hooks read `instanceMatrix`, and sharing a material between batched and instanced meshes makes Three switch programs.
- It suits sculpture and carved ornament. Leaves simplify badly this way and need another method.
- `tools/geometry.mjs` reads CPU arrays and the offline light bakes build the district, so both would need to know about pooled meshes.
