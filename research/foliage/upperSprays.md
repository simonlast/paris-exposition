# Descending sprays at Pomone

A45587S resolves the gap between the fork and the leafy span over the cornice. It cannot establish branch order, species or a precise crown in three dimensions. A47152S bounds exposure behind the wing. The angled view at Primavera (A47102S) shares this mesh, and A73764X checks distant crowns against the river.

In A45587S take the native 450 × 358 crop from (1600,699). Within it compare points 230 < x < 308, 227 < y − .35(x−230) < 253. Two sprays filling the same diagonal made a continuous luminous band. A tree-only CPU raster with nearest alpha, affine UV and approximate grazing and distance culling estimated 1334 of 1930 covered samples on those two faces' sprays, falling to 623 of 1907 on the same sprays after the change. Another spray now takes 771 of those samples. The two largest together still take 60%. The counts identify causes, with uncertainty at edges due to filtering and multisampling.

The selected N study spaces the roots of unequal shoots down two long descending woody tapers. No new triangles, texture, camera logic or draw. The fixed projection test checks the same shape in motion. Splitting the smaller fork as well opened a strong V against sky. Narrowing both tips exposed a pointed strip at the eave. In the native box, standard deviation of the difference of Gaussian-filtered luma at σ1.2 and σ4 rose from 7.19 to 8.13, still below 13.54 in the plate. Grain and an uncertain sky contribution prevent interpreting this as a physical match. The top of the bole remains almost vertical near x213 y202–233 here. It is the actual long section between y5.85 and 9.12, distinct from the descending shoots. A future bend there must retain every branch and terminal attachment.

| Crop | Blue contrast, stock → N / plate | Sky openings in body at .64, stock → N / plate |
|---|---|---|
| Garden | 42.17 → 41.77 / 44.55 | 12.04 → 11.85 / 14.62 |
| Entrance | 59.17 → 59.17 / 61.08 | 8.54 → 8.54 / 7.66 |
| Dome | 50.64 → 50.64 / 52.53 | 3.01 → 3.09 / 1.27 |
| River | 47.29 → 47.29 / 38.65 | 6.06 → 6.06 / 5.19 |

This is a local improvement in shape. Global openness slightly worsens on two crops. Dome upper outline RMS remains 20.04 px at .64. The brighter blue-band threshold (.77) counts 8.64% in the garden vs 9.06% stock and 8.54% plate. The general brightness discrepancy remains. Judge the roofline, eave, and lower silhouette separately from threshold counts.

Rebuild with `node tools/crownSky.mjs`, verify with `node tools/crownSky.mjs --check`. Run `node --test tests/{upperSprays,treeLeader,foliage,treeShoots,quayTrees,gardenCanopy}.test.mjs`, `npm run test:canopy`, `npm run test:tree-stability`. Use `python research/foliage/light.py` and supply the canopy output directory, then repeat with `islands.py`. In an isolated checkout all 16 CPU tests and three browser controls passed, largest isolated region 172 px and retained lobe 19,749 px.
