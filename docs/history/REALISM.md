# Realism push

This is the active plan from 21 December 2026. It replaces the priority order in [PLAN.md](PLAN.md). The evidence rules, camera registrations and findings in [FEEDBACK.md](../feedback.md) still apply.

Simon's brief: the walk should look extremely realistic, and it still reads as a fake 3D simulation. The shapes and textures lack detail. The ground, sky, trees and foliage don't look good. New and experimental techniques are welcome. A steady 30 fps on the M5 Mac is the floor (Simon, 21 December 2026, replacing the earlier 60 fps goal); slower devices matter less. Spend the extra frame time on realism.

## What the review found at 8cb536c (M95)

- Camera registration and massing are strong in the matched views. Recent milestones mostly refined sub-centimetre paint and joints at Pomone, which a visitor rarely notices.
- South of the first pavilions the main axis is mostly placeholder boxes with flat dark windows. All 132 map features carry plan evidence only, and 60 use the generic `hall` form. Flower beds in `landscape.ts` are coloured polyhedra.
- The ground is one low-contrast noise pattern from the bridge to the Dome, with no gravel, edges, tracks, damp or litter.
- Trees are sparse, pale and small. The photographs show dense, dark, mature rows.
- Outside a few baked shops, indirect light is a hemisphere light, one environment map and a grayscale sky-visibility volume. Shadowed walls look flat and there is no coloured bounce. One 2048 px sun map covers the view.
- The Seine renders teal. The plates suggest a darker, browner, more reflective river.

## Performance baseline

- Measured on the M5 in the Claude desktop browser pane, walking on the bridge: about 4.3 ms median and 5.5 ms p95 of JavaScript per frame. At another bridge position, 530 to 720 draw calls and 2.3 to 3.3 million triangles per frame.
- That pane caps WebGL near 30 fps even for an empty canvas, so it cannot show headroom. Use Chrome and `npm run perf:m5`.
- The M94 log recorded GPU p95 of 9.95 to 14.77 ms per route in headless Chrome. That was not remeasured. If it holds, a 33.3 ms frame leaves room to roughly double GPU cost. That budget is shared by all streams.

## Engine decision

Stay on WebGL 2. Most custom shading hooks into Three's GLSL, and a WebGPU port would delay every visible improvement. Put the expensive work offline: the sun is fixed and nearly everything is static, so path-traced light can be baked and sampled cheaply.

## Workstreams and file ownership

Each stream works on its own branch. Shared files have one owner; others ask that owner for a hook.

| Stream                   | Work                                                                                                                                                                                                                                                                                          | Owns                                                                                     |
| ------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| A. Light, sky and camera | Coloured spherical-harmonic probe volume baked by path tracing, replacing the grayscale volume. Near and far shadow cascades with contact hardening. Half-resolution horizon-based occlusion. Trial temporal antialiasing against 4x MSAA. Sharper sky, photographic tone curve, light glare. | `world.ts`, `parisLight.ts`, `renderer/{contact,sky,shadow,air,shelter,sunlight}.ts`     |
| B. Ground                | Scanned gravel, sand, setts and asphalt with hex tiling and height blending, close-range parallax, curbs and gutters, cart tracks, damp patches, leaf litter.                                                                                                                                 | `ground.ts`, `renderer/mineral.ts`, new `ground/`                                        |
| C. Trees and planting    | Mature trees from scanned leaves and bark, light through leaves, crown self-shadowing, baked octahedral impostors at distance. Real flower beds, hedges, lawns, climbers.                                                                                                                     | `foliage.ts`, `tree*.ts`, `landscape.ts`, `quayTrees.ts`, `quayBeds.ts`                  |
| D. Building surfaces     | Scanned plaster, stone, timber and metal; bevels, joints, variation between panels, restrained runoff; depth behind windows. Buildings stay newly built.                                                                                                                                      | `streetMaterials.ts`, the finish code in `district.ts`, `kit.ts`, `renderer/surfaces.ts` |
| E. South esplanade       | Replace boxes: Collectionneur, Studium Louvre, Lalique fountain, Cour des Metiers, the four wine towers, Sevres urns, Mulhouse, galleries.                                                                                                                                                    | One new file per building; its call site in `architecture.ts`                            |
| F. Cours-la-Reine        | Poland, Japan, Sweden, Monaco and the Concorde gate.                                                                                                                                                                                                                                          | One new file per building; its call site in `architecture.ts`                            |
| G. River and backdrop    | Seine colour and ripples, quay stone, Grand Palais, skyline, Dome.                                                                                                                                                                                                                            | `renderer/river*.ts`, `quay*.ts`, city backdrop                                          |

A lands its lighting interface first, because every other stream is judged under it. B to G can begin on geometry and assets meanwhile.

## Comparison photographs: 22 to about 40

Candidates already in the archive, to be fitted by the stream that builds the subject:

- E: A47957S (wet avenue), A45486, A45561S, A45506, A45551, A45494, A45579S, A45514, A45549S, A46215S, A45415, A47055S, A45557S, A47114
- F: A45677, A45712S, A46150S, A45526, A45403, A47212S

Fit each camera before detailing its building. Keep a second exposure back as a check where one exists. Bring the current 22 up under the new light, trees and ground instead of tuning each alone.

## Milestones

1. Light, ground and trees on the bridge and first forecourt. This sets the look.
2. The central avenue to the Collectionneur and Studium Louvre, with their comparisons.
3. The south end, towers, fountain and Cour des Metiers.
4. Cours-la-Reine, river and backdrop.
5. Whole-walk pass on the biggest remaining tells.

## Order of work, 22 December 2026

Simon's feedback after the second release, ranked. Each item merges as soon as it is ready.

1. Trees and foliage rebuilt from the ground up, with the Gant garden stand.
2. Murals taken from the photographs, and real statues.
3. The wine towers and the galleries on the south esplanade.
4. The Polish roof, then the Belgian frieze.
5. An aerial pass, after the new trees.

A catalogue of sources, shown in the scene, runs alongside.

## Accepting a change

- Cross-reference with period photographs wherever one exists, in every stream. Before building, find the photographs that show the thing and work from them. In the review, put the photograph beside the same view and name what still differs. Where no photograph exists, say so and mark the detail as inferred.
- No people for now, by Simon's decision on 22 December. Statues and carved figures on the buildings stay.
- Rank remaining work by how far each view is from its photograph, not by eye alone.
- Judge fixed walking views at full size, before and after, as well as the photo pairs. Ask first what gives it away as a render, and work on that.
- Outline scores guard against regressions. They do not measure realism.
- Walking routes must hold a steady 30 completed fps on the M5, with whole-frame GPU p95 within 28 ms to leave margin. `npm run perf:m5` still asserts the old 57 fps limits. Stream A updates those budgets; until then read its reported numbers against this target.
- Measure and report the cost of each stream's change on its own, since the budget is shared.
- Every milestone ships with direct links to the changed views.

## Assets that need internet access

CC0 scans from Poly Haven and ambientCG (B, C, D). Full-resolution plates from Wikimedia Commons and the Albert-Kahn collection (E, F). Record source and licence for each.
