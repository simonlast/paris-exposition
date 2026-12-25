# Rendering Paris 1925

We want detailed streets at walking height, continuous flight across the grounds and the ability to crop a historical lens without losing the relief. The first measured scene is [DELZA](https://simonlast.org/paris-exposition/#1,11.25,-2.8,1.72,0,4,0,-1,explore). The exhibition is currently resident in memory. This version controls how much geometry is drawn. It still constructs the whole world on startup.

## Quality target on the M5

Build for the 10-core M5 in the development MacBook Air. Judge continuous motion at 60 Hz in Chrome on Metal. Keep a fixed pixel density for a walk. Use full physical resolution as a stress measurement. Smaller screen checks still catch broken controls. They do not determine lighting, geometry or material quality.

Run `npm run perf:m5` alone on the machine. This checks the active adapter, emulates a full-screen 1440 × 932 CSS layout at DPR 2 and exercises the six walking routes, including a backwards departure and turns. For one route use `npm run perf:m5 -- backwards`. After building, `node tests/motion.mjs --sweep` repeats those routes at the old 1.6 MP ceiling, shipping settings and 2880 × 1864. Results go in `.test/m5/`. Set QA_DIR to preserve each run. A test observer sets the experimental sample count before the first frame. The deployed viewer has no quality switch.

For the shipping rows require 57 completed fps, whole-frame GPU p95 within 16.67 ms, no interval between render starts over 50 ms and at most two animation timestamp gaps over 25 ms in 4.2 seconds. Keep the existing pacing, warm shader and pass checks. Record the time of each location caption change against render starts. Distinguish camera submission, animation timestamps, work completed through the final fence and physical display. A fence cannot establish when a frame reached the LCD. The default runs are automated Chrome headless on the hardware. For a release, also run `npm run perf:display` and `npm run perf:soak` on an idle machine. These open maximized Chrome and check the OS foreground state. The actual desktop may run at a different scaled size. Read [the eight-lap protocol](../../research/reviews/M40-motion.md), including limits on what a fence establishes. Run `node tests/resolution.mjs` separately for the fixed-pose sampling controls.

### Renderer decisions

* Keep the current WebGL 2 raster pipeline for the walk while building a representative WebGPU study. The M5 adapter advertises timestamp queries, subgroups, half precision, BC and ASTC in this Chrome build. [Three's renderer documentation](https://threejs.org/manual/pages/webgpurenderer) explains why our shader hooks would require a rewrite. Compare the same DELZA geometry, shifted lens, solid inlays, sky, window reflections and shadow transitions. Port when a side-by-side test wins on image quality or frame time after paying the full integration cost.
* Use the largely fixed date and sun. Start with one high-sample offline lighting reference and measure indirect colour and occlusion on the ceiling, jambs and recesses under the same sun. Bake diffuse transport for stationary surfaces. Keep the view-dependent reflection, specular lobe, leaves, flags and river in the real-time budget. Test a cached local reflection with a real first approach and an archive-to-walk lighting change before expanding it.
* Buy detail at the scale the camera resolves. Compare a sharp close approach and tiny rotations to an oversampled control. Reprojection needs a disocclusion test at the rail, moving glass and canopy before relying on temporal reconstruction. Measure shimmer, ghost trails, new-surface latency and GPU cost. Full-screen contrast or grain is a poor proxy for real detail.
* Before adding districts, separate visibility from residency. Extend the existing projected-error selector to bounded blocks with shared mesh and texture storage, worker decoding and a measured per-frame upload allowance. Evaluate [KTX2](https://www.khronos.org/ktx/) mip chains by upload time, resident bytes and material error on oblique stone and glass. Keep shadow and reflection dependencies alive beyond the camera frustum. Track cold arrival, a fast turn and an immediate return.

See [the M5 resolution study](../../research/reviews/M39-M5.md) for the actual tradeoff and open work.

## Reproduce a change

Use Node 24, Chrome and `npm ci`. Run the following from the root.

| Command | What to inspect |
| --- | --- |
| `node tools/architectureForms.mjs` | Regenerate the 20 fixed forms. Use `--check` for exact comparison with procedural construction. |
| `node tests/motion.mjs --m5 banks` | Measure three 16.8 m routes at the gate, clock and Lambert garden. Use `porteWest`, `clockWalk` or `lambert` for a single run. Follow with `npm run test:visibility` to compare the masked and unmasked images. |
| `node tests/motion.mjs --m5 herbst` | Make a measured 100° turn past the two shop panes. Confirm the photo station occurs during the approach. |
| `npm run daylight` | After changing DELZA geometry, its surroundings or the integration algorithm, regenerate and commit the visibility field. Requires WebGL 2 and floating point render targets. |
| `npm run check` | Build, unit tests, geometry fingerprint, then the desktop and emulated touch walk. This runs before Pages deploys. |
| `npm run compare -- --details` | Review the fixed A45530 lens and full-resolution subframes. See [image and material sources](../../research/bridge.md). |
| `npm run reconstruct` | Intersect measured rays for both southwest sculptures. Write point clouds and per-camera residuals to `.test/reconstruction/`. |
| `npm run check:quick` | Exercise every control, flight, comparison and archive on desktop and touch in under a minute, with the 3D scene replaced by a stub. |
| `npm run test:geometry` | Check bounding volumes, unique buffer storage, and allocated bytes before rendering. |
| `npm run test:visibility` | Compare pixels with and without view trimming. Repeat with fresh sunlight maps to isolate shadow trimming. |
| `npm run test:motion` | After building, measure six high-density movement routes with camera turns. Read the raw traces in `.test/motion/`. |
| `npm run test:court-motion` | Replay four ten-position strafes at Pomone and measure reflected light over a 41-position grazing arc. Ray-test the exposed paint across 15 cm steps as well as checking 0.6 mm shifts and exact returns. The isolated Node test builds indirect BVHs for detailed geometry, using nearest hits to preserve occlusion. The narrow panel uses a 14 px sampling grid. See [M69](../../research/reviews/M69.md). |
| `node tests/performance.mjs --isolate=river` | After building, measure the submitted river mirror passes on the DELZA route. The deck can hide the river. Only explicit skips omit samples. Every moving frame counts toward pace. Repeat with `scene`, `contact`, `windows` or `none` for observer controls. |
| `npm run test:reflections` | After building, strafe past the shop. Compare projected patches of both panes with the enamel. Inspect the PNGs in `.test/`. |
| `npm run test:weather` | After building, take fixed-eye screenshots and measure moving sky against the stationary road. Check reduced motion and plate stability, then inspect `.test/summer/`. |
| `npm run qa` | Run the checkout suite serially, including GPU probes. Use `npm run qa -- --live` after Pages publishes HEAD to repeat against the deployed build. |
| `npm run test:shadow` | Cross nine shadow and ground transitions in one session. Leave A45530 and walk backwards. Inspect `.test/shadow-walk/`. |
| `npm run test:targets` | Check actual HDR colour, multisample depth and screen output on Chrome and SwiftShader. |
| `npm run survey` | Assemble the last ten paired captures from `npm run compare` in `.test/comparisons/survey.jpg`. |
| `npm run test:river` | After building, measure ripples and reflections, fly upstream and check that reduced motion and A73764X stay still. Inspect `.test/river/`. |
| `npm run perf:whole` | One GPU query per frame on the same walk. Include the last frame’s completion in throughput. Inspect `.test/whole-frame.json`. |
| `npm run perf` | Build and run an instrumented 11 m approach from the passage. A budget violation exits with a failure. Inspect `.test/performance.json` before the next run overwrites it. |
| `npm run bench` | Check four routes on the published site without the GPU probe. Set SITE_URL to benchmark a local server. |

To repeat the instrumented walk against a release, use `SITE_URL="https://simonlast.org/paris-exposition/?v=$(git rev-parse --short=12 HEAD)" node tests/performance.mjs`. The test checks the shared camera link for movement and the requested revision. Close other GPU workloads and run several times on the same machine. Inspect outliers as well as medians. A contact pass or a reflection can regress even while the browser remains at its refresh limit.

### Gallery runs and window fields

Use `node tests/motion.mjs --m5 gallery` after a build for the 16.8 m traverse at plot 50. Check forward movement, arrival and GPU timing. Compare a change to instance trimming with `npm run test:visibility` and the return under `galleryFan`. The 7 heads share one indexed geometry. Their additional triangles are charged per instance, their attribute storage once. The separate allocation and its cost are in [M78](../../research/reviews/M78.md).

The scene owns its [sky chart](../../src/renderer/sky.ts). Registration, drift, veil and solar alignment change together for the direct view and the [outward reflection](../../src/renderer/outward.ts). The local field carries premultiplied scene radiance and coverage. Never add an entire sky to it without masking the covered fraction. Render receivers in their own world coordinates and estimate the depth from actual geometry. A new location needs an independent assessment of reprojection error and whether a single hemisphere suffices.

Rebuild the dining field after changes to the surrounding district or its light. Run `PYTHON=.venv/bin/python node tools/diningField.mjs` then repeat with `--check` in a fresh Chromium process. The source camera and packing convention are in [diningField.ts](../../src/diningField.ts). Verify sky drift, a frozen return, camera movement and the two June exposures using the [window study](../../research/reviews/M78-window.md). These checks complement the shop cube rebuild. The static 2D chart does not enter the live cube list.

## Reusable scene measurements

For fine physical lettering, run `npm run test:door-read`. Compare the same glass, room, rails and light with and without the wire in a test-only build. Inspect each letter's distribution alongside the physical visibility tests. A weak sample can also be a crossing with another stroke. Keep a distant view even when the close views pass. [Seven-view study](../../research/acropole.md#how-much-of-each-wire-survives-the-room-behind-it).


Use [local displacement checks](../../research/offsets.md) to locate residuals after a pose fit. They report panel coordinates and signed offsets without changing the registrations. See [the 38 M22 measurements](../../research/reviews/M22-measurements.md) for an example.

`npm run compare -- --west` records both river comparisons, five detail pairs and nine fixed explorer cameras. Set `COMPARE_DIR` to preserve the evidence for a review. After building, run `npm run test:scorecard` to exercise the study at desktop and phone sizes. The scorecard and critique data are loaded separately from the walk.

[projection.ts](../../src/scoring/projection.ts) projects an indexed mesh and its marked cross-sections through a registered lens. [metrics.ts](../../src/scoring/metrics.ts) accepts binary masks or point arrays, independently of the subject. A new subject needs a trace, named observations, a justified tolerance and mesh landmarks. Declare the image extent once for both masks. Keep a separate holdout view and record independently judged scores. Never replace the raw score with a post-alignment result.

[bridgeLights.ts](../../src/bridgeLights.ts) stores one instance buffer for each density. The eye draws only its visible prefix. One immutable buffer holds all 28 sites for the sun and river. The sun uses a stable medium mesh on layer 11. The river uses its coarse mesh. Tying the shadow mesh to eye distance made a shop shadow depend on where the cache last refreshed. See the [Lina return](../../research/reviews/M67.md#lina-mouton). [bridgeIron.ts](../../src/bridgeIron.ts) hides the exterior web on layer 10 only when the footway geometrically occludes it. [normals.ts](../../src/geometry/normals.ts) computes area-weighted normals directly on typed triangle buffers shared by these casting builders.

## What gets drawn

### Precomputed shapes and local light

Build static forms from the same authoring functions as the offline surveys. [The generator](../../tools/architectureForms.mjs) preserves draw groups, seams, normals, custom attributes and indices. Check decoded arrays instead of comparing compressed streams across zlib versions. [The loader](../../src/architectureForms.ts) decompresses during the existing asset phase and registers immutable templates before building the district. Missing or invalid assets reject startup. Only add a form after checking cold load and total time alongside constructor latency. The [first trial](../../research/reviews/M81.md#local-evidence) reduced the architecture step. The [expanded pack](../../research/reviews/M82.md#rendering) includes indexed tubes and normalized byte colours. Measure the full launch with `node tests/construction.mjs` after rebuilding.

The floor visibility map uses world X and negative Z in metres, relative to a chart on the horizontal receiver. Populate the bake with actual transformed instances. Omit the receiver, transparent glass and thin fabric. Opaque drapes and furnishings cast. Keep the indirect modulation in [floorSky](../../src/renderer/roomLight.ts), independent of the district surface shader. The material and survey chart belong to the building.

### Scene and passes

[world.ts](../../src/world.ts) owns the eye, light state and order of passes. [street.ts](../../src/street.ts) places instances in metres. Keep new shop descriptions there or in their own model files. The reusable parts in [src/renderer](../../src/renderer/) have no photo IDs, DOM controls or shop coordinates.

* The city groups instances in 100 m regions. Dense repeats on the bridge use 18 m runs so a batch outside the view can be culled. Other materials keep their original batches. Smaller runs can raise draw calls, so measure both. [MDN's WebGL guidance](https://developer.mozilla.org/en-US/docs/Web/API/WebGL_API/WebGL_best_practices) explains the costs of many small draws and synchronous queries.
* [detail.ts](../../src/renderer/detail.ts) compares a fine rectangular relief with its reduced triangles at the original vertices. It scales the deviation by instance size, then estimates pixels from the projection, buffer height and nearest depth of the batch bounds. The large mesh switches down below 0.8 px and returns at 1 px. Tiny bulbs use an estimated deviation. This is a selection heuristic. A new topology needs its own error measurement and images around the transition.
* The main camera sees layers 0 through 3 for city, two rows and glass. Secondary cameras see the city and selected rows on 4 and 5. Mirrors use coarser relief and bulb geometry, sharing transforms. The sign, letters, tassels and door keep their geometry. Flat panes project a mirror from the moving eye, while bent windows and polished metal reuse a local cube capture. Glass never sees itself. Expensive secondary views are reused when their inputs stay fixed.
* [contact.ts](../../src/renderer/contact.ts) resolves a single 4× multisample linear HDR target (R11F G11F B10F) and depth, reconstructs view-space positions through the real lens, and compresses highlights. Contact shading has its own full-size target. Each pixel there reads 8 near depths up to 34 m and 8 wide ones from a quarter-size copy, turned by one of 16 angles that fill every block of four by four. The final pass averages that block, leaving out pixels off the plane of this one. Without the average, the angles show as a woven pattern of dots on every shaded wall. The screen quad uses a single-sample default framebuffer. It can miss occluders outside the frame. Measure the cost of multisample resolve and full-screen reads before adding more buffers, particularly on [tile-based GPUs](https://developer.apple.com/videos/play/wwdc2020/10632/).

## Sky, air and ground

[parisLight.ts](../../src/parisLight.ts) selects a date, UTC hour and sky conditions for each camera. [sky.ts](../../src/renderer/sky.ts) calculates the solar direction and aligns the 6144 × 1536 upper hemisphere. The moving layer uses a slow, closed eight-minute path at an implied height, with displacement decreasing near the horizon and solar disk. The sun stays at the chosen hour. This is an animated photographic sky. It does not simulate evolving clouds or their shadows. The small light probe stays fixed. Window reflections refresh when the eye moves or the light changes.

[air.ts](../../src/renderer/air.ts) attenuates contrast along the view ray in linear light. The sky, opaque materials and river share the same horizon colour. The sun also drives highlights on ripples. The [weather study](../../research/bridge.md) distinguishes calculations from artistic decisions.

[mineral.ts](../../src/renderer/mineral.ts) shades the deck, both banks and every kerb from one array of five scans: asphalt, gravel, stabilised sand, setts and granite. [tiling.ts](../../src/ground/tiling.ts) rotates each scan over a hex grid so it never repeats, and blends by grain height. Within nine metres it adds parallax and a sun tap against the height map. [layout.ts](../../src/ground/layout.ts) holds the roads as a distance function, read from Plumet's general plan. After moving a road or a plot run `node tools/groundZones.mjs` and commit the zone map and kerb runs. [border.ts](../../src/ground/border.ts) sweeps the gutter, kerb and verge along those runs. The bank stays at y = 0, so cameras and collisions do not move. [loose.ts](../../src/ground/loose.ts) draws loose stones and leaf litter as geometry in a tile that wraps round the visitor in the vertex shader. `python tools/ground.py .test/ground` repacks the scans and the traffic map.

[ground.ts](../../src/ground.ts) constructs separate profiles for the road and footways. The walking view adds layer 6 for the dense profile and embedded aggregate. Reflection cameras add layer 7 with a coarse version of the same profiles. The 280 rounded curb stones are visible to both. Ground shading uses world metres. Run `npm test` to compare grain heights with ray intersections on the triangulated road.

[shadow.ts](../../src/renderer/shadow.ts) snaps the shadow origin to whole texels in light space, with hysteresis to avoid refreshing on every step. Shadows fade with distance from the visitor before the map boundary. Between 6 and 26 m the crisp circle closes and leaves the fixed site map, so a flight never switches or redraws shadows. Archive views use a fixed framing for reproducible detail crops.

Three submits a depth draw through `onBeforeShadow`. [Static batches](../../src/renderer/staticBatches.ts) use the fourth argument, the light camera, to trim trailing groups completely outside that frustum. The eye, river and shop masks never exclude a caster. Every draw restores the original instance count. The saving applies only when the map refreshes. A 33-position CPU check found about 294,000 fewer submitted triangles on a DELZA refresh and 106,000 fewer at the southwest passage. Measure frame times separately.

For a fixed single-instance relief on a solid support, `registerBacking` takes the wall frame (+Z out) and a box wholly inside the opaque wall. The support must remain visible and depth-writing on the same layer for the lifetime of that batch. Omit the registration for doors, movable panels, openings or uncertain clearances. The projected box must lie strictly inside the supporting rectangle at every depth. The near plane must also clear the support. Test the [front, back, oblique, mirror and shadow cases](../../tests/backing.test.mjs), then run `npm run test:visibility` against untrimmed views. Changing the east gallery profile requires rechecking the inscribed box in `street.ts`.

### Seine reflections

[river.ts](../../src/renderer/river.ts) samples a seeded, periodic 128 × 128 slope map at three scales. Adjust current and wind speed in metres per second, then slope strength for the width of the sun path. Mipmaps average the slopes before normalization. At grazing angles the shader spreads unresolved ripples across the solar highlight and filters the reflection. Mirror depth determines how far a ripple can shift each reflected point, keeping the waterline steady. [The mirror camera](../../src/renderer/riverCamera.ts) flips the lens shift, leaves a guard band for ripples and clips submerged geometry using an oblique near plane. It refreshes when the camera moves or the light changes and twice a second at rest for drifting clouds. The surface keeps moving between those updates. A frame pays for this second picture only if the river lies in view (`riverInView`) and the card found some water in one of the last frames ([glimpse.ts](../../src/renderer/glimpse.ts)). Until the answer comes, a frame or two after water appears, that water reflects a plain sky. The surface stays at −8 m, with no displaced waves or boat wakes.

The shader projects the bridge and bank profiles along the sun direction. Check [the flight start](https://simonlast.org/paris-exposition/#0,-125,10,7,92,-8,1,-1,explore) against 751 and A73764X. In June the midspan shadow extends from about x = −3.5 to +55.6 m. Shaded water can still reflect the bright horizon through the arch. The galleries use a continuous envelope, so individual openings and boats cast no detailed shadows on the water.

Run `npm run build && npm run test:river` at 1440 × 900. [The flight test](../../tests/river.mjs) writes frames and percentiles to `.test/river/timing.json`. The mirror pass allows 2.5 ms CPU at p95 and 4.5/7 ms GPU at p50/p95. The main scene, including the water shader, allows 10/14 ms GPU at p50/p95. The overall median GPU ceiling remains 16.7 ms. Compare runs with the same camera and hardware before increasing mirror resolution or coverage.

## Lighting a static facade

The [SIGGRAPH 2025 idTech lighting talk](https://advances.realtimerendering.com/s2025/content/SOUSA_SIGGRAPH_2025_Final.pdf) describes the transition from precomputed lighting to dynamic global illumination. Here the geometry is static and the camera moves. We can integrate visibility offline and change the direct sun at runtime.

1. [shopField.ts](../../src/shopField.ts) specifies the volume, ground and receiver group. [surfaces.ts](../../src/renderer/surfaces.ts) gives scaled unit castings enough samples across the face and a small edge radius. Receiver batches own their geometry and use world-space instance matrices.
2. [integrate.js](../../tools/integrate.js) renders depth from 512 directions on the sphere, tests receiver vertices against local solid geometry and accumulates cosine-weighted visibility separately above and below the horizon. The floor ends downward rays. A 32-byte input fingerprint precedes two bytes per instance vertex in stable batch order. The check recomputes the geometry signature and length. Changes to integration shader code require a manual rebake.
3. [daylight.ts](../../src/renderer/daylight.ts) fetches the pair using instance offset and vertex ID. It interpolates the values across each face. Sky and pavement colours, occlusion of glossy reflections and roughness are approximations. Compare [Filament's material guidance](https://google.github.io/filament/main/materials.html) on specular occlusion. The data cannot capture multiple bounces, light through coloured glass or moving occluders.
4. [sunlight.ts](../../src/renderer/sunlight.ts) caches a local 2048² depth map while the sun direction stays fixed. It filters four depth comparisons around the receiver. [Shadow filtering tradeoffs](https://developer.nvidia.com/gpugems/gpugems3/part-ii-light-and-shadows/chapter-8-summed-area-variance-shadow-maps) matter most at the thin hanging wires. Use `?reverseLight=1` before the walking URL fragment in development to inspect the opposite direction.

## Performance contract

[budgets.mjs](../../tests/budgets.mjs) defines the exact ceilings. Reference hardware is Apple M5, Chrome at 1440 × 900 and DPR 1. Target 60 fps. The test rejects under 57 fps, frame intervals above 21 ms at p95 or 34 ms at p99, CPU submission above 6 ms at p95, and a median GPU pass sum above 16.7 ms. It also limits individual passes, startup stages, draw calls and submitted triangles. The 95th percentile ceilings for the DELZA approach are 900 calls and 4 million triangles across all passes.

[renderProbe.mjs](../../tests/renderProbe.mjs) runs only under Playwright. It collects asynchronous WebGL timer queries and CPU durations. The frame interval measures successive drawing starts. Timer results include driver effects and pass boundaries. Their sum and the draw interval can differ substantially. Neither measures display or input-to-photon latency. Startup includes the first submission separately from steady walking. Network time is recorded without a hardware budget. Unavailable timers, disjoint events or missing required samples fail the benchmark. CI checks the budget logic using synthetic traces. The real timings require the reference machine.

### Checking transitions across the bridge

Run `npm run test:west` to retrace the western iron, stair approach and boat landing in Chrome. The clock stays fixed at 1.5 s in both directions. Inspect `.test/west-roundtrip/views.jpg`, `differences.png` and `results.json`. Red marks a change over ten 8-bit levels in any channel. The image shows the worst sample by area near each key pose. The test limits this area to 0.2% and mean maximum channel error to 0.1 at every sampled position. Derived from the M25 baseline, these limits guard against regressions. Still check the local highlights. Use the motion suite for pace and moving light, since this test forces a synchronous readback.

Run `node tests/riverTransitions.mjs` after changing mirror culling or capture order. It compares all pixels across 21 views of two freshly loaded worlds. One renders the river regardless of deck occlusion. The other uses the normal visibility checks. The first window capture can see water inside a reflection even where no water is visible from the eye. Comparing only the current main camera can miss that dependency.

The approach can now include frames without a river submission. The probe records whether the river pass started. Stage percentiles count only submissions. Pacing and pass sums use every frame. An interrupted timer or a trace with no river samples still fails.

### Interpreting the two walk profiles

On some runs the sum of GPU queries for individual stages exceeded the elapsed time for the entire walk. To check the impact of where we put the timers, `npm run perf:whole` opens one WebGL timer query when the frame begins and closes it after the final draw. It collects CPU stages as usual. At keyup the test submits a fence and polls the result without blocking. The completion rate includes polling overhead. Neither profile measures physical presentation or input latency.

The two profiles use the same route and viewport. The whole-frame run requires a GPU median of at most 16.7 ms and completion of at least 57 frames per second. The stage run still checks every existing component budget and their sum. Use matching call and triangle counts to check comparable work. A difference between the measurements alone cannot establish the cause. The QA runner attempts all three profiles even if one misses its budget and returns failure for any miss.

## How to grow to the whole exposition

The next experiment should span two adjacent detailed sections plus a long sightline from the other bank. Use one walk, a turn back, a fast flight and an archive jump to stress different kinds of visibility.

1. **Build spatial content offline.** Give each block a bounding volume, parent, geometric error in metres, shared material IDs, compressed bytes and estimated GPU bytes. Build a coarser representation of the same block for the far view. Preserve silhouettes and boundaries between neighbours. [Epic's hierarchical LOD](https://dev.epicgames.com/documentation/unreal-engine/world-partition-hierarchical-level-of-detail-in-unreal-engine) and [meshoptimizer](https://github.com/zeux/meshoptimizer) are useful references. Keep authoring coordinates, evidence, navigation and collisions independent of mesh resolution.
2. **Bound the working set.** Traverse visible blocks using projected error for each eye. Prioritise the main view, include reflected views according to their actual pixel coverage, then request nearby blocks in the direction of travel. Cancel stale requests on archive jumps. Keep a parent visible until all required children are ready, then swap as a group. [Cesium's streaming results](https://cesium.com/blog/2019/05/07/faster-3d-tiles/) explain why request order and avoiding excess work matter.
3. **Budget memory and uploads.** Share materials across blocks. Test [KTX2](https://github.khronos.org/KTX-Specification/ktxspec.v2.html) with mipmaps for large scans and compare grazing highlights on normal maps. Decode in workers, limit uploads per frame and evict unused resources by bytes. Keep local shadow maps in a bounded pool. Allocating this scene's 2048² shadow target per shop would quickly exhaust memory.
4. **Measure the limits.** Add peak resident bytes, network bytes, time to visible detail, request cancellations, long frames and missing geometry checks. Run cold and warm traversals. Use the photo crops to catch lighting seams or losses in relief. Consider occlusion culling only after profiling hidden geometry, since synchronising visibility results with the CPU can itself stall the frame.

Block streaming and dynamic crowd lighting remain future work. The tree study below measures the first compressed texture. A short run on one laptop cannot establish a whole-world or phone budget.


## Measured geometry

Give `npm run reconstruct -- path/to/measurements.json` a local frame description and a list of cameras as in [the Ronde measurements](../../research/measurements/ronde.json). Each camera has an ID, a fit flag, a 3 × 4 projection matrix in source pixels, and labelled image points. Measure the same physical location in two or more fit cameras. Reserve another camera to challenge depth or pose. Inspect the largest pixel residuals and the largest 3D displacement caused by moving one observation by one pixel. This sensitivity excludes camera error. The PLY includes only the specified guides when a guide list exists. All points remain in the diagnostic JSON.

This is a sparse reconstruction. A named point can guide a sweep, an irregular profile or a sculpted asset. It cannot establish the unseen surface. The offline solver minimizes distance to rays. The original stereo study used a homogeneous triangulation, so small residual differences are expected. See [camera evidence](../../research/ronde.md).

## Motion and foliage

Exploration uses a steady 2.4 million pixel ceiling with four coverage samples. Archive views and inspection crops allow 2.6 million. There is no per-frame resolution change while walking. Static batches cull only complete trailing ranges outside the active camera to keep baked attributes and all off-screen shadow casters. View-dependent foliage uses a separate visible list. Rebuild the deterministic atlas with `python tools/foliage.py` using NumPy, Pillow and SciPy. Summer gusts run on the vertex shader. Shadow silhouettes use a stationary core, so inspect close ground contact when changing the bend amplitude.

See [the outline diagnostic](../../research/registration.md) to compare saved views at two scales with mismatched controls. Run `node tools/outlines.mjs` after `npm run compare`.

### Order-independent plate capture

Run `COMPARE_DIR=.test/fixed node tools/compare.mjs --fixed` then `COMPARE_DIR=.test/fixed BASELINE_DIR=.test/previous-fixed node tools/outlines.mjs --fixed` against an earlier fixed capture. Omit BASELINE_DIR for the initial run. Use `COMPARE_IDS=751,A45530,A45534` to keep that exact subset and order. This mode saves the registered lens, full source scan and time-zero drawing buffer as a lossless pair, each panel 1024 pixels wide. It avoids the browser compositor and JPEG for reproducibility. Keep the normal site comparisons for visual QA.

`npm run test:plate-order` starts fresh browsers, checks the captured order and requires byte-identical frames across forward, reversed and partial visits to the archive. This catches retained detail thresholds, out-of-date shadow geometry and stale shop reflections. The walk retains its own thresholds. Rerun the test and rebuild affected probes when changing sky lighting, tree coverage, reflection selection or shop geometry.

### Separating light from outline

After capturing pairs, run `node tools/outlines.mjs` for full frames or add `--details` for crops. For each scale the tool compares the mean brightness of a central square to its surroundings, omitting the emulsion border. Broad uses a window one eighth of the image width, fine uses one thirty-second. For panoramic crops the window is capped at one quarter of the image height. Both average away individual grains. Ratio is the RMS contrast of the render divided by that of the photograph, expressed as a percentage. Match is signed agreement of the contrast maps, from −100 for inverted lighting to 100 for coincident shading. A ratio near 100 with little agreement suggests checking location and direction before changing exposure. These are diagnostics. Misplaced geometry, historical processing, differently lit glass and missing objects can all affect the readings.

### Skylight in the district

Run `npm run shelter` after changing static blockers. Use `npm run shelter -- --check` to verify the file without baking it again. [The integrator](../../tools/integrateSky.js) builds the same [district](../../src/district.ts) as the renderer, in the same order. It excludes transparent, alpha-tested and non-shadow-casting surfaces. For each of 96 directions on the sky hemisphere, it renders a 3072² depth map, then counts the cells with a clear ray in that direction. It stores one byte per cell in [world coordinates](../../src/skyGrid.ts). The gzip stream starts with a 32-byte geometry signature covering the blockers, grid and sample count. Rebuild manually if the integration algorithm changes.

The renderer samples one 256 × 64 × 512 trilinear texture at a position biased just outside the surface. This captures broad sheltering in streets, doorways and under the span. Sky visibility weights indirect light and preserves a minimum fill to approximate light scattered from stone and the road. The field has no colour, directionality or time dependence. It cannot resolve thin mouldings or simulate the true light bouncing through glass. DELZA retains its separate higher resolution bake. The main view, glass and river use the same world-space field. The final contact pass applies a shared photographic response even when close contact shadows are inactive.

A matched camera may specify an exposure adjustment in stops. These are visual estimates based on relative brightness within the frame. They apply equally to all pixels, also in cropped views. Walking restores zero compensation. The two views across the Seine target their direct shadow maps at the bridge, keeping both banks in view even with an off-centre crop.

### Checking the cast iron

Rebuild the [local visibility field](../../research/bridge-survey/access.md) with `npm run iron` after changing the railing, web or their reflected shapes. Then run `npm run shelter` for the district. The offline acceleration structure is a development dependency. Only the three packed fields enter the client. The geometry check budgets the shared iron buffers separately from the street and lamps.

Use `npm run compare -- --west` to inspect the [garlands](../../research/bridge-survey/garland.md), the rail backing in the street and balcony views, and the [landing stone](../../research/bridge-survey/bollard.md). Check the frames at the same resolution. The plate constrains the silhouettes. A later close photograph guides the carving. The [water experiments](../../research/bridge-survey/water/slope.md) are separate from the live shader.

### Checking the passage

The [vault field](../../research/bridge-survey/portal/lighting.md) is generated offline by `node tools/vault.mjs`. The normal check verifies its contents without rewriting them. When changing the section or exposure directions, check the texture layout and the interpolation elevations in `src/renderer/vault.ts`. Rebuild the district exposure volume separately with `npm run shelter` after geometry changes.

Run `npm run compare -- --west` from the project root. Use the full-resolution stone PNG and unscaled walk JPEG with the three [local checks](../../research/bridge-survey/portal/lighting.md). In the timing traces, `completion` now records the input duration, number of frames, delay until the GPU fence was observed and resulting rate in every mode. The fence runs once on key release. It includes scheduler delay and cannot measure monitor presentation. Keep the existing whole-frame and individual pass budgets separate.

### Subpixel coverage and visibility

Run `npm run test:rail` to rotate the camera in 0.4 pixel steps at a fixed time. Inspect `.test/rail/current/report.json` and the adjacent native, integrated and magnified difference panels. The test uses the exact camera homography to sample both neighbours of each interior frame. It returns to the original pose and checks stationary regions, individual moving pixels and coherent 4×4 changes. The reference uses the physical mesh with the coverage shader removed at 8× or 10× resolution per axis. The metric undoes the common display curve before integration. Recheck that inverse when changing the display curve. This is an image test. Use `npm run test:motion` separately to measure frame pacing.

`wireEdges` accepts pairs of opposing triangles on flat, non-indexed XY strips, with the opposite winding on the back. A half-width vector and tangent are projected through each instance, including gangway shear. Integrating the coverage kernel instead of thresholding the centre keeps partial pixels. Multiplication by clip w cancels perspective interpolation of distances measured in pixels. The ordinary depth and ray paths retain the physical strip.

`npm run amours` and `npm run fascia` rebuild local sky visibility for the boat and Lina Mouton from their own geometry. The shared planar sampler integrates projected solid angle. The receiver, occluder positions and sampling parameters are embedded in the PNG signature. Recheck the landing window boundary on both sides when changing the boat. Its two strips share a 100 texel per metre scale and their 3136 texel offset is divisible by 64.

The full district memory check measures retained backing stores, possible uploads by attribute identity and intermediate geometry allocations. The last number is cumulative, independent of garbage collection. It excludes unattached scratch arrays, texture storage, driver allocations and framebuffer memory. Use it to catch construction regressions, not to estimate a device's memory ceiling. The realism push raised the assembled ceilings from 63 and 64 MB to 150 MB, the district share from 40 to 125 MB and intermediates from 19 to 50 MB. The old values sat just above the M95 scene and were not device limits. After the first batch reached 148.5 MB they became 300 MB assembled and 100 MB intermediate. Load time is the limit that visitors feel, and `npm run perf:check` holds it.

### Shop windows

[glass.ts](../../src/renderer/glass.ts) sorts every pane of `secondaryGlass` into planes once the scene is built. Each plane in view gets a mirror drawn from the eye's own mirror image, cropped to its panes at one texel a pixel, with an oblique near plane on the glass. Windows over 6% of the picture are drawn every frame, the smaller ones in turn. Bent windows use a cube of 1536 texels a side, taken once from just in front of the glass. [How to use it](../glass.md).

### Fixed-light probes

[walkProbes.ts](../../src/walkProbes.ts) holds the capture poses of the two baked probes left, the metal of the DELZA sign and the doorway of Pomone. The eye in the registry only sets the viewer and shadow focus. The viewport, time and sun are held constant during a bake.

With no selector the baker processes every registered probe. Pass `--pomone` or `--delza` for a single site. The same selectors apply to `--check`. Each capture opens a fresh document, installs a live receiver instead of loading files, and reads the six faces of that receiver's render target. New receivers need an entry in the registry and a route in [showcase.mjs](../../tests/showcase.mjs). The latter checks live versus baked appearance, cost on a real approach, and repeated historical relighting. Keep image crops and test approaches there.

After changing surrounding geometry, lighting, reflection layers or visibility fields, run `PYTHON=.venv/bin/python node tools/probe.mjs` from the repository root after the other bakes. Use Node 24, Chrome, and Python with Pillow and WebP. The generator disconnects the cache and checks the actual six faces. `PYTHON=.venv/bin/python node tools/probe.mjs --check` repeats the capture and compares encoded bytes on this machine. Different drivers and WebP encoders may round differently. Check direct arrival, an approach from outside 32 m and an archive detour. A reusable bake needs a fixed capture pose because the viewer-centred shadow focus can change the result even with a stationary cube.

DELZA uses a 512² walk cube for the sign's metal. Capture with `PYTHON=.venv/bin/python node tools/probe.mjs --delza` and verify with the same command plus `--check`. Rebuild all shop cubes after updating visibility. Three's prefilter reflects X for a file cubemap, so the encoder swaps ±X and mirrors the rows horizontally. Live archive cubemaps keep their original coordinates. Set the metal environment before shader preparation and restore it before the first mirror on leaving an archive. Run `npm run test:showcase` to isolate each bake, compare full RGB, verify the cost change and check archive re-entry, including a turn away from the glass.

[Walk probe locations](../../src/walkProbes.ts) belong to the scene. The optional CLI selectors are their IDs. Compare RGB against a fresh live cube at its calibration pose. Log differences against live cubes captured elsewhere separately since those include shadow focus and arrival time.

### Measuring attachment cost

The [M40 WebGPU experiment](../../research/reviews/M40-webgpu.md) replays a real DELZA colour and depth capture. It isolates the cost of a transient multisample source. Native render passes must still handle depth continuity and the actual shop shaders before comparison with the WebGL walk. See also the [stone return test](../../research/reviews/M40-motion.md#delza-grazing-mirror) for reducing submissions before either API sees them.

### Measured assets and material studies

[Blender authoring](../../tools/blender/README.md) shares the registered lenses with the geometry tests. Rebuild editable sculpture and cloth off the frame path. Use the original plate, a second angle and clearance tests to validate geometry before attributing a mismatch to a surface shader. [Pomone controls](../../research/reviews/M47-optics.md) compare changes to the colour attributes, reflection, display transform and normals separately. The focus study is offline only.

### Authoring small objects

Shop windows are cut, draped and baked in Node by the tools in [tools/storefront](../../tools/storefront/parts.mjs), one mesh a finish and one print atlas a shop. [Lina Mouton](../../research/lina/display.md) is a small complete example.

[Walking and reflection measurements](../../research/reviews/M48-walk.md) · The slow start integrates distance over elapsed time. Stop on key release and reset after a hidden tab. Hold Shift in the original 4 m/s stress routes. Only the main view needs the planar river pass. The window and street mirrors shade water with the indirect branch.

### Compressed wood and construction cost

Use `python tools/bark.py .test/bark` with KTX-Software 4.4.2 on PATH and the research Python environment. The tool pins three 1K inputs by SHA-256. [Bark Brown 02](https://polyhaven.com/a/bark_brown_02) by Rob Tuytel is CC0. Linear UASTC channels encode tangent XY, relative value and roughness. A full repeat around each permanent ring joins at the duplicate vertex. Longitudinal UVs follow length. Offset the sample along the grain to break repetition. The two probes share gradients from the same UV scale. Fine twigs keep the low-cost original colour.

Create the renderer before format negotiation. Include its cost in setup. Load a single mipmapped texture and release the Basis worker after load. Submit it while programs link. On M5 the 1,333,866-byte KTX2 became 11 ASTC 4×4 levels totalling 1,398,128 bytes. The cold dev sample measured 55 ms for all three foliage maps together and 1 ms to submit the wood. Neither measures completion at the GPU. Production also bundles a 57,529-byte transcoder script and 527,333-byte WASM file. Do not extrapolate these costs to whole districts.

Lamp meshes travel in the same job as bridge iron. Test both offline and browser builds with `npm run test:iron-worker`. Their 11,807,275 bytes of transferred array views include 5,844,480 bytes for the lamps. Preserve the separate wait charge if the job finishes late. Fixed batch bounds can break at translation jumps over 24 m but instance order stays intact. Wall rejection is for the main eye only. Recheck shadow updates, reflections and [performance](../../research/reviews/M54-canopy.md#timing) after touching these paths.

### Checking foliage from the street

The clipped tree and the large tree share the wind clock, bark and leaf lighting. Each clipped tree uses a shared crown mesh above a separate woody stem. The stem enters the earth and extends into a sleeve at the crown base. Check the actual assembled surfaces with `npm run test:geometry`. A stem can overlap the sleeve in height and still have a visible open rim. The geometric test sends horizontal rays out through both rims. The small-tree test also checks the branch graph, winding, area, anchor motion and branches in the middle of the crown.

Run `npm run test:canopy` for the eight walking positions, eight plate crops, retreat and mirror replay. Use `QA_DIR=.test/canopy-before` to keep an earlier result. Pass the two directories in order to [light.py](../../research/foliage/light.py), [skyline.py](../../research/foliage/skyline.py) and [standards.py](../../research/foliage/standards.py). Run `.venv/bin/python research/foliage/islands.py .test/canopy` to test disconnected tips and missing support against open sky. It needs Pillow, NumPy and SciPy. See [measurements and limits](../../research/reviews/M55-growth.md).

When moving a tree, check the test camera as well as the site. The angular comparisons in [canopy.mjs](../../tests/canopy.mjs) use offsets scaled by the tree height. The retreat holds the distances in metres and aims at the same fraction of the crown. The orthographic check isolates changes from distance alone. Keep the previous path in the M5 sample for comparison. Use `node tests/motion.mjs --m5 canopy` for both the earlier approach and the current tree at the end of the gallery.

An elongated casting or passage can opt into `registerRigid` only if all vertices are stationary. The renderer caches a padded world box on first submission, rechecks pose, geometry identity and children, and bypasses this test on shadow refresh. It cannot detect in-place vertex edits or shader displacement. Run `npm run test:visibility` against the full draw after moving or registering an object.

### Grounding small plants

For a rooted leaf spray, place the scanned petiole at the attachment. The bottom of the scan contains transparent pixels. The stem occupies columns 255–259 starting at row 16 from below in the 1024² atlas. Map that point through the actual UV rectangle and subtract its rotated, scaled offset before storing the instance. Centre placement is still available for broader patches. All work happens during assembly.

[Garden root checks](../../tests/gardenRoots.mjs) follow the rendered meshes in world coordinates. Identify soil in the fully assembled district, since some surfaces are built with the pavilion. Propagate support along connected stalks, then check the actual base vertex of each flower and the scanned stem point of each forecourt spray. A floating group must fail even if every part within it is connected. [Vessel checks](../../tests/pomoneForecourt.test.mjs) also test rim position, opposing edge winding, soil corners and clearance. Re-run `npm run test:geometry` and `node --test tests/pomoneForecourt.test.mjs` when changing placement or the atlas.

### Comparing motion traces

Run `node tools/motionWindows.mjs run1/avenue-shipping.json run2/avenue-shipping.json` on saved whole-frame motion traces. Compare the same elapsed 700 ms windows, including the first one. Callback counts use browser timestamps. GPU and submit times are medians over submissions beginning in the window. Delayed callbacks cannot be attributed to a single GPU submission from these timestamps. Use the original full-route test for acceptance.

### Ground contact for small fixed objects

[Floor visibility](../../tools/floorSky.mjs) extracts triangles in the local ground frame from the same instanced geometry used for walking. The north landing and Pomone aisle share this step. The world origin of a chart is the corner with minimum x and maximum z. Columns increase with x and chart v increases toward decreasing z. The plane height is in metres. Reserve clear space around the chart so mip filtering and the edge fade stay outside the subject.

Run `node tools/aisleSky.mjs` after moving furniture, then rebuild shelter and probes. A 704 × 704 single-channel PNG stores near-field sky visibility on 11 × 11 m of paving. The bake used 96 cosine-weighted rays per point with a reach of 1.1 m. The model supplies the chairs and rim. Existing tree visibility handles the large tubs. [The receiver](../../src/renderer/roomLight.ts) multiplies indirect light only on the paving plane. It samples a mipmapped texture with explicit derivatives inside the chart. The sun and moving shadow system stay separate. File size is 36,454 bytes for this geometry. The PNG encoding does not imply single-channel GPU allocation.

Check the geometry signature with `node tools/aisleSky.mjs --check`. [The physical test](../../tests/pomoneForecourt.test.mjs) reads the samples beneath all seven chairs and across both edges of the planter, checks unshaded pavement and walks the aisle in 10 cm increments. `QA_DIR=.test/aisle node tests/motion.mjs --m5 canopy` now includes a 16.8 m sideways pass along that route with the original timing limits.

### Light through leaf cover

Trees, hedges and beds are baked from scans. See [the sources and rebuild steps](../../research/foliage/scans.md) and [how they render](../../research/reviews/planting.md). Each shoot stores the share of sky it sees, traced by `node tools/plants/grow.mjs` through the leaf area around it. The shader adds the sun's path through the crown.

Run `npm run test:tree-stability` to sweep the distance input under fixed framing on three forms at four bearings for each of the two planting types. The second control freezes just the distance input for an otherwise identical perspective image. Compare motion, reversal and visible drift in `.test/treeStability/sweep.json` alongside `npm run test:canopy`. See [the movement study](../../research/foliage/approach.md) for thresholds and blind spots.

For gilded sculpture run `npm run test:gilding` to move across the distance boundaries on both banks with a fixed clock. The [northwest tools](../../research/bridge-survey/northwest/README.md) and [eastern fits](../../research/bridge-survey/east/README.md) now share mesh support and quantization checks. `PYTHON=.venv/bin/python node tools/gilding.mjs --check` rebuilds the four gilt groups and the downstream nymphs, including local cosine-weighted visibility, in a temporary workspace and compares exact bytes. Each record carries one additional byte per vertex after the two index lists. Sky visibility attenuates indirect light only. Run `node --test tests/pylon.test.mjs` for seat contact and survey residuals.

After changes to the bronze or surrounding iron, run `PYTHON=.venv/bin/python node tools/gilding.mjs`, `node tools/keyAccess.mjs`, `npm run shelter` and `PYTHON=.venv/bin/python node tools/probe.mjs` in that order. The figures and ship use one another as blockers. Decode the normalized positions into metre-scale floats before applying the survey translation. `node tools/keyAccess.mjs --check` fingerprints the recipe as well as the geometry. The stone pylon no longer exchanges silhouettes with distance. Keep the smaller casting for water only.

### Auditing split and whole frame timings

Run `node tests/performance.mjs`, then `node tests/performance.mjs --whole`. Compare with `node tools/timerAudit.mjs .test/performance.json .test/whole-frame.json`. For water use `node tests/river.mjs` and `node tests/river.mjs --whole`, followed by `node tools/timerAudit.mjs .test/river/timing.json .test/river/whole-frame.json` with the default output directory. Use the same clean build and browser for both runs. The recorded Git revision cannot capture uncommitted changes.

The audit matches the route at entry because elapsed simulation time can change the last position. It checks each moving frame's draw and triangle counts, times through the completion fence, and locates runs above the CPU submission limit. Different counts limit comparison to aggregate costs. An elapsed sum above wall time indicates non-additive queries. A smaller sum cannot prove independence. Keep the individual budget results in either case.

### Replaying one tree or stair pass

Run `node tests/motion.mjs --m5 pastPrimavera` to replay the same keyboard path and framing as the named route in the canopy suite. The other names are `underPomone`, `galleryTree` and `pomoneAisle`. Use `pomoneClimb` and `pomoneDescend` for reciprocal 16.8 m stair crossings. They read the shared endpoint and verify the landing or pavement elevation. Set `QA_DIR` separately for each run. For a release retain the complete suites as well as the single-route traces. Record split and whole measurements on the same build, even when a series of complete frames has shorter measured duration than the sum of its separately timed stages.

The seven grove batches retain an immutable source-matrix reference at each occupied instance slot. A change of count alone can reveal a valid older suffix. Replacing an entry dirties the shared buffer. Lower sprays use a prefix of the same buffer, and wind runs entirely on the GPU. Changing an existing tree transform in place would break this contract. Replace the matrix when moving a tree. The foliage tests exercise shortening, hiding, restoration and a change of occupants at constant count.

### Shallow bevels and subpixel joints

Where a primitive covers only some samples of a pixel, centre interpolation may extend a colour gradient past both endpoints. This is visible as isolated moving white flecks even on a perfectly closed mesh. The [quay study](../../research/reviews/M73.md#bright-pixels-during-movement) traces covered subsamples and compares quiet controls before changing any geometry. Use matching centroid declarations on the vertex and fragment sides of the affected material. Inspect projected glints on a motion path as well as exact forward and reverse replay. Run `npm run test:west -- apron` for both checks.

The [blue boat](../../src/quayBoat.ts) puts flat deck lights and the landing in separate islands of a shared visibility texture. The 4.55 m platform sits between two deck rows with its own occluders, retaining 32 texels per metre. Use `node tools/boatDecks.mjs` after changing furniture or blockers. `tests/bow.test.mjs` verifies darkening at the actual eight foot locations and the surrounding 70 mm rings. The diagram in the photo only constrains the shape. The model provides the direct and indirect light. Use `npm run test:west -- bow` for the flight corridor and return.

### Loading

Every build ships the heavy pavilions ready-made: [shapes.mjs](../../tools/shapes.mjs) runs the jobs of [jobs.ts](../../src/workshop/jobs.ts) and stores the results without loss, and the workers in [workshop](../../src/workshop/index.ts) unpack them. Then it puts the whole fair together once and keeps the remaining reliefs, and whatever passes through `made()` in [made.ts](../../src/workshop/made.ts). The files follow from the source, so nothing has to be baked or committed. The first build after a change to a shape takes about a minute longer. Last, [light.mjs](../../tools/light.mjs) splits every large shape that its builder left unchanged into a light version, which the site opens with, and the full one, in files by place. [later.ts](../../src/workshop/later.ts) brings those by view, and joined drawing keeps room on the card for each, so that a full shape takes over without anything being joined again. `npm run check:ready` proves that the files change nothing. While developing, and when a file does not arrive, the workers build as described next.

Heavy pavilions are built by the workers in [workshop](../../src/workshop/index.ts). A job in [jobs.ts](../../src/workshop/jobs.ts) runs the ordinary builder and sends the finished shapes back, where the same builder finds them ready. A missing or failed job costs time, never detail. Work moved to a job must need no renderer. It must also leave the seeded sequence alone, because every later draw from it would shift.

Meanwhile `promenade()` in [district.ts](../../src/district.ts) builds the bridge, its shops and the quays on the main thread, because they need neither a worker nor the seeded sequence. `pavilions()` builds the rest in seeded order. Keep new shops and quay work in the first group, and anything that calls `rnd()` in the second.

Measure with `node tools/loadTime.mjs`. Containers have few cores and no graphics card, so judge by the "Performance on a Mac GPU" workflow.

### Graphics pipelines

On the hosted Mac the longest part of loading is neither building nor downloading. The driver builds one pipeline for every pairing of a shader program with a target's pixel layout, and it does so at the first draw, one after another. `node tools/shaderCost.mjs --gpu` measured 46 ms for each large program there. Leaving out shadows, reflections, bounced light or haze barely changed that, so the number of programs matters more than their contents. Every new variant of a material costs load time.

- Give any target that draws the city the shared layout in [viewTarget.ts](../../src/renderer/viewTarget.ts), so that it reuses the pipelines of the main view.
- [prepare.ts](../../src/renderer/prepare.ts) compiles the opening view's surfaces first and the others only after the first frame. The driver works through its queue in order, and one lookup of the first frame waited 6.9 s behind programs that frame does not draw.
- Drawing the bridge and shops early into a few pixels, to build their pipelines while the workers are busy, was tried and dropped. On the hosted Mac's three cores it slowed the workers by more than it saved.

Pipelines also set the frame time. Chrome on a Mac keeps [at most 96 and then drops all but the last 64](https://github.com/google/angle/blob/main/src/libANGLE/renderer/metal/mtl_pipeline_cache.h). By our count a frame that needs more than about 85 rebuilds some of them every time it is drawn, which costs 25 to 40 ms on the hosted Mac. A pipeline is one program with one vertex layout (the type, stride and instance step of each attribute), one target and one blending. `npm run perf:check` counts them per view and the limit is 80. To stay under it:

- Make a new finish a branch or a uniform of an existing program, as [italy/materials.ts](../../src/italy/materials.ts) and [cours/materials.ts](../../src/cours/materials.ts) do. A number in `defines`, or a missing map, makes a new program. For a missing normal map, give a shared one and set `normalScale` to zero.
- [alike.ts](../../src/renderer/alike.ts) evens out finishes that differ only in maps, vertex colours and number formats. It does so by itself for plain finishes and for code that never asks which maps are there (`USE_MAP` and the like).
- Reuse an existing vertex layout. Do not store colours as floats in one mesh and as bytes in the next.
- [blend.ts](../../src/marquetry/blend.ts) lets joined finishes share a program even when their code differs. It lays the shaders beside each other statement by statement and puts what only some of them say behind a switch. Builders write `onBeforeCompile` as before. A finish keeps a program of its own when it is see-through, `BackSide`, flat-shaded or physical, when its vertex layout differs, when it drops pixels and the others do not, when more than 160 statements differ, or when one name means two things in two finishes.
- Data that steps every few instances belongs in a texture, as in [treeCrown.ts](../../src/treeCrown.ts). Each step rate is a layout of its own.

### What walls hide

About half the triangles of a street view stood behind walls. [cover.ts](../../src/renderer/cover.ts) draws the 128 largest plain boxes in view into a small depth picture on the processor. Whatever lies wholly behind it is left out of that same frame, so nothing appears late after a turn. It serves the eye alone, never a mirror or the sun.

- A plain `box` part of the kit with at least 5 m² of wall hides things without further work. Transparent and alpha tested materials do not. A surface shader must not cut holes in such a box.
- Fixed meshes and batches are tested whole, so keep a batch compact. One that spans the site is never hidden.
- Things that stand in great numbers belong in a [Crowd](../../src/renderer/crowd.ts), which chooses among small clusters, as the city's trees do.
- A mesh whose vertex shader moves it by more than 0.3 m must set `frustumCulled = false`, or it may vanish early.
- To check, draw the same view with `Cover.prototype.hidden` returning false. Single pixels may differ in hairline seams between walls, where the full scene leaks through.

### Joined drawing

On a Mac every separate object costs 10 to 20 µs and a piece of a joined object about 1 µs, so the number of objects decides more than the number of triangles. [joined.ts](../../src/marquetry/joined.ts) therefore takes all fixed parts apart after the scene is built and puts those with one finish into one object. Before each pass it chooses the pieces in view, and one call draws them. Places and colours are in a texture, which costs nothing measurable. Builders do not need to do anything: make meshes as usual, and share finishes.

A mesh is joined when it is opaque, uses `MeshStandardMaterial`, casts and receives shadow like its neighbours, and has no draw hooks. Some things need a word from the builder:

| What the mesh does | What to do |
|---|---|
| Swaps its shape with distance | `hasVersions(mesh, { shapes, cells })`, finest first, with the largest thing each leaves out in metres. Or use `T.LOD` |
| Draws fewer triangles with distance | `thinsBy(mesh, share)` |
| Is filled again as the visitor walks | Give `instanceMatrix` dynamic usage and set `boundingSphere` |
| Hangs from something that moves | `movesAlone(group)` |
| Needs to know who looks at it | `whenSeen(mesh, tell)` |
| Carries a number for each copy | One instanced attribute of up to four parts |
| Shows, hides or changes layers | Nothing. The mesh object still decides |
| Changes its own transform, vertices or triangles later | Not possible. Give it a draw hook, so that it stays apart |

- After the join a mesh is no longer in the scene. `scene.traverse` does not find it. `joinedIn(scene).groups` lists the parts.
- To draw the whole scene with one finish, use `renderWith()` instead of `overrideMaterial`.
- Finishes that differ only in `side` share a program when joined.
- A joined part may only change the state of the card through `renderer.state`. Told directly, the card and three's record drift apart, and the next picture shows the backs of walls.
- Normals are kept as four short numbers, whatever the builder made.
- The lists of a group hold every piece of the fair. A piece left out costs the card almost as much as a small one that is drawn, so each view gets short lists of its own (`pack`) with only what it draws, and neighbours in one shape joined. The sun and other passes that choose while they draw send stretches of the full lists instead.
- To change what is chosen in a frame, touch only the pieces in use (`used`, `many`). Going through all of them, or into each of the 14,500 parts for its box, took 5 to 7 ms a frame.
- `renderProbe.loose = true` sends the stretches again, to compare.
- A place can come later: `joinParts(renderer, scene, fine, true)` joins what is there, and `joinedIn(scene).add(place)` joins the rest, with the same finishes and so without compiling. `send(bytes)` puts part of its shapes on the card and tells how much is left, `show()` draws it. Call `forget()` after the last place. Each place adds its own groups and so draw calls, so prefer a few large places.
- `npm run check:joined` finds parts that are lost, drawn twice or not whole, and compares six views.
- To compare, set `renderProbe.apart = true` before the scene opens. Everything is then drawn one by one. `node tools/joinedCost.mjs --gpu` times both.

### Simpler shapes far off

[tiers.ts](../../src/renderer/tiers.ts) makes up to four simpler versions of every template of the south esplanade, by moving its corners onto a grid. A rod or slat thinner than the grid used to collapse to a line. A row of them is far larger than one, so chair backs, balusters and wire cages lost their parts beyond 28 m. A surface that would lose more than a sixth of its area now takes a finer grid, and stays whole when none will do. `tests/tiers.test.mjs` checks a thin rod at several angles.

### Pictures at the size they are seen

A picture of 2,048 dots on a sign that fills 200 pixels needs only its smaller sizes. [keep.ts](../../src/renderer/keep.ts) keeps each picture on the card at the size that the nearest thing using it can show, and fetches the finer sizes as the visitor comes closer. Fair pictures loaded through `Pictures` or `fetchPicture` take part by themselves. They also open that way: a build puts small versions in one file ([smallPictures.mjs](../../tools/smallPictures.mjs)), and `keep.ts` fetches the full ones that the opening view needs, or that it cannot judge, before the first picture.

- The most stretched part of a shape decides, so an atlas with one enlarged swatch stays large. Give enlarged parts their own picture.
- A picture stays whole when its finish cuts holes with it, when it is filled again later, when its coordinates are turned, or when the shader reads it in a way that [reads.ts](../../src/renderer/reads.ts) cannot follow.
- Finer sizes are asked for one second ahead of the walk, and for the end of a flight when it starts. One that comes late sharpens gently.
- It never drops sizes while the pictures fit in 350 MB. Tools that open the scene without a start view keep everything whole.

### Profiling the first build

Use `node tests/construction.mjs` for nine uninstrumented browser builds. The browser version, section times per build and summary are saved in `.test/construction.json`. Set `QA_DIR` to retain separate trials. Use measured total elapsed times when comparing builds. Summing separate section medians can give a different result. Compare the median through assets and both builders as well as each section. For attribution run `QA_DIR=.test/profile node tests/construction.mjs --profile`. Open the resulting `construction.cpuprofile` in Chrome DevTools Performance. The terminal shows samples inside the district builder attributed to the closest project source, including time spent in libraries called by it. Locations refer to Vite's transformed modules. Sampling changes the timing. Keep the two runs separate.

In [M74](../../research/reviews/M74.md#construction-experiments) the largest gain came from reusing column work and the existing indexed normal routine. Apply `setSmoothNormals` only to fresh indexed triangles with tightly packed Float32 positions. Preserve vertex order, diagonal choice, duplicated edges, UVs and the existing sliced normals at the transition into the plaster. Compare attribute and index bytes before accepting a faster builder.

### M79 · Inspection routes for glass and indirect light

For an oblique glass fault, separate the visible layer before changing reflection resolution. Run the following serially in the same checkout. The last invocation uses the same geometric test with the stock removed from the colour pass.

```sh
node research/folded-paving.mjs
node tests/doorRead.mjs
npm run build
node tests/motion.mjs --m5 cases
```

[The angle test](../../research/reviews/M79-glass.md) compares the analytic paving estimate to hits on the actual pavement. The second test maps a fixed camera sweep across the folded panes. The third partitions the same wide rectangles at occluding boundaries obtained from ray tests. Keep the broad and isolated results. A small clear-pixel error rate can coexist with visible flicker on the wire itself.

Three’s colour compile misses shadow-only depth variants outside the initial light volume. A measured mid-walk compile triggered the new startup step. Prepare a zero-count instanced representative per distinct variant of standard caster. Include effective side, map, instance colour, normal and depth alpha-test features, including the 0.5 threshold Three uses for alpha-to-coverage. Share the attributes. Keep program references for the lifetime of the single renderer. Revisit the feature list on changes to Three, caster materials or the shadow mode. The two extra 16.8 m production walks check link queries, compilation and final position while the camera crosses the cases.

[Street-facing display](../../research/reviews/M79.md#the-avenue-window). The opening approximation in [roomLight.ts](../../src/renderer/roomLight.ts) currently assumes a +X normal, a clear rectangular aperture and the first directional light. The cabinet material and position live with the exhibit. The stage uses the same near-field exposure bake as the aisle. Regenerate with `node tools/pleyelSky.mjs` after a change to the display. The ordinary check verifies the baked visibility against the actual transformed triangles. The diffuse term is an estimated street return. It has no full-scene occluder test or colour bleeding from the other room walls.

[Pomone](../../research/reviews/M79.md#pomone). Keep all paint on the plaster shading path. Differentiate a continuous coordinate field before switching between atlas regions. Pad a signed region with its neutral byte, 128. Test the small view and a grazing walk as well as the two full exposures. The first atlas arrangement preserved registered detail at 1024 px but left only 22 texels per metre on a wall visible up close.

## Surface masks and occlusion checks from M83

**Filtering across drawings.** Pack different chart regions in one texture channel only if blank material has the same numeric value across their borders. A mip can straddle two regions even when neither visible UV reaches the boundary at full resolution. In the [Pomone drawing](../../tools/pomoneGold.py) the entire alpha channel uses 191 for unpainted plaster. Values above it lighten the plaster and values below darken it. The texture stays opaque in the material. [Geometry tests](../../tests/pomoneGlazing.test.mjs) cover the blank gutters, the signs of actual marks and visible intervals on the assembled faces. Measure luminance in both photographs before assigning depth to a bright stroke.

**Explicit opaque solids.** A bounding box containing a wall cannot prove the wall hides anything. The builder can register an inscribed box, entirely inside unchanged opaque geometry, with [registerSolid](../../src/renderer/occluders.ts). The primary eye projects the extremes of the candidate backing against the inset solid. One solid must cover the full bound. Do not register a profile with holes, moving vertices or a translated surface unless the box stays solid in every state. Keep the [visibility comparison](../../tests/visibility.mjs) against the uncropped primary render including an eye that actually exercises the rejection. Preserve secondary, near-plane and shadow submissions. The [review](../../research/reviews/M83.md) separates triangle counts from observed frame time.

## Reprojected detail checks and wall transfer · M84

Use the same eye on every run. Capture the actual renderer with the animation clock held fixed, then project points on a known surface into each frame. Subtract adjacent luminance samples after bilinear resampling at pixel centres. As a second diagnostic compare each sample to the mean of its neighbours over time. Exclude points that leave the crop. The glass reflection and the metal beads in front of the trellis have real parallax. A nonzero residual is expected. Inspect the frames as well as the means.

```sh
node research/pomone-motion.mjs .test/upper
node research/pomone-motion.mjs .test/upper --measure
node research/pomone-motion.mjs .test/bay --arcade
node research/pomone-gate.mjs
```

The first three commands cover 21 frames per pass. Use separate output directories for each revision and route. For the registered historical views see the [drum](../../research/reviews/M84-drum.md), [garden](../../research/reviews/M84-extent.md) and [trellis](../../research/reviews/M84-trellis.md) measurements. The last command estimates the diffuse response of the assembled entrance relative to its district shelter. Keep this scene-specific fit in the model. It costs one scalar interpolant in the plaster program and leaves direct sunlight and specular response alone. The test under the coping shows exactly where this simple fit fails.

**Material scope.** The existing pomoneGold.png file stores coverage. Its runtime binding is pomonePaint. Sample the atlas once with gradients taken before wrapping, confine signed paint to diffuse colour and compute the projecting bead normals separately. The upper window drawing wraps through 16 extra columns on either side. Keep the margins vertical to the strip neutral.

**Cost checks.** Count the actual mesh after hidden-face removal. The former pier limit included 70 four-face bosses. Account separately for the two extra faces per boss by inspecting connected components. The new bay includes the grille and has its own limit of 3,072 triangles. Preserve the former 2,039 triangles per bay in the general garden budget. The seating check intersects each independent detail with its underlying ribbon, backing or tie. Contact with a second loose bead alone is insufficient.

## Subcell diffuse exposure · M85

The district grid is too coarse to represent the light on two sides of a step. Where that produces a measurable error, a kit batch can supply two optional float attributes. The indexed template owns skyDiffuse per vertex. Use a negative value to retain the district computation, and split vertices at the boundaries of treated faces. The instance table owns skyScale, in placement order. Use a separate material variant before applying the air and shadow hooks. The shader interpolates their product, replacing only the incoming diffuse exposure on selected faces. Test both bind orders with a plain object using the same base material. Reordering, merging or compacting the instances requires keeping the scale table in lockstep.

The [garden flight](../../research/reviews/M85-risers.md) uses 24 vertex floats and nine instance floats. Its single extra batch contains the existing boxes. The [authoring study](../../research/pomone-risers.mjs) uses a diffuse integral relative to open horizontal irradiance. Applying this to an environment already weighted by direction is approximate. The actual rendered risers and tread boundaries are the second check. Direct sun, surface normals, specular light and collision are independent of the coefficients.

A sharp ground-height cutoff in the mineral finish can run through low vertical surfaces. Inspect both sides of a corner from just above grade. The coverage rule now takes upright orientation into account. This changes other low facing stones and posts in the same kit. Check Britain and Primavera as well as the terrace.

```sh
node research/pomone-risers.mjs
node research/pomone-gate.mjs --rear
node --test tests/garden.test.mjs tests/pomoneGlazing.test.mjs
node tools/galerieChart.mjs
```

The last command redraws the gilded fascia of the Galerie des boutiques from the same traced pieces as its relief. Rebuild the shop probes and dining field after a district shelter bake.

## Small shadows and input latency · M86

One shadow texel covers nearly 47 mm in a 96 m map. Under a thin overhang the samples can generate strongly periodic false light. First measure the period using the projected axes of the light and independently verify the real section. On Pomone, the sun ray crosses one plane at the lip. Testing the octagon at that point supplies missing near-field occlusion for the receiving plaster. The correction is local to the material, with a single directional light. It multiplies direct diffuse and direct specular while retaining the existing occlusion from other objects. Do not assume an octagon, that light configuration, or a fixed azimuth in the general shadow renderer. Validate both penumbra width and light outside the shadow. See [measurements](../../research/reviews/M86.md).

### First movement

Run from the checkout root with the built site. The diagnostic opens a new document per arm with the same Chrome channel, view, held mouse, Shift+W and idle interval as the M5 avenue walk. The first arm in each pair alternates. To diagnose a hosted site, set SITE_URL to its full index URL. The normal simulation pays no cost.

```sh
npm run build
mkdir -p .test
node tests/startMotion.mjs 3 > .test/first-motion.ndjson
node tests/motion.mjs --m5
```

Each line records the listener, pose before the event, first changed pose, CPU submission, animation callbacks, draw intervals and browser Event Timing when available. No per-pass GPU queries are issued. The paired arm submits one fence at the first changed frame and polls it asynchronously. Its first successful observation includes any waiting in the queue and polling delay. Comparing the two arms can reveal disturbance by the fence. Neither a callback nor a fence establishes when the display lit up. Keep the official route and separate component budgets.

The prior [M85](../../research/reviews/M85.md) had 17 passing M5 routes at 59.73–59.87 completed fps, four missed frames, no late callbacks, links or program growth. Whole GPU frame p95 was 15.09 ms on the street and 14.20 ms on the river. The separate street GPU scene and contact medians were 8.04/5.04 then 8.37/5.09 ms against limits of 8/5. A paired M84, M85, M85, M84 repeat gave 8.10/5.51, 7.78/4.97, 9.35/6.85 and 7.56/4.93 ms. Both releases missed once and passed once in that comparison. The M85 river scene median of 10.24 ms fell to 8.01 ms on repeat. Preserve the misses when interpreting these measurements.

## Storefront checks

Use the same physical face IDs for the walking captions, inventory, camera census and tests. The allocation, reconstruction and photographic source can disagree. Keep those facts separate. A source without a registered camera opens in place. Use one marker at the midpoint for a photograph spanning adjacent windows.

- `node tests/orbs.mjs` checks source and camera markers on both inputs. The tests intercept outbound document requests and verify the URLs. Check the actual documents separately.
- `node tests/motion.mjs --m5 district` runs ten routes, including verified crossings of the three long shop windows added in M94. Run without other GPU work. Record the slowest route and repeat outliers in isolation.
- M93 assembled geometry used 62,566,359 upload bytes and 63,541,207 allocated bytes. Normalized attributes on the ground mesh recover room for physical letters and stock. Budget reflection textures separately.

M94 used 62,753,496 upload bytes and 63,728,344 allocated bytes. The four replacement windows cost 187,137 upload bytes after removing obsolete inventory. The stage has one additional material batch for dielectric glass in direct sunlight. The earlier solar disc saturated more than four thousand pixels. Check a central frame and a lateral displacement in both directions. A distant reflection should stay fixed for constant yaw while the merchandise moves across the screen.

For local source photographs, store the detail as x, y, width, height and native source width. Keep the native image unmodified and apply the framing before assigning the image URL. The test measures the source bounds from the rendered DOM at both viewport sizes. A marker refers to a source record. The evidence note can additionally name a second exposure or identify a reflection in the shop opposite.
