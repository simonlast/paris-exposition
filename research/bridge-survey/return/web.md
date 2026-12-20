# Bridge web deviation

Run `node research/bridge-survey/return/web.mjs` from the repository root against the generated ironAccess.json. The check reads the selected web and constructs its unreduced counterpart in memory. It does not rebuild the iron, draw the scene or change any asset.

## Why the first trial failed

The initial meshoptimizer trial reduced one web from 115,636 to 103,600 triangles. Its nominal 0.005 error did not enforce a 5 mm surface tolerance. The worst sampled displacement was 48.58 mm at a scroll turn. Of the 6,677 deleted vertices, 2,534 exceeded 5 mm. Even surviving vertex normals rotated up to 40.93° in world coordinates. This was particularly risky on the shoe edges and small curls.

We first removed 1,548 buried or coincident internal triangles per web. At that step the remaining 114,088 triangles matched their original positions, colours, normals and winding. The omitted faces were 692 in transverse boxes, 286 in ribs, 288 in posts, 24 in outer pilasters and 258 at the matching centre-plane interface. A separate comparison targeted those faces from eight locations, including both western lenses, with front- and double-sided intersections on both halves. All 24,768 first-hit depths agreed to 0.1 mm. This comparison concerns visible geometry. An occlusion sample starting inside a solid can still see internal faces, so lighting was rebaked.

## Measured compiler

The second compiler scores each proposed edit in world metres, checks both directions, and accumulates the normal change at neighbouring vertices. The selection kept 94,741 of 100,758 vertices and 103,975 of 114,088 triangles per half. Figures below describe the tested selection. Any later bake should be measured again.

| Samples | First trial p95 / max (mm) | Measured p95 / max (mm) | Measured count over 5 mm |
| --- | ---: | ---: | ---: |
| Raw → compiled vertices | 1.109 / 48.578 | 0.489 / 6.915 | 1,232 / 100,758 |
| Raw → compiled centroids | 3.382 / 26.520 | 1.449 / 4.491 | 0 / 114,088 |
| Raw → compiled changed edge midpoints | 8.775 / 39.780 | 3.146 / 6.737 | 270 / 83,199 |
| Compiled → raw vertices | 0 / 0 | 0 / 0 | 0 / 94,741 |
| Compiled → raw centroids | 2.767 / 24.875 | 1.680 / 5.419 | 2 / 103,975 |
| Compiled → raw changed edge midpoints | 9.338 / 35.148 | 3.962 / 6.919 | 1,366 / 52,860 |

Retained world-space normals rotated by 6.45° at p95 and at most 20.52°. The test gates the compiler’s 9 mm sample tolerance and 0.936 normal dot threshold with a small allowance for quantization. The figures are independent nearest-surface queries via a triangle BVH. They cover every vertex, all centroids and three edge midpoints per changed triangle. A shared edge can be counted twice. An identical indexed face has zero error. The other half of the bridge is rotated 180°. Both meshes use the runtime transverse scale and skew, and normals use the inverse transpose. Percentiles use unweighted nearest ranks.

For changed centroids front-facing and first visible on the western web, each point and its closest target are projected through the matched lens. In raw → compiled and compiled → raw order, maximum offsets were 0.97 and 1.09 native pixels for Rol 751, and 0.09 and 0.10 for Léon A73764X. Four of 7,333 reverse Rol samples exceeded one pixel. This is a framing diagnostic. Other buildings and the rest of the bridge can hide these points. A closest point can also fall on a different sheet of metal. Finite sampling cannot prove a uniform distance bound or predict lighting and silhouette changes during a walk.
