# Paris 1925

[Open the exhibition](https://simonlast.org/paris-exposition/) · [Scene atlas](research/atlas/README.md) · [Research and image credits](research/README.md) · [Feedback](FEEDBACK.md) · [Tracker](TRACKER.md) · [Project plan](PLAN.md) · [Rendering, performance and world streaming plan](ENGINE.md)

An explorable exterior study of the Paris decorative arts exhibition. The first release tests the walk, geography, architectural silhouettes and relationships between historical sources. It includes two bridges, the Invalides axis, both riverbanks and a partial western extension toward the Pont de l’Alma. Ten viewpoints introduce the grounds. The map contains 132 features including split building wings, galleries, gardens and individual runs of shops.

The [Rue des Boutiques](https://simonlast.org/paris-exposition/#1,1.339,-24.007,1.72,89.026,0.116,0,-1,explore&match=A47195) on Pont Alexandre III is the first detailed lighting and materials study. Press H to hide or restore the interface. Use `npm run repro -- 2` to revisit this viewpoint. [Bridge sources and material credits](research/bridge.md) distinguish the documented architecture from the interpretive details.

The [future comparison queue](https://simonlast.org/paris-exposition/#0,70,94,29,-37,-11,1,-1,archive&tab=4&page=0) separates unregistered photographs from scored cameras. Use `npm run compare -- --study` to inspect [partial camera fits](research/bridge-survey/may-depth.md) locally.

Open [Comparisons](https://simonlast.org/paris-exposition/#0,70,94,29,-37,-11,1,-1,comparisons) for the ten photo pairs. Select either image, click a detail to zoom, then drag to pan both sides. Use the arrow keys or the chevrons to change pairs. Press 0 to fit the whole image or Escape to return. **Go to view** opens the corresponding camera in the world.

Hover over a glowing point to preview the photograph taken there. Click or tap to compare the scene. The [ten paired views](research/survey.md) include both banks, the bridge, Britain, Pomone, Primavera and three shops. **Match photo** opens an estimated camera beside the uncropped preview. **Walk from here** leaves the comparison at that position. Other **Visit location** links take you to the general area. Run `npm run compare` to record all ten pairs in `.test/comparisons/`. Add `-- --details` for 33 close comparisons covering all ten photographs. Run `node tools/outlines.mjs --details` to check where the contours and shading agree. Run `npm run survey` afterwards to see all ten pairs together.

To work on one feature, capture only its relevant views. Use a separate directory so a subset never replaces the full report.

```sh
COMPARE_IDS=A45534,A45536 COMPARE_DIR=.test/portal npm run compare -- --details
COMPARE_IDS=A45534,A45536 COMPARE_DIR=.test/portal node tools/outlines.mjs --details
```

To investigate a slow pass, run `npm run build` then `node tests/performance.mjs --isolate=contact`. Substitute `scene`, `windows`, `river` or `none` to change the measured stage or omit GPU timers. Each control follows the same walk and tracks completion, storing a separate `.test/isolate-<stage>.json`. These runs diagnose query overhead. Keep the whole-frame and all-pass measurements in the release suite.

For the upstream flight, use `npm run test:river -- --whole` to time complete GPU frames and `npm run test:river` to isolate passes. Each measures the same 2.75 seconds of movement after warm-up. Both record the time for the GPU to finish after key release. Compare `.test/river/whole-frame.json` with `.test/river/timing.json`. Small passes can alter each other's timings on a tile GPU. Both sets of limits apply in QA.

[Stand beside DELZA at 18:30](https://simonlast.org/paris-exposition/#1,17,-2.5,1.72,-70,4,0,-1,explore) or [look down the Rue des Boutiques](https://simonlast.org/paris-exposition/#1,2,1,1.72,157,2,0,-1,explore). The walking light is set for 18 June 1925 in Paris. Cloud motion stops for historical comparisons and reduced motion.

## Western quay

[Open the photo comparison](https://simonlast.org/paris-exposition/#0,-48.749772,79.259918,1.72,29.496137,-0.2359,0,-1,explore&match=751) · [Inspect the arch](https://simonlast.org/paris-exposition/#0,-31,60.25,-5.25,94,12,1,-1,explore) · [Review the bronze](https://simonlast.org/paris-exposition/?study=ronde)

Choose **Scorecard** on the quay comparison to inspect the eleven projected landmarks, missing and excess contours, opacity overlay and independent critiques. Read the [three rounds of review](research/reviews/west.md) for visual limitations. The bronze and the wider scene remain open studies.

## Explore

Start walking from the bridge. Drag to look, use WASD or arrow keys to move and hold Shift to move faster. On a touchscreen use the direction pad. Space changes between walking and flight. In flight, use E and Q or the wheel for altitude. To land, first fly over an open path. M toggles the plan. Home returns to the opening view.

Open **Field notes** to see the corresponding record. **Compare with scene** places a photograph over the live view. Adjust the opacity and move the camera to compare silhouettes. This is a manual visual comparison. Use **Match photo** in the archive for estimated camera registrations. Use **Share** to copy a view link. Open **? → Report an issue** to prepare a GitHub issue with the current view and revision. Review the link before submitting. It includes the window size and, in the archive, the current search.

Search the map using French names or plan numbers. Several plots share a number. Choose an individual footprint to select that part of the complex. The archive searches the current tab. The 89 local photographs are a subset of the 825 linked image records. Open **Full scan** on any of the 19 high-resolution records for the original JPEG. The report plates are another catalogue, with 1,248 entries.

[Fly toward the bridge in afternoon light](https://simonlast.org/paris-exposition/#0,108,18,7,-95,-12,1,-1,explore) or [walk up the garden steps at Pomone](https://simonlast.org/paris-exposition/#0,39,129.81,1.72,90,-10,0,-1,explore).

## Reproduce a report

After installing dependencies, run one command with the quoted link from the report. A temporary local server opens this checkout at the reported camera position, viewport, pixel ratio and touch setting. Panned maps, selected plots, archive tabs, searches, result pages, field notes and comparison opacity travel in the link. This captures a view, not the sequence of inputs leading to it.

```sh
npm run repro -- '<view link>'
npm run repro -- 6
npm run repro -- 6 --open
npm run trace
```

A number selects a stop from 1 to 10. Add `--open` to interact and press Enter in the terminal to finish. Each run replaces the files in `.test/repro/`. The screenshot shows the rendered frame. The JSON file records both revisions, viewport and browser errors. The trace records the local run. The tool leaves Git untouched. To compare revisions, run the same link in each checkout and save the first capture before repeating. The live site loads the current deployment.

## Development

Use Node 24 and Google Chrome. The site needs WebGL 2. No backend, API keys or database service are required.

```sh
npm ci
npm run dev
npm run check
```

The check command type-checks and builds, verifies the spatial model and archive, then starts an ephemeral production preview under the Pages path for Playwright. It captures desktop and touch screenshots in .test/. Inspect all viewpoints for clipping, visibility, scale and overlap. To check the published version and measure moving frame times run the following.

```sh
npm run test:live
npm run bench
```

After pushing, run `npm run verify:pages -- linaDisplay floatRail grid` with the GitHub CLI installed. The command waits for this commit’s Pages deployment and reopens the named links, then tests desktop and touch, both comparison layouts and a departure from each archive camera. Omit the names to check the grid alone before the browser suites. Use the resulting files under `.test/snapshots/<revision>/` to inspect and share the same view.

Pushing to main runs the checks on GitHub Actions. A successful run deploys only dist/ to GitHub Pages. Relative asset URLs work under the repository path. Published share links include a revision query to refresh the entry page. Recent immutable assets remain available for six hours so that cached copies of the page can still load during deployment. Photos and indexes are local. The external archive and museum links remain third-party resources.

## Architecture

- **Space**. tools/plan.py transcribes the source document into src/places.json. src/model.ts owns the metre-scale convention, collision tests, viewpoints and approaches. src/chart.ts draws both maps from the same data.
- **Scene**. src/world.ts owns the Three.js renderer, camera, sky, light and reflected river. src/kit.ts batches repeated geometry in spatial groups. Bridge, building and landscape constructors are independent of the catalogue and UI. Static shadows and reflections are reused. The renderer caps frame resolution and reduces idle redraws.
- **Interaction**. src/main.ts coordinates the active view. src/controls.ts handles input, src/directory.ts handles map navigation and src/references.ts handles the archive and credits.
- **Evidence**. Regenerate and inspect the catalogues using the [research instructions](research/README.md). No Python packages are needed for the site build.

## DELZA lighting and performance

[Walk up to DELZA](https://simonlast.org/paris-exposition/#1,11.25,-2.8,1.72,0,4,0,-1,explore). After changing its geometry run `npm run daylight` and commit the updated visibility field. Run `npm run check`, `npm run test:reflections`, `npm run test:weather` and `npm run perf` before publishing renderer changes. The [engine guide](ENGINE.md) covers the regression budgets, trace format and plan for rendering larger districts.

## Next fidelity pass

Extend the measured stretch from DELZA to a neighbouring bay. Check the joints from both historical and walking views. Test glTF models, physically based materials and compressed textures at walking distance. Preserve the collision envelopes, primary-source records and world coordinates when replacing a model. Profile frame time, download size and memory on the same route after each change. Target 16.7 ms per moving frame on a reference desktop and check actual phones separately.

The simulation has no visitors or shop mannequins. Sculptural figures remain part of the architecture. Future visitor work should start with a small group following walkable paths, with skeletal animation and localized, spatialized conversations. Test interactions between visitors and their surroundings on that route before scaling up the population. Interiors, crowds, voices, full landscaping and calibrated historical camera matches are outside this release.

## Camera stations

The [future comparison queue](https://simonlast.org/paris-exposition/#0,70,94,29,-37,-11,1,-1,archive&tab=4&page=0) separates unregistered photographs from scored cameras. Use `npm run compare -- --study` to inspect [partial camera fits](research/bridge-survey/may-depth.md) locally.

Open [Comparisons](https://simonlast.org/paris-exposition/#0,70,94,29,-37,-11,1,-1,comparisons) for the ten photo pairs. Select either image, click a detail to zoom, then drag to pan both sides. Use the arrow keys or the chevrons to change pairs. Press 0 to fit the whole image or Escape to return. **Go to view** opens the corresponding camera in the world.

Hover over a glowing point to preview an archival photograph. Click, tap or use Enter to compare its view, then choose **Walk from here**. H hides the markers with the rest of the interface. The [survey](research/survey.md) records the checked views, remaining discrepancies and how to repeat the checks.


Run `npm run snapshots -- lantern quay` after building to open two fixed walking or flight views, check the restored camera and save the image and copied link to `.test/snapshots/local/`. Omit the names to check every fixed view. Use `npm run snapshots -- --live` to require the deployed revision, with results saved under its commit ID. The list in [tests/snapshots.mjs](tests/snapshots.mjs) complements the ten matched cameras in `npm run test:cameras`.

For the western quay use `npm run compare -- --west` to inspect the paired crops and fixed views in the same light. Use `npm run snapshots -- oak yellow hall bollard prism` to check the shared cameras in the interface. The oak and yellow views are low flight routes along the centre of each deck. Run `npm run test:west` to retrace the river route. Add `-- oak`, `-- yellow`, `-- north`, `-- apron` or `-- bow` for individual routes. Run `npm run snapshots -- westSalon eastHatch pomoneDescent bowPlate seatBack curbAlong` for the two painted walls, stair, boat and curb.

Run `node tools/boatDecks.mjs` to regenerate the visibility texture after changing fixed deck geometry. The build checks the input and baked data with `npm run check`. The [furniture survey](research/bridge-survey/furniture.md) and [north landing study](research/bridge-survey/north.md) describe the image controls and limits.

For the full desktop and touch checks, hardware profiling and comparison sheets, run `npm run qa` locally and `npm run qa -- --live` after Pages deploys this commit. The live suite verifies the revision in the shared link. The larger detail crops use the local source modules. See [hardware requirements and limits](ENGINE.md).

### Checking the links sent for review

After Pages has finished deploying, run `npm run test:cameras -- --live`. The test opens each match via the archive, checks alignment and the published build, reloads the copied desktop link, then leaves the photograph on foot on desktop and touch. It writes screenshots and the ten desktop bookmarks to `.test/cameras/`. The bookmarks are published together in `links.json` only after every route succeeds. For a local preview use `npm run build && npm run test:cameras`.

Wait until deployment completes before requesting a new version URL. A CDN can cache the previous entry page even under a new query. Use the exact URL written by the check, including the explicit `index.html` path. The build key identifies the capture, it does not pin a deployment.
