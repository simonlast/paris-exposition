# Rendering Paris 1925

We want detailed streets at walking height, continuous flight across the grounds and the ability to crop a historical lens without losing the relief. The first measured scene is [DELZA](https://simonlast.org/paris-exposition/#1,11.25,-2.8,1.72,0,4,0,-1,explore). The exhibition is currently resident in memory. This version controls how much geometry is drawn. It still constructs the whole world on startup.

## Reproduce a change

Use Node 24, Chrome and `npm ci`. Run the following from the root.

| Command | What to inspect |
| --- | --- |
| `npm run daylight` | After changing DELZA geometry, its surroundings or the integration algorithm, regenerate and commit the visibility field. Requires WebGL 2 and floating point render targets. |
| `npm run check` | Build, unit tests, geometry fingerprint, then the desktop and emulated touch walk. This runs before Pages deploys. |
| `npm run compare -- --details` | Review the fixed A45530 lens and full-resolution subframes. See [image and material sources](research/bridge.md). |
| `npm run test:reflections` | After building, strafe past the shop. Compare projected patches of both panes with the enamel. Inspect the PNGs in `.test/`. |
| `npm run test:weather` | After building, take fixed-eye screenshots and measure moving sky against the stationary road. Check reduced motion and plate stability, then inspect `.test/summer/`. |
| `npm run perf` | Build and run an instrumented 11 m approach from the passage. A budget violation exits with a failure. Inspect `.test/performance.json` before the next run overwrites it. |
| `npm run bench` | Check four routes on the published site without the GPU probe. Set SITE_URL to benchmark a local server. |

To repeat the instrumented walk against a release, use `SITE_URL="https://simonlast.org/paris-exposition/?v=$(git rev-parse --short=12 HEAD)" node tests/performance.mjs`. The test checks the shared camera link for movement and the requested revision. Close other GPU workloads and run several times on the same machine. Inspect outliers as well as medians. A contact pass or a reflection can regress even while the browser remains at its refresh limit.

## What gets drawn

[world.ts](src/world.ts) owns the eye, light state and order of passes. [street.ts](src/street.ts) places instances in metres. Keep new shop descriptions there or in their own model files. The reusable parts in [src/renderer](src/renderer/) have no photo IDs, DOM controls or shop coordinates.

* The city groups instances in 100 m regions. Dense repeats on the bridge use 18 m runs so a batch outside the view can be culled. Other materials keep their original batches. Smaller runs can raise draw calls, so measure both. [MDN's WebGL guidance](https://developer.mozilla.org/en-US/docs/Web/API/WebGL_API/WebGL_best_practices) explains the costs of many small draws and synchronous queries.
* [detail.ts](src/renderer/detail.ts) compares a fine rectangular relief with its reduced triangles at the original vertices. It scales the deviation by instance size, then estimates pixels from the projection, buffer height and nearest depth of the batch bounds. The large mesh switches down below 0.8 px and returns at 1 px. Tiny bulbs use an estimated deviation. This is a selection heuristic. A new topology needs its own error measurement and images around the transition.
* The main camera sees layers 0 through 3 for city, two rows and glass. Secondary cameras see the city and selected rows on 4 and 5. Mirrors use coarser relief and bulb geometry, sharing transforms. The sign, letters, tassels and door keep their geometry. The upper pane projects a mirror from the moving eye, while the curved window and polished metal reuse a local cube capture. Glass never sees itself. Expensive secondary views are reused when their inputs stay fixed.
* [contact.ts](src/renderer/contact.ts) resolves the near-street colour and depth, reconstructs view-space positions through the real lens, samples 12 nearby depths and compresses highlights. It can miss occluders outside the frame. Measure the cost of multisample resolve and full-screen reads before adding more buffers, particularly on [tile-based GPUs](https://developer.apple.com/videos/play/wwdc2020/10632/).

## Sky, air and ground

[parisLight.ts](src/parisLight.ts) selects a date, UTC hour and sky conditions for each camera. [sky.ts](src/renderer/sky.ts) calculates the solar direction and aligns the 6144 × 1536 upper hemisphere. The moving layer uses a slow, closed eight-minute path at an implied height, with displacement decreasing near the horizon and solar disk. The sun stays at the chosen hour. This is an animated photographic sky. It does not simulate evolving clouds or their shadows. The small light probe stays fixed. Cached window reflections refresh on viewpoint or lighting changes.

[air.ts](src/renderer/air.ts) attenuates contrast along the view ray in linear light. The sky, opaque materials and river share the same horizon colour. The sun also drives highlights on ripples. The [weather study](research/bridge.md) distinguishes calculations from artistic decisions.

[ground.ts](src/ground.ts) constructs separate profiles for the road and footways. The walking view adds layer 6 for the dense profile and embedded aggregate. Reflection cameras add layer 7 with a coarse version of the same profiles. The 280 rounded curb stones are visible to both. Ground shading in [mineral.ts](src/renderer/mineral.ts) uses world metres. Run `npm test` to compare grain heights with ray intersections on the triangulated road.

## Lighting a static facade

The [SIGGRAPH 2025 idTech lighting talk](https://advances.realtimerendering.com/s2025/content/SOUSA_SIGGRAPH_2025_Final.pdf) describes the transition from precomputed lighting to dynamic global illumination. Here the geometry is static and the camera moves. We can integrate visibility offline and change the direct sun at runtime.

1. [shopField.ts](src/shopField.ts) specifies the volume, ground and receiver group. [surfaces.ts](src/renderer/surfaces.ts) gives scaled unit castings enough samples across the face and a small edge radius. Receiver batches own their geometry and use world-space instance matrices.
2. [integrate.js](tools/integrate.js) renders depth from 512 directions on the sphere, tests receiver vertices against local solid geometry and accumulates cosine-weighted visibility separately above and below the horizon. The floor ends downward rays. A 32-byte input fingerprint precedes two bytes per instance vertex in stable batch order. The check recomputes the geometry signature and length. Changes to integration shader code require a manual rebake.
3. [daylight.ts](src/renderer/daylight.ts) fetches the pair using instance offset and vertex ID. It interpolates the values across each face. Sky and pavement colours, occlusion of glossy reflections and roughness are approximations. Compare [Filament's material guidance](https://google.github.io/filament/main/materials.html) on specular occlusion. The data cannot capture multiple bounces, light through coloured glass or moving occluders.
4. [sunlight.ts](src/renderer/sunlight.ts) caches a local 2048² depth map while the sun direction stays fixed. It filters four depth comparisons around the receiver. [Shadow filtering tradeoffs](https://developer.nvidia.com/gpugems/gpugems3/part-ii-light-and-shadows/chapter-8-summed-area-variance-shadow-maps) matter most at the thin hanging wires. Use `?reverseLight=1` before the walking URL fragment in development to inspect the opposite direction.

## Performance contract

[budgets.mjs](tests/budgets.mjs) defines the exact ceilings. Reference hardware is Apple M5, Chrome at 1440 × 900 and DPR 1. Target 60 fps. The test rejects under 57 fps, frame intervals above 21 ms at p95 or 34 ms at p99, CPU submission above 6 ms at p95, and a median GPU pass sum above 16.7 ms. It also limits individual passes, startup stages, draw calls and submitted triangles. The 95th percentile ceilings are 900 calls and 4 million triangles across all passes.

[renderProbe.mjs](tests/renderProbe.mjs) runs only under Playwright. It collects asynchronous WebGL timer queries and CPU durations. The frame interval measures successive drawing starts. Timer results include driver effects and pass boundaries. Their sum and the draw interval can differ substantially. Neither measures display or input-to-photon latency. Startup includes the first submission separately from steady walking. Network time is recorded without a hardware budget. Unavailable timers, disjoint events or missing required samples fail the benchmark. CI checks the budget logic using synthetic traces. The real timings require the reference machine.

## How to grow to the whole exposition

The next experiment should span two adjacent detailed sections plus a long sightline from the other bank. Use one walk, a turn back, a fast flight and an archive jump to stress different kinds of visibility.

1. **Build spatial content offline.** Give each block a bounding volume, parent, geometric error in metres, shared material IDs, compressed bytes and estimated GPU bytes. Build a coarser representation of the same block for the far view. Preserve silhouettes and boundaries between neighbours. [Epic's hierarchical LOD](https://dev.epicgames.com/documentation/unreal-engine/world-partition-hierarchical-level-of-detail-in-unreal-engine) and [meshoptimizer](https://github.com/zeux/meshoptimizer) are useful references. Keep authoring coordinates, evidence, navigation and collisions independent of mesh resolution.
2. **Bound the working set.** Traverse visible blocks using projected error for each eye. Prioritise the main view, include reflected views according to their actual pixel coverage, then request nearby blocks in the direction of travel. Cancel stale requests on archive jumps. Keep a parent visible until all required children are ready, then swap as a group. [Cesium's streaming results](https://cesium.com/blog/2019/05/07/faster-3d-tiles/) explain why request order and avoiding excess work matter.
3. **Budget memory and uploads.** Share materials across blocks. Test [KTX2](https://github.khronos.org/KTX-Specification/ktxspec.v2.html) with mipmaps for large scans and compare grazing highlights on normal maps. Decode in workers, limit uploads per frame and evict unused resources by bytes. Keep local shadow maps in a bounded pool. Allocating this scene's 2048² shadow target per shop would quickly exhaust memory.
4. **Measure the limits.** Add peak resident bytes, network bytes, time to visible detail, request cancellations, long frames and missing geometry checks. Run cold and warm traversals. Use the photo crops to catch lighting seams or losses in relief. Consider occlusion culling only after profiling hidden geometry, since synchronising visibility results with the CPU can itself stall the frame.

Block streaming, compressed texture delivery and dynamic crowd lighting remain future work. A short run on one laptop cannot establish a whole-world or phone budget.
