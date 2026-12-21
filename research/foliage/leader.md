# G7 · A fork seen from two streets

This isolates the M63 geometry change with the M62 distance rules. See the [integrated review](../reviews/M63-crowns-and-casts.md) for the final canopy.

In the [A45587S garden crop](../../public/photos/full/A45587S.jpg), x1600–2050 y699–1057, the separate left tuft meets a rounded higher mass over a gap. A long bright diagonal in M62 made that joint read as one rigid strip. The same forked tree template appears from another angle over Primavera in [A47102S](../../public/photos/full/A47102S.jpg), x1364–1696 y440–808. Those two views constrain the envelope of separate trees. They cannot locate particular twigs in depth. [A73764X](../../public/photos/full/A73764X.jpg) gives a distant check against the river skyline.

G7 bends the leader above its main fork. It keeps the roots on the revised wood, separates unequal laterals along three existing twigs and tapers the ends of steeper upper sprays while retaining the width of the largest upright fan. The final lateral turns by −0.15 rad in azimuth, −0.05 in elevation and −0.23 around its axis. The gentler twist near its tip keeps the two triangles closer in slope at grazing angles. Both sites use the same form in every view. These dimensions are design estimates. The forked core remains 834 vertices and 700 triangles, its fine layer 1,992 vertices and 1,448 triangles. No change in batches, wind, shader, placement or camera.

## Reproduce

Use the stock and candidate checkouts separately with the same Chrome, native images and scene lighting. Run the following from each root. Replace OUT with distinct output directories.

```sh
node tools/crownSky.mjs
node tools/crownSky.mjs --check
node --test tests/{foliage,gardenCanopy,quayTrees,treeLeader,treeShoots,upperSprays}.test.mjs
QA_DIR=OUT npm run test:canopy
npm run test:tree-stability
python3 research/foliage/islands.py OUT
```

For a release, rebuild district shelter and affected reflection probes and repeat the checks in the assembled scene. This isolated comparison held the other M62 bakes fixed. Run each of `light.py`, `gaps.py`, `dome.py` and `skyline.py` under `research/foliage` with the two output directories as positional arguments. Read the 0.64 column and inspect sensitivity at 0.58 and 0.77. The values below are from the initial matched stills, before the combined light pass.

| Diagnostic | Source | M62 | E1 | G7 |
|---|---:|---:|---:|---:|
| A45587S contrast, % | 44.55 | 46.59 | 47.79 | 47.79 |
| A45587S inner opening, % | 14.62 | 10.90 | 8.36 | 7.79 |
| A45587S largest opening radius, px | 8.94 | 10.82 | 7.28 | 7.28 |
| A47102S dome profile RMS, px | 0 | 19.98 | 29.40 | 13.91 |
| A47102S dome fan occupancy, % | 82.93 | 60.78 | 0.46 | 64.29 |
| A47102S dome shoulder occupancy, % | 69.51 | 49.34 | 43.64 | 40.92 |
| A47102S entrance inner opening, % | 7.66 | 8.06 | 8.06 | 8.06 |
| A73764X skyline RMS, px | 0 | 7.32 | 7.43 | 7.38 |
| A73764X saddle opening, % | 21.98 | 18.10 | 25.56 | 21.43 |

## Decisions

E1 improved the upper-left fork in the garden but removed almost all of the Primavera fan. G1 put the fan back and restored a narrow upward spike in the garden. G2 left a sliver detached in projection. Several steeper twists also produced repeated parallel points. G7 gave the most convincing joint solution, improving the dome profile at all three thresholds and retaining the garden's separate left tuft. The garden has too few small openings and a pale outward-pointing right spray. The dome shoulder is thinner, and the river silhouette error increases by 0.06 px. This is a shape improvement with a real cost in local porosity. The next useful comparison would split fine gaps within the lit cluster while preserving the envelope.

A separate E1 control sampled sky rays from opaque leaf area, weighted by barycentric contribution to each vertex, instead of transparent corners. Excluding the same folded spray gave 85/255 under an opaque roof with an open lower hemisphere. Counting its own fold reduced some vertices to 69. An independent lower spray still occluded to 67–75. Despite changing 4,218 of 8,462 samples the garden comparison shifted by only 1.09 mean absolute luma levels. Contrast rose to 48.19% and the missing internal shade remained. Retain the ordinary bake.

All 16 focused CPU checks and the canopy, mirror and fixed-projection distance checks passed in isolation. The eave gave 25 exact returns. The six walking frames had a largest isolated silhouette of 169 pixels under the tree, with 20,358 supported pixels in the checked lobe. These controls sample selected directions and cannot rule out every grazing sliver.
